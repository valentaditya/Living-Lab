import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { kindLabel, validatePostInput, type PostStatus } from "@/lib/posts";
import { deletePost, getPost, updatePost } from "@/lib/posts-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Terjadi kesalahan pada server.");
const notFound = () => NextResponse.json({ message: "Tulisan tidak ditemukan. Mungkin sudah dihapus." }, { status: 404 });
const validId = (id: string) => /^[A-Za-z0-9_-]{1,64}$/.test(id);

export async function GET(_request: Request, { params }: Context) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (!validId(id)) return notFound();
  try {
    const post = await getPost(admin.supabase, id);
    return post ? NextResponse.json({ post }) : notFound();
  } catch (error) {
    return NextResponse.json({ message: errorMessage(error) }, { status: 500 });
  }
}

/** PUT /api/admin/posts/:id  body: { status: "draft" | "published", post: PostInput } */
export async function PUT(request: Request, { params }: Context) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (!validId(id)) return notFound();

  let body: { status?: unknown; post?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format data tidak valid." }, { status: 400 });
  }
  const status: PostStatus = body.status === "published" ? "published" : "draft";
  const result = validatePostInput(body.post, status);
  if ("error" in result) return NextResponse.json({ message: result.error }, { status: 400 });

  try {
    const existing = await getPost(admin.supabase, id);
    if (!existing) return notFound();
    const post = await updatePost(admin.supabase, existing, result.input, status);
    const action =
      status === "published"
        ? existing.status === "published" ? "Memperbarui tulisan" : "Menerbitkan tulisan"
        : existing.status === "published" ? "Menarik tulisan menjadi draf" : "Menyimpan draf tulisan";
    await writeActivityLog(admin.supabase, action, `${kindLabel(post.kind)}: ${post.title || "(tanpa judul)"}`, admin.email);
    return NextResponse.json({ post });
  } catch (error) {
    return NextResponse.json({ message: errorMessage(error) }, { status: 500 });
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (!validId(id)) return notFound();
  try {
    const existing = await getPost(admin.supabase, id);
    if (!existing) return notFound();
    await deletePost(admin.supabase, id);
    await writeActivityLog(
      admin.supabase,
      "Menghapus tulisan",
      `${kindLabel(existing.kind)}: ${existing.title || "(tanpa judul)"}`,
      admin.email,
    );
    return NextResponse.json({ message: "Tulisan dihapus." });
  } catch (error) {
    return NextResponse.json({ message: errorMessage(error) }, { status: 500 });
  }
}
