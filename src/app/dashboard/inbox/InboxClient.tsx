"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Building2, CheckCheck, Inbox, Mail, MailOpen, Reply, RotateCcw, Trash2 } from "lucide-react";
import {
  CONTACT_TOPICS,
  MESSAGE_STATUS_LABEL,
  type ContactMessage,
  type MessageStatus,
} from "@/lib/contact-messages";
import { matchesQuery, paginate, Pagination, SearchField } from "../ListControls";
import { HeadingSkeleton, ListRowsSkeleton, SkeletonRegion, ToolbarSkeleton } from "../Skeletons";

const PAGE_SIZE = 15;
type Filter = "all" | MessageStatus;

const shortDate = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" });
const fullDate = new Intl.DateTimeFormat("id-ID", { dateStyle: "full", timeStyle: "short" });
const button =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-xs font-medium text-[#385944] transition hover:bg-[#f5f8f5] disabled:opacity-50";

/** Beri tahu sidebar supaya angka pesan baru diperbarui. */
const notifyInboxChanged = () => window.dispatchEvent(new Event("inbox:changed"));

function StatusPill({ status }: { status: MessageStatus }) {
  const style =
    status === "new"
      ? "bg-[#1b7a43] text-white"
      : status === "done"
        ? "bg-[#eaf4e9] text-[#1b7a43]"
        : "bg-[#EEF2EE] text-[#68766D]";
  return <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${style}`}>{MESSAGE_STATUS_LABEL[status]}</span>;
}

export function InboxClient() {
  const [items, setItems] = useState<ContactMessage[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const [filter, setFilter] = useState<Filter>("all");
  const [topic, setTopic] = useState("");
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState<{ id: string; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/admin/messages")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Gagal memuat pesan.");
        setLoadError("");
        setItems(result.items as ContactMessage[]);
      })
      .catch((failure: unknown) => {
        setLoadError(failure instanceof Error ? failure.message : "Gagal memuat pesan.");
        setItems([]);
      });
  }, [reloadKey]);

  const selected = items?.find((item) => item.id === selectedId) ?? null;

  async function patch(id: string, body: { status?: MessageStatus; adminNote?: string }) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Gagal memperbarui pesan.");
      const updated = result.message as ContactMessage;
      setItems((current) => current?.map((item) => (item.id === id ? updated : item)) ?? null);
      notifyInboxChanged();
      return true;
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal memperbarui pesan.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function remove(message: ContactMessage) {
    if (!window.confirm(`Hapus pesan dari ${message.name}? Pesan tidak bisa dikembalikan.`)) return;
    setBusy(true);
    setError("");
    try {
      const response = await fetch(`/api/admin/messages/${message.id}`, { method: "DELETE" });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Gagal menghapus pesan.");
      setItems((current) => current?.filter((item) => item.id !== message.id) ?? null);
      setSelectedId(null);
      notifyInboxChanged();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal menghapus pesan.");
    } finally {
      setBusy(false);
    }
  }

  function open(message: ContactMessage) {
    setSelectedId(message.id);
    setNote(null);
    setError("");
    if (message.status === "new") void patch(message.id, { status: "read" });
  }

  const counts = useMemo(() => {
    const list = items ?? [];
    return {
      all: list.length,
      new: list.filter((item) => item.status === "new").length,
      read: list.filter((item) => item.status === "read").length,
      done: list.filter((item) => item.status === "done").length,
    };
  }, [items]);

  const heading = (
    <div className="mb-7">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#63816a]">Pesan pengunjung</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d3024] sm:text-3xl">Kotak Masuk</h1>
      <p className="mt-2 text-sm leading-6 text-[#718076]">
        Pesan dari form Kontak di halaman Kolaborasi. Balas lewat email, lalu tandai selesai.
      </p>
    </div>
  );

  if (items === null) {
    return (
      <SkeletonRegion label="Memuat pesan">
        <HeadingSkeleton />
        <ToolbarSkeleton withFilters />
        <ListRowsSkeleton rows={6} />
      </SkeletonRegion>
    );
  }

  if (loadError) {
    return (
      <>
        {heading}
        <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <p className="font-medium">Kotak masuk belum bisa dimuat.</p>
          <p className="mt-1">{loadError}</p>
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

  const filtered = items.filter(
    (item) =>
      (filter === "all" || item.status === filter) &&
      (!topic || item.topic === topic) &&
      matchesQuery(query, item.name, item.email, item.organization, item.message),
  );
  const list = paginate(filtered, page, PAGE_SIZE);
  const replyHref = selected
    ? `mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.topic} – Living Lab Sungai`)}&body=${encodeURIComponent(
        `Halo ${selected.name},\n\nTerima kasih telah menghubungi Living Lab Sungai Yogyakarta.\n\n\n\n---\nPesan Anda (${fullDate.format(new Date(selected.createdAt))}):\n${selected.message}`,
      )}`
    : "";

  const filters: { value: Filter; label: string }[] = [
    { value: "all", label: `Semua (${counts.all})` },
    { value: "new", label: `Baru (${counts.new})` },
    { value: "read", label: `Dibaca (${counts.read})` },
    { value: "done", label: `Selesai (${counts.done})` },
  ];

  return (
    <>
      {heading}
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="mb-4 flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
        <div className="flex flex-wrap gap-2">
          <div role="group" aria-label="Status pesan" className="flex flex-wrap gap-1 rounded-xl bg-[#EEF2EE] p-1">
            {filters.map((option) => (
              <button
                key={option.value}
                type="button"
                aria-pressed={filter === option.value}
                onClick={() => {
                  setFilter(option.value);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  filter === option.value ? "bg-white text-[#315C40] shadow-sm ring-1 ring-[#dce4dc]" : "text-[#68766D] hover:text-[#315C40]"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <select
            value={topic}
            onChange={(event) => {
              setTopic(event.target.value);
              setPage(1);
            }}
            aria-label="Jalur kolaborasi"
            className="rounded-xl border border-[#dce4dc] bg-white px-3 py-2 text-xs text-[#43564a] outline-none focus:border-[#63816a]"
          >
            <option value="">Semua jalur kolaborasi</option>
            {CONTACT_TOPICS.map((option) => <option key={option} value={option}>{option}</option>)}
          </select>
        </div>
        <SearchField
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(1);
          }}
          placeholder="Cari nama, email, institusi, isi pesan"
          label="Cari pesan"
        />
      </div>

      {items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[#d3ddd3] bg-white p-10 text-center">
          <Inbox size={28} className="mx-auto text-[#9aa49c]" aria-hidden="true" />
          <p className="mt-3 text-sm font-medium text-[#43564a]">Belum ada pesan</p>
          <p className="mt-1 text-sm text-[#87938a]">Pesan dari form Kontak di halaman Kolaborasi akan muncul di sini.</p>
        </div>
      ) : (
        <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,420px)_minmax(0,1fr)]">
          <div className={selected ? "hidden lg:block" : ""}>
            {list.total === 0 ? (
              <p className="rounded-2xl border border-[#e5ebe4] bg-white p-8 text-center text-sm text-[#87938a]">
                Tidak ada pesan yang cocok dengan filter ini.
              </p>
            ) : (
              <ul className="overflow-hidden rounded-2xl border border-[#e5ebe4] bg-white">
                {list.pageItems.map((item) => (
                  <li key={item.id} className="border-b border-[#EEF2EE] last:border-b-0">
                    <button
                      type="button"
                      onClick={() => open(item)}
                      aria-current={item.id === selectedId ? "true" : undefined}
                      className={`flex w-full gap-3 px-4 py-3.5 text-left transition ${
                        item.id === selectedId ? "bg-[#EAF1EA]" : "hover:bg-[#FAFBFA]"
                      }`}
                    >
                      <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${item.status === "new" ? "bg-[#1b7a43]" : "bg-transparent"}`} aria-hidden="true" />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={`truncate text-sm ${item.status === "new" ? "font-semibold text-[#1d3024]" : "font-medium text-[#43564a]"}`}>
                            {item.name}
                          </span>
                          <span className="shrink-0 text-[11px] text-[#96A198]">{shortDate.format(new Date(item.createdAt))}</span>
                        </span>
                        <span className="mt-0.5 block truncate text-xs text-[#63816a]">{item.topic}</span>
                        <span className="mt-1 line-clamp-2 text-xs leading-5 text-[#87938a]">{item.message}</span>
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <Pagination page={list.page} totalPages={list.totalPages} total={list.total} pageSize={PAGE_SIZE} itemLabel="pesan" onPageChange={setPage} />
          </div>

          {selected ? (
            <article className="rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-7 lg:sticky lg:top-24">
              <button type="button" onClick={() => setSelectedId(null)} className="mb-4 inline-flex items-center gap-1.5 text-sm text-[#526157] lg:hidden">
                <ArrowLeft size={16} aria-hidden="true" /> Kembali ke daftar
              </button>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <StatusPill status={selected.status} />
                    <span className="text-xs font-medium text-[#63816a]">{selected.topic}</span>
                  </div>
                  <h2 className="mt-2 text-xl font-semibold text-[#1d3024]">{selected.name}</h2>
                  <p className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#68766D]">
                    <a href={`mailto:${selected.email}`} className="inline-flex items-center gap-1.5 text-[#1b7a43] hover:underline">
                      <Mail size={14} aria-hidden="true" /> {selected.email}
                    </a>
                    {selected.organization && (
                      <span className="inline-flex items-center gap-1.5">
                        <Building2 size={14} aria-hidden="true" /> {selected.organization}
                      </span>
                    )}
                  </p>
                  <p className="mt-1 text-xs text-[#96A198]">{fullDate.format(new Date(selected.createdAt))}</p>
                </div>
              </div>

              <p className="mt-5 whitespace-pre-wrap rounded-xl bg-[#F7F9F7] p-4 text-sm leading-7 text-[#293b2e]">{selected.message}</p>

              <div className="mt-5 flex flex-wrap gap-2">
                <a href={replyHref} className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark">
                  <Reply size={14} aria-hidden="true" /> Balas lewat email
                </a>
                {selected.status !== "done" ? (
                  <button type="button" disabled={busy} onClick={() => void patch(selected.id, { status: "done" })} className={button}>
                    <CheckCheck size={14} aria-hidden="true" /> Tandai selesai
                  </button>
                ) : (
                  <button type="button" disabled={busy} onClick={() => void patch(selected.id, { status: "read" })} className={button}>
                    <RotateCcw size={14} aria-hidden="true" /> Buka lagi
                  </button>
                )}
                {selected.status !== "new" && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={async () => {
                      if (await patch(selected.id, { status: "new" })) setSelectedId(null);
                    }}
                    className={button}
                  >
                    <MailOpen size={14} aria-hidden="true" /> Tandai belum dibaca
                  </button>
                )}
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void remove(selected)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 size={14} aria-hidden="true" /> Hapus
                </button>
              </div>

              <div className="mt-6 border-t border-[#EEF2EE] pt-5">
                <label className="block text-xs font-medium text-[#526157]">
                  Catatan internal (hanya terlihat admin)
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={note?.id === selected.id ? note.text : selected.adminNote}
                    onChange={(event) => setNote({ id: selected.id, text: event.target.value })}
                    placeholder="Mis. sudah dibalas 28/11, dijadwalkan rapat minggu depan."
                    className="mt-1.5 w-full rounded-xl border border-[#dce4dc] px-3.5 py-2.5 text-sm outline-none focus:border-[#63816a] focus:ring-4 focus:ring-[#63816a]/10"
                  />
                </label>
                {note?.id === selected.id && note.text !== selected.adminNote && (
                  <div className="mt-2 flex justify-end gap-2">
                    <button type="button" onClick={() => setNote(null)} className={button}>
                      Batal
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        if (await patch(selected.id, { adminNote: note.text })) setNote(null);
                      }}
                      className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-60"
                    >
                      Simpan catatan
                    </button>
                  </div>
                )}
              </div>
            </article>
          ) : (
            <div className="hidden rounded-2xl border border-dashed border-[#d3ddd3] p-10 text-center text-sm text-[#87938a] lg:block">
              <Mail size={26} className="mx-auto mb-2 text-[#b4bdb6]" aria-hidden="true" />
              Pilih pesan untuk membaca isinya.
            </div>
          )}
        </div>
      )}
    </>
  );
}
