import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { kindLabel, validatePostInput, type PostStatus } from "@/lib/posts";
import { createPost, listPosts } from "@/lib/posts-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const errorMessage = (error: unknown) => (error instanceof Error ? error.message : "Terjadi kesalahan pada server.");

/** GET /api/admin/posts: semua tulisan (tanpa isi), terbaru diubah di atas. */
export async function GET() {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  try {
    return NextResponse.json({ items: await listPosts(admin.supabase) });
  } catch (error) {
    return NextResponse.json({ message: errorMessage(error) }, { status: 500 });
  }
}

/** POST /api/admin/posts  body: { status: "draft" | "published", post: PostInput } */
export async function POST(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });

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
    const post = await createPost(admin.supabase, result.input, status);
    await writeActivityLog(
      admin.supabase,
      status === "published" ? "Menerbitkan tulisan" : "Menyimpan draf tulisan",
      `${kindLabel(post.kind)}: ${post.title || "(tanpa judul)"}`,
      admin.email,
    );
    return NextResponse.json({ post }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ message: errorMessage(error) }, { status: 500 });
  }
}
