import "server-only";

import { randomUUID } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import { POST_COLLECTION, postImage, type Post, type PostBlock, type PostInput, type PostStatus, type PostSummary } from "./posts";

type StoredPost = Omit<Post, "id">;

interface PostRow {
  id: string;
  data: StoredPost;
}

const summaryColumns = [
  "id",
  "updatedAt:data->>updatedAt",
  "title:data->>title",
  "kind:data->>kind",
  "status:data->>status",
  "author:data->>author",
  "category:data->>category",
  "region:data->>region",
  "coverUrl:data->>coverUrl",
  "firstImage:data->blocks",
  "publishedAt:data->>publishedAt",
].join(", ");

type SummaryRow = Omit<PostSummary, "coverUrl"> & { coverUrl: string | null; firstImage: PostBlock[] | null };

export async function listPosts(supabase: SupabaseClient): Promise<PostSummary[]> {
  const { data, error } = await supabase
    .from("content_entries")
    .select(summaryColumns)
    .eq("collection", POST_COLLECTION)
    .order("updated_at", { ascending: false })
    .overrideTypes<SummaryRow[], { merge: false }>();
  if (error) throw new Error(`Gagal memuat tulisan: ${error.message}`);
  return data.map(({ firstImage, ...row }) => ({
    ...row,
    title: row.title ?? "",
    author: row.author ?? "",
    category: row.category ?? "",
    region: row.region ?? "",
    coverUrl: postImage({ coverUrl: row.coverUrl ?? "", blocks: firstImage ?? [] }),
  }));
}

export async function getPost(supabase: SupabaseClient, id: string): Promise<Post | null> {
  const { data, error } = await supabase
    .from("content_entries")
    .select("id, data")
    .eq("collection", POST_COLLECTION)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<PostRow, { merge: false }>();
  if (error) throw new Error(`Gagal memuat tulisan: ${error.message}`);
  return data
    ? {
        ...data.data,
        region: data.data.region ?? "",
        tags: Array.isArray(data.data.tags) ? data.data.tags : [],
        id: data.id,
      }
    : null;
}

export async function createPost(supabase: SupabaseClient, input: PostInput, status: PostStatus): Promise<Post> {
  const now = new Date().toISOString();
  const id = randomUUID();
  const stored: StoredPost = {
    ...input,
    status,
    createdAt: now,
    updatedAt: now,
    publishedAt: status === "published" ? now : null,
  };
  const { error } = await supabase
    .from("content_entries")
    .insert({ collection: POST_COLLECTION, id, sort_order: 0, data: stored, updated_at: now });
  if (error) throw new Error(`Gagal menyimpan tulisan: ${error.message}`);
  return { ...stored, id };
}

export async function updatePost(
  supabase: SupabaseClient,
  existing: Post,
  input: PostInput,
  status: PostStatus,
): Promise<Post> {
  const now = new Date().toISOString();
  const stored: StoredPost = {
    ...input,
    status,
    createdAt: existing.createdAt,
    updatedAt: now,
    // Tanggal terbit pertama dipertahankan walau tulisan sempat dijadikan draf lagi.
    publishedAt: status === "published" ? existing.publishedAt ?? now : existing.publishedAt,
  };
  const { error } = await supabase
    .from("content_entries")
    .update({ data: stored, updated_at: now })
    .eq("collection", POST_COLLECTION)
    .eq("id", existing.id);
  if (error) throw new Error(`Gagal menyimpan tulisan: ${error.message}`);
  return { ...stored, id: existing.id };
}

export async function deletePost(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("content_entries").delete().eq("collection", POST_COLLECTION).eq("id", id);
  if (error) throw new Error(`Gagal menghapus tulisan: ${error.message}`);
}

/** Untuk halaman publik: hanya tulisan yang sudah terbit. */
export async function getPublishedPost(supabase: SupabaseClient, id: string): Promise<Post | null> {
  const post = await getPost(supabase, id).catch(() => null);
  return post?.status === "published" ? post : null;
}
