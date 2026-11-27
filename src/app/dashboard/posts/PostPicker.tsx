"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ImageOff, LoaderCircle, NotebookPen, Plus } from "lucide-react";
import type { Article } from "@/types/article";
import {
  kindLabel,
  POST_KINDS,
  postImage,
  postPublicPath,
  readingMinutes,
  type Post,
  type PostKind,
  type PostSummary,
} from "@/lib/posts";
import { joinMonthLabel, minutesToReadTime, MONTHS } from "../fieldFormats";
import { matchesQuery, SearchField } from "../ListControls";
import { Bone } from "../Skeletons";

/** Isian berita yang diambil otomatis dari tulisan di Pustaka Jurnal / Berita. */
export type LinkedArticleFields = Pick<Article, "title" | "category" | "tag" | "date" | "author" | "image" | "actionHref">;

export function articleFieldsFromPost(post: Post): LinkedArticleFields {
  const published = new Date(post.publishedAt ?? post.updatedAt);
  return {
    title: post.title,
    category: post.category || kindLabel(post.kind),
    tag: post.region,
    date: joinMonthLabel(MONTHS[published.getMonth()], String(published.getFullYear())),
    author: post.author,
    image: postImage(post),
    actionHref: postPublicPath(post),
  };
}

/** Isian awal saat tulisan dipilih: termasuk waktu baca & ringkasan yang masih bisa diubah. */
export function articleFromPost(post: Post) {
  return {
    ...articleFieldsFromPost(post),
    readTime: minutesToReadTime(String(readingMinutes(post.blocks))),
    summary: post.summary,
  };
}

async function fetchPost(id: string) {
  const response = await fetch(`/api/admin/posts/${id}`);
  const result = await response.json();
  if (!response.ok) throw new Error(result.message ?? "Gagal memuat tulisan.");
  return result.post as Post;
}

/** Tulisan pustaka yang terhubung dengan berita yang sedang diubah. */
export function useLinkedPost(id: string | null) {
  const [state, setState] = useState<{ id: string; post: Post | null; error: string } | null>(null);
  useEffect(() => {
    if (!id) return;
    let active = true;
    fetchPost(id)
      .then((post) => active && setState({ id, post, error: "" }))
      .catch((failure: unknown) =>
        active && setState({ id, post: null, error: failure instanceof Error ? failure.message : "Gagal memuat tulisan." }),
      );
    return () => {
      active = false;
    };
  }, [id]);
  if (!id) return { post: null, loading: false, error: "" };
  if (state?.id !== id) return { post: null, loading: true, error: "" };
  return { post: state.post, loading: false, error: state.error };
}

const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric" });

/** Langkah pertama form berita: pilih tulisan yang sudah terbit di Pustaka Jurnal / Berita. */
export function PostPicker({
  onPick,
  defaultKind = "berita",
  usedPostIds = [],
}: {
  onPick: (post: Post) => void;
  defaultKind?: PostKind | "all";
  usedPostIds?: string[];
}) {
  const [items, setItems] = useState<PostSummary[] | null>(null);
  const [error, setError] = useState("");
  const [kind, setKind] = useState<PostKind | "all">(defaultKind);
  const [query, setQuery] = useState("");
  const [picking, setPicking] = useState("");

  useEffect(() => {
    fetch("/api/admin/posts")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Gagal memuat Pustaka Jurnal / Berita.");
        setItems((result.items as PostSummary[]).filter((item) => item.status === "published"));
      })
      .catch((failure: unknown) => setError(failure instanceof Error ? failure.message : "Gagal memuat pustaka."));
  }, []);

  async function pick(id: string) {
    setPicking(id);
    setError("");
    try {
      onPick(await fetchPost(id));
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal memuat tulisan.");
    } finally {
      setPicking("");
    }
  }

  const visible = (items ?? []).filter(
    (item) => (kind === "all" || item.kind === kind) && matchesQuery(query, item.title, item.author, item.region, item.category),
  );

  return (
    <div className="space-y-4">
      <div className="rounded-xl bg-[#F3F7F3] px-4 py-3 text-sm text-[#43564a]">
        <p className="font-medium text-[#24392a]">Pilih tulisan dari Pustaka Jurnal / Berita</p>
        <p className="mt-1 text-xs leading-5 text-[#68766D]">
          Judul, bulan & tahun terbit, penulis, wilayah/tag, kategori, dan gambar terisi otomatis dari tulisan. Anda tinggal
          menyesuaikan waktu baca dan ringkasan.
        </p>
      </div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div role="group" aria-label="Jenis tulisan" className="flex shrink-0 gap-1 rounded-xl bg-[#EEF2EE] p-1">
          {([{ value: "all", label: "Semua" }, ...POST_KINDS] as const).map((option) => (
            <button
              key={option.value}
              type="button"
              aria-pressed={kind === option.value}
              onClick={() => setKind(option.value)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                kind === option.value ? "bg-white text-[#315C40] shadow-sm" : "text-[#68766D] hover:text-[#315C40]"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>
        <SearchField value={query} onChange={setQuery} placeholder="Cari judul, penulis, wilayah" label="Cari tulisan" />
      </div>

      {error && <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {items === null ? (
        <div className="space-y-2">
          {Array.from({ length: 3 }, (_, index) => <Bone key={index} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#d3ddd3] px-4 py-8 text-center">
          <NotebookPen size={24} className="mx-auto text-[#9aa49c]" aria-hidden="true" />
          <p className="mt-2 text-sm text-[#68766D]">
            {items.length === 0
              ? "Belum ada tulisan yang terbit di Pustaka Jurnal / Berita."
              : "Tidak ada tulisan terbit yang cocok."}
          </p>
          <Link
            href="/dashboard/posts/new"
            className="mt-4 inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark"
          >
            <Plus size={14} aria-hidden="true" /> Tulis di Pustaka Jurnal / Berita
          </Link>
        </div>
      ) : (
        <ul className="max-h-[420px] space-y-2 overflow-y-auto pr-1">
          {visible.map((item) => {
            const used = usedPostIds.includes(item.id);
            return (
              <li key={item.id}>
                <button
                  type="button"
                  disabled={picking !== ""}
                  onClick={() => void pick(item.id)}
                  className="flex w-full items-center gap-3 rounded-xl border border-[#e5ebe4] bg-white p-2.5 text-left transition hover:border-[#63816a] hover:bg-[#FAFBFA] disabled:opacity-60"
                >
                  <span className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF2EE] text-[#A6B0A8]">
                    {item.coverUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element -- URL bebas dari pustaka media
                      <img src={item.coverUrl} alt="" className="h-full w-full object-cover" />
                    ) : (
                      <ImageOff size={16} aria-hidden="true" />
                    )}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium text-[#293b2e]">{item.title || "(tanpa judul)"}</span>
                    <span className="mt-0.5 block truncate text-xs text-[#87938a]">
                      {[kindLabel(item.kind), item.region, item.author, item.publishedAt && dateFormat.format(new Date(item.publishedAt))]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                  </span>
                  {used && <span className="shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-700">Sudah dipakai</span>}
                  <span className="shrink-0 rounded-lg border border-[#dce4dc] px-2.5 py-1 text-xs font-medium text-[#385944]">
                    {picking === item.id ? <LoaderCircle size={14} className="animate-spin" aria-label="Memuat" /> : "Pilih"}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
