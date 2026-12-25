/** Info file untuk isian otomatis (ukuran & jumlah halaman PDF). */

import { checkUpload } from "@/lib/media-types";

export function formatFileSize(bytes: number) {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  if (bytes >= 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, "")} MB`;
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

/**
 * Perkiraan jumlah halaman PDF tanpa library: ambil /Count terbesar di pohon /Pages,
 * atau hitung objek /Type /Page. null bila tidak bisa dibaca (mis. PDF terkompresi khusus).
 */
export function countPdfPages(buffer: ArrayBuffer): number | null {
  const text = new TextDecoder("latin1").decode(buffer);
  const counts = [...text.matchAll(/\/Type\s*\/Pages\b[^>]*?\/Count\s+(\d+)/g), ...text.matchAll(/\/Count\s+(\d+)[^>]*?\/Type\s*\/Pages\b/g)]
    .map((match) => Number(match[1]))
    .filter((value) => value > 0 && value < 100000);
  if (counts.length) return Math.max(...counts);
  const pages = text.match(/\/Type\s*\/Page(?![s\w])/g)?.length ?? 0;
  return pages > 0 ? pages : null;
}

export interface FileInfo {
  url?: string;
  size?: number;
  pages?: number | null;
}

/** Info dari file lokal (sebelum diunggah). */
export async function infoFromFile(file: File): Promise<FileInfo> {
  const isPdf = file.type === "application/pdf" || /\.pdf$/i.test(file.name);
  return { size: file.size, pages: isPdf ? countPdfPages(await file.arrayBuffer()) : undefined };
}

/** Info dari file yang sudah ada di Pustaka Media / tautan. Gagal = kosong (tidak menghentikan form). */
export async function infoFromUrl(url: string, knownSize?: number): Promise<FileInfo> {
  const isPdf = /\.pdf(\?|$)/i.test(url);
  if (!isPdf) return { url, size: knownSize };
  try {
    const response = await fetch(url);
    if (!response.ok) return { url, size: knownSize };
    const buffer = await response.arrayBuffer();
    return { url, size: knownSize ?? buffer.byteLength, pages: countPdfPages(buffer) };
  } catch {
    return { url, size: knownSize };
  }
}

export async function uploadToMedia(
  file: File,
  kinds?: ("image" | "pdf" | "data")[],
): Promise<{ url: string; name: string; size: number }> {
  // Cek dulu di browser supaya file besar/format salah tidak sempat dikirim.
  const problem = checkUpload(file, kinds);
  if (problem) throw new Error(problem);
  const data = new FormData();
  data.append("file", file);
  const response = await fetch("/api/admin/media", { method: "POST", body: data });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.message ?? "Gagal mengunggah file.");
  return result;
}
