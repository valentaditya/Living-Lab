import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { updateMediaReferences } from "@/lib/media-references";
import { checkUpload, matchFileType } from "@/lib/media-types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Bucket Supabase Storage (publik untuk dibaca, upload khusus admin). */
const mediaBucket = "media";
const listBatchSize = 1000;
const imagePattern = /\.(jpe?g|png|webp|gif)$/i;
const dataPattern = /\.(xlsx|csv|geojson|zip)$/i;

function integerParam(value: string | null, fallback: number, min: number, max: number) {
  const parsed = Number.parseInt(value ?? "", 10);
  return Number.isFinite(parsed) ? Math.min(max, Math.max(min, parsed)) : fallback;
}

function normalize(value: string) {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/** Nama file aman untuk Storage yang tetap memuat nama asli, agar bisa dicari. */
function storageFileName(originalName: string, extension: string) {
  const slug = normalize(originalName.replace(/\.[^.]+$/, ""))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/, "");
  return `${slug || "file"}-${randomUUID().slice(0, 8)}${extension}`;
}

/**
 * GET /api/admin/media?q=kata&type=all|image|pdf|data&page=1&pageSize=12
 * Storage hanya bisa mencari awalan nama, jadi daftar diambil utuh lalu
 * dicari dan dipotong per halaman di server.
 */
export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const params = new URL(request.url).searchParams;
  const words = normalize(params.get("q") ?? "").trim().split(/\s+/).filter(Boolean).slice(0, 6);
  const type = params.get("type");
  const page = integerParam(params.get("page"), 1, 1, 100000);
  const pageSize = integerParam(params.get("pageSize"), 12, 1, 200);

  const storage = admin.supabase.storage.from(mediaBucket);
  const objects = [];
  for (let offset = 0; ; offset += listBatchSize) {
    const { data, error } = await storage.list("", {
      limit: listBatchSize,
      offset,
      sortBy: { column: "created_at", order: "desc" },
    });
    if (error) {
      return NextResponse.json(
        { message: `Gagal memuat pustaka media: ${error.message}` },
        { status: 500 },
      );
    }
    objects.push(...data);
    if (data.length < listBatchSize) break;
  }

  const files = objects
    // Entri tanpa id adalah folder; .emptyFolderPlaceholder dibuat otomatis oleh Supabase.
    .filter((item) => item.id && !item.name.startsWith("."))
    .filter((item) =>
      type === "image"
        ? imagePattern.test(item.name)
        : type === "pdf"
          ? /\.pdf$/i.test(item.name)
          : type === "data"
            ? dataPattern.test(item.name)
            : true,
    )
    .filter((item) => {
      const name = normalize(item.name).replace(/[-_]+/g, " ");
      return words.every((word) => name.includes(word));
    })
    .map((item) => ({
      name: item.name,
      url: storage.getPublicUrl(item.name).data.publicUrl,
      size: Number(item.metadata?.size ?? 0),
      updatedAt: item.updated_at ?? item.created_at ?? undefined,
    }));

  const start = (page - 1) * pageSize;
  return NextResponse.json({
    items: files.slice(start, start + pageSize),
    total: files.length,
    page,
    pageSize,
  });
}

export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  const formData = await request.formData();
  const file = formData.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ message: "Pilih file untuk diunggah." }, { status: 400 });
  }
  const problem = checkUpload(file);
  const fileType = matchFileType(file.name, file.type);
  if (problem || !fileType) {
    return NextResponse.json({ message: problem ?? "Format tidak didukung." }, { status: 400 });
  }
  const extension = fileType.extension;

  const fileName = storageFileName(file.name, extension);
  const storage = admin.supabase.storage.from(mediaBucket);
  const { error } = await storage.upload(fileName, await file.arrayBuffer(), {
    contentType: fileType.mime,
    upsert: false,
  });

  if (error) {
    return NextResponse.json(
      { message: `Upload ke Supabase gagal: ${error.message}` },
      { status: 500 },
    );
  }

  await writeActivityLog(
    admin.supabase,
    "Mengunggah media",
    `File ${fileName} (${fileType.label}, ${(file.size / 1024).toFixed(0)} KB).`,
    admin.email,
  );

  return NextResponse.json({
    name: fileName,
    url: storage.getPublicUrl(fileName).data.publicUrl,
    size: file.size,
  });
}

/** Nama file yang ada di bucket (tanpa folder). */
const storedName = /^[a-z0-9][a-z0-9._-]{0,200}$/i;

/**
 * PATCH /api/admin/media  body: { name: "lama.jpg", newName: "nama baru" }
 * Mengganti nama file. URL ikut berubah, jadi semua konten yang memakai URL lama
 * otomatis diperbarui ke URL baru.
 */
export async function PATCH(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }

  let body: { name?: unknown; newName?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format data tidak valid." }, { status: 400 });
  }
  const name = typeof body.name === "string" ? body.name : "";
  if (!storedName.test(name)) {
    return NextResponse.json({ message: "File tidak ditemukan." }, { status: 404 });
  }
  const extension = name.match(/\.[^.]+$/)?.[0]?.toLowerCase() ?? "";
  const slug = normalize(typeof body.newName === "string" ? body.newName : "")
    .replace(/\.[a-z0-9]{2,4}$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
  if (!slug) {
    return NextResponse.json({ message: "Nama baru wajib diisi (huruf atau angka)." }, { status: 400 });
  }
  const newName = `${slug}${extension}`;
  if (newName === name) {
    return NextResponse.json({ message: "Nama file tidak berubah." }, { status: 400 });
  }

  const storage = admin.supabase.storage.from(mediaBucket);
  const { error } = await storage.move(name, newName);
  if (error) {
    const exists = /exist|duplicate/i.test(error.message);
    return NextResponse.json(
      { message: exists ? `Sudah ada file bernama ${newName}. Pakai nama lain.` : `Gagal mengganti nama: ${error.message}` },
      { status: exists ? 409 : 500 },
    );
  }

  const oldUrl = storage.getPublicUrl(name).data.publicUrl;
  const url = storage.getPublicUrl(newName).data.publicUrl;
  let updated = 0;
  try {
    updated = (await updateMediaReferences(admin.supabase, oldUrl, url)).length;
  } catch (referenceError) {
    return NextResponse.json(
      {
        message: `Nama diganti menjadi ${newName}, tetapi sebagian konten masih memakai URL lama: ${
          referenceError instanceof Error ? referenceError.message : "galat tidak dikenal"
        }`,
      },
      { status: 500 },
    );
  }

  await writeActivityLog(
    admin.supabase,
    "Mengganti nama media",
    `${name} → ${newName}${updated ? ` (${updated} konten diperbarui)` : ""}.`,
    admin.email,
  );
  return NextResponse.json({ name: newName, url, updated });
}

/**
 * DELETE /api/admin/media?name=file.jpg[&force=1]
 * Tanpa force, file yang masih dipakai konten tidak dihapus (409 + daftar pemakaian).
 */
export async function DELETE(request: Request) {
  const admin = await getAdminSession();
  if (!admin) {
    return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  }
  const params = new URL(request.url).searchParams;
  const name = params.get("name") ?? "";
  if (!storedName.test(name)) {
    return NextResponse.json({ message: "File tidak ditemukan." }, { status: 404 });
  }

  const storage = admin.supabase.storage.from(mediaBucket);
  if (params.get("force") !== "1") {
    try {
      const usages = await updateMediaReferences(admin.supabase, storage.getPublicUrl(name).data.publicUrl, null);
      if (usages.length) {
        return NextResponse.json(
          { message: "File masih dipakai konten.", usages: usages.map((usage) => usage.label) },
          { status: 409 },
        );
      }
    } catch (checkError) {
      return NextResponse.json(
        { message: checkError instanceof Error ? checkError.message : "Gagal memeriksa pemakaian file." },
        { status: 500 },
      );
    }
  }

  const { error } = await storage.remove([name]);
  if (error) {
    return NextResponse.json({ message: `Gagal menghapus: ${error.message}` }, { status: 500 });
  }
  await writeActivityLog(admin.supabase, "Menghapus media", `File ${name}.`, admin.email);
  return NextResponse.json({ message: "File dihapus." });
}
