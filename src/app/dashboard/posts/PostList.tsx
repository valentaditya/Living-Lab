"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { FileText, History, ImageOff, Plus } from "lucide-react";
import { kindLabel, NEW_POST_DRAFT_KEY, POST_KINDS, type PostKind, type PostStatus, type PostSummary } from "@/lib/posts";
import { matchesQuery, NoResults, paginate, Pagination, SearchField } from "../ListControls";
import { HeadingSkeleton, ListRowsSkeleton, SkeletonRegion, ToolbarSkeleton } from "../Skeletons";
import { StatusBadge } from "./PostPreview";

const PAGE_SIZE = 10;
const dateFormat = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

type KindFilter = "all" | PostKind;
type StatusFilter = "all" | PostStatus;

const chip = (active: boolean) =>
  `rounded-lg px-3 py-1.5 text-xs font-medium transition ${
    active ? "bg-white text-[#315C40] shadow-sm ring-1 ring-[#dce4dc]" : "text-[#68766D] hover:text-[#315C40]"
  }`;

/** Tulisan baru yang sudah diketik tapi belum pernah disimpan ke server (draf di browser). */
function useUnsavedNewDraft() {
  const [draft, setDraft] = useState<{ title: string; savedAt: number } | null>(null);
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(`livinglab:draft:${NEW_POST_DRAFT_KEY}`);
      if (!raw) return;
      const parsed = JSON.parse(raw) as { savedAt: number; value: { title?: string } };
      setDraft({ title: parsed.value.title ?? "", savedAt: parsed.savedAt });
    } catch {
      /* abaikan */
    }
  }, []);
  return draft;
}

export function PostList() {
  const [items, setItems] = useState<PostSummary[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [kind, setKind] = useState<KindFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const unsaved = useUnsavedNewDraft();

  useEffect(() => {
    fetch("/api/admin/posts")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Gagal memuat tulisan.");
        setLoadError("");
        setItems(result.items as PostSummary[]);
      })
      .catch((failure: unknown) => {
        setLoadError(failure instanceof Error ? failure.message : "Gagal memuat tulisan.");
        setItems([]);
      });
  }, [reloadKey]);

  async function remove(post: PostSummary) {
    if (!window.confirm(`Hapus "${post.title || "(tanpa judul)"}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setBusyId(post.id);
    setNotice("");
    setError("");
    try {
      const response = await fetch(`/api/admin/posts/${post.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Gagal menghapus.");
      setItems((current) => current?.filter((item) => item.id !== post.id) ?? null);
      setNotice("Tulisan dihapus.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal menghapus.");
    } finally {
      setBusyId("");
    }
  }

  const heading = (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#63816a]">Ruang menulis</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d3024] sm:text-3xl">Pustaka Jurnal / Berita</h1>
        <p className="mt-2 max-w-2xl text-sm leading-6 text-[#718076]">
          Tulis berita atau jurnal dengan teks dan gambar bebas. Simpan sebagai draf dulu, terbitkan kapan saja.
        </p>
      </div>
      <Link
        href="/dashboard/posts/new"
        className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark"
      >
        <Plus size={16} aria-hidden="true" /> Tulis baru
      </Link>
    </div>
  );

  if (items === null) {
    return (
      <SkeletonRegion label="Memuat tulisan">
        <HeadingSkeleton />
        <ToolbarSkeleton withFilters />
        <ListRowsSkeleton rows={5} />
      </SkeletonRegion>
    );
  }

  if (loadError) {
    return (
      <>
        {heading}
        <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <p className="font-medium">Daftar tulisan belum bisa dimuat.</p>
          <p className="mt-1">{loadError}</p>
          {/content_entries|schema cache/.test(loadError) && (
            <p className="mt-2">
              Jalankan migrasi <code className="rounded bg-white px-1">supabase/migrations/20261108000000_site_content.sql</code> di SQL Editor Supabase.
            </p>
          )}
          <button
            type="button"
            onClick={() => {
              setItems(null);
              setReloadKey((key) => key + 1);
            }}
            className="mt-4 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            Coba lagi
          </button>
        </div>
      </>
    );
  }

  const counts = {
    all: items.length,
    draft: items.filter((item) => item.status === "draft").length,
    published: items.filter((item) => item.status === "published").length,
  };
  const filtered = items.filter(
    (item) =>
      (kind === "all" || item.kind === kind) &&
      (status === "all" || item.status === status) &&
      matchesQuery(query, item.title, item.author, item.category, item.region),
  );
  const list = paginate(filtered, page, PAGE_SIZE);

  return (
    <>
      {heading}
      {notice && <p role="status" className="mb-5 rounded-xl bg-[#eaf4e9] px-4 py-3 text-sm text-[#315b3d]">{notice}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {unsaved && (
        <div className="mb-5 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900 sm:flex-row sm:items-center sm:justify-between">
          <span className="inline-flex items-start gap-2">
            <History size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              Ada tulisan baru yang belum disimpan
              {unsaved.title ? <> : <strong className="font-semibold">“{unsaved.title}”</strong></> : ""} (
              {dateFormat.format(unsaved.savedAt)}).
            </span>
          </span>
          <Link href="/dashboard/posts/new" className="shrink-0 rounded-lg border border-amber-300 px-3 py-1.5 text-center text-xs font-medium hover:bg-amber-100">
            Lanjutkan menulis
          </Link>
        </div>
      )}

      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Jenis tulisan" className="flex gap-1 rounded-xl bg-[#EEF2EE] p-1">
            {([{ value: "all", label: "Semua" }, ...POST_KINDS] as const).map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={kind === option.value}
                onClick={() => {
                  setKind(option.value);
                  setPage(1);
                }}
                className={chip(kind === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <div role="group" aria-label="Status tulisan" className="flex gap-1 rounded-xl bg-[#EEF2EE] p-1">
            {([
              { value: "all", label: `Semua status (${counts.all})` },
              { value: "draft", label: `Draf (${counts.draft})` },
              { value: "published", label: `Terbit (${counts.published})` },
            ] as const).map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={status === option.value}
                onClick={() => {
                  setStatus(option.value);
                  setPage(1);
                }}
                className={chip(status === option.value)}
              >
                {option.label}
              </button>
            ))}
          </div>
        </div>
        <SearchField
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Cari judul, penulis, kategori, wilayah"
          label="Cari tulisan"
        />
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d3ddd3] bg-white p-10 text-center">
          <FileText size={28} className="mx-auto text-[#9aa49c]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#43564a]">Belum ada tulisan</p>
          <p className="mt-1 text-sm text-[#87938a]">Mulai tulis berita atau jurnal pertama Anda.</p>
          <Link
            href="/dashboard/posts/new"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white hover:bg-brand-dark"
          >
            <Plus size={16} aria-hidden="true" /> Tulis baru
          </Link>
        </div>
      ) : list.total === 0 ? (
        <NoResults query={query || "filter ini"} itemLabel="tulisan" onClear={() => { setQuery(""); setKind("all"); setStatus("all"); }} />
      ) : (
        <div className="space-y-3">
          {list.pageItems.map((post) => (
            <article
              key={post.id}
              className="flex flex-col gap-4 rounded-xl border border-[#e5ebe4] bg-white p-3 transition hover:border-[#cfdccf] sm:flex-row sm:items-center"
            >
              <Link href={`/dashboard/posts/${post.id}`} className="flex min-w-0 flex-1 items-center gap-4">
                <span className="flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#EEF2EE] text-[#A6B0A8]">
                  {post.coverUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element -- URL bebas dari pustaka media
                    <img src={post.coverUrl} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <ImageOff size={18} aria-hidden="true" />
                  )}
                </span>
                <span className="min-w-0">
                  <span className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wide text-[#63816a]">{kindLabel(post.kind)}</span>
                    <StatusBadge status={post.status} />
                    {[post.category, post.region].filter(Boolean).length > 0 && (
                      <span className="text-[11px] text-[#87938a]">{[post.category, post.region].filter(Boolean).join(" · ")}</span>
                    )}
                  </span>
                  <span className="mt-1 block truncate text-sm font-semibold text-[#293b2e]">{post.title || "(tanpa judul)"}</span>
                  <span className="mt-0.5 block text-xs text-[#87938a]">
                    {post.author ? `${post.author} · ` : ""}Diubah {dateFormat.format(new Date(post.updatedAt))}
                  </span>
                </span>
              </Link>
              <div className="flex gap-2 sm:shrink-0">
                <Link
                  href={`/dashboard/posts/${post.id}`}
                  className="rounded-lg border border-[#dce4dc] px-3 py-1.5 text-xs font-medium text-[#385944] transition hover:bg-[#f5f8f5]"
                >
                  Ubah
                </Link>
                <Link
                  href={`/dashboard/posts/${post.id}?view=preview`}
                  className="rounded-lg border border-[#dce4dc] px-3 py-1.5 text-xs font-medium text-[#385944] transition hover:bg-[#f5f8f5]"
                >
                  Pratinjau
                </Link>
                <button
                  type="button"
                  disabled={busyId === post.id}
                  onClick={() => void remove(post)}
                  className="rounded-lg border border-red-100 px-3 py-1.5 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-40"
                >
                  {busyId === post.id ? "Menghapus..." : "Hapus"}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        total={list.total}
        pageSize={PAGE_SIZE}
        itemLabel="tulisan"
        onPageChange={setPage}
      />
    </>
  );
}
