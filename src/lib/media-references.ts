import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/**
 * Mencari (dan bila diminta mengganti) URL file media di semua konten situs:
 * berita (articles), koleksi & tulisan (content_entries), dan blok (site_blocks).
 * Dipakai saat file diganti namanya (URL berubah) atau akan dihapus.
 */

interface Usage {
  table: "articles" | "content_entries" | "site_blocks";
  label: string;
}

type JsonValue = string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

function replaceDeep(value: JsonValue, from: string, to: string): JsonValue {
  if (typeof value === "string") return value.split(from).join(to);
  if (Array.isArray(value)) return value.map((item) => replaceDeep(item, from, to));
  if (value && typeof value === "object") {
    return Object.fromEntries(Object.entries(value).map(([key, item]) => [key, replaceDeep(item, from, to)]));
  }
  return value;
}

const contains = (value: unknown, url: string) => JSON.stringify(value ?? null).includes(url);

/**
 * @param replacement URL baru. null = hanya cek pemakaian tanpa mengubah apa pun.
 * @returns daftar tempat yang memakai URL tersebut.
 */
export async function updateMediaReferences(
  supabase: SupabaseClient,
  url: string,
  replacement: string | null,
): Promise<Usage[]> {
  const usages: Usage[] = [];

  const articles = await supabase.from("articles").select("id, title, image, action_href");
  if (articles.error) throw new Error(`Gagal memeriksa berita: ${articles.error.message}`);
  for (const row of articles.data as { id: string; title: string; image: string; action_href: string | null }[]) {
    if (!contains(row, url)) continue;
    usages.push({ table: "articles", label: `Berita: ${row.title}` });
    if (replacement === null) continue;
    const { error } = await supabase
      .from("articles")
      .update({
        image: row.image.split(url).join(replacement),
        action_href: row.action_href?.split(url).join(replacement) ?? null,
      })
      .eq("id", row.id);
    if (error) throw new Error(`Gagal memperbarui berita: ${error.message}`);
  }

  const entries = await supabase.from("content_entries").select("collection, id, data");
  if (entries.error) throw new Error(`Gagal memeriksa konten: ${entries.error.message}`);
  for (const row of entries.data as { collection: string; id: string; data: JsonValue }[]) {
    if (!contains(row.data, url)) continue;
    const title = (row.data as Record<string, JsonValue>)?.title ?? (row.data as Record<string, JsonValue>)?.name ?? row.id;
    usages.push({ table: "content_entries", label: `${row.collection === "posts" ? "Tulisan" : row.collection}: ${String(title)}` });
    if (replacement === null) continue;
    const { error } = await supabase
      .from("content_entries")
      .update({ data: replaceDeep(row.data, url, replacement) })
      .eq("collection", row.collection)
      .eq("id", row.id);
    if (error) throw new Error(`Gagal memperbarui konten: ${error.message}`);
  }

  const blocks = await supabase.from("site_blocks").select("key, data");
  if (blocks.error) throw new Error(`Gagal memeriksa konten: ${blocks.error.message}`);
  for (const row of blocks.data as { key: string; data: JsonValue }[]) {
    if (!contains(row.data, url)) continue;
    usages.push({ table: "site_blocks", label: `Blok ${row.key}` });
    if (replacement === null) continue;
    const { error } = await supabase
      .from("site_blocks")
      .update({ data: replaceDeep(row.data, url, replacement) })
      .eq("key", row.key);
    if (error) throw new Error(`Gagal memperbarui konten: ${error.message}`);
  }

  return usages;
}
