"use client";

import { Check, Copy, Download, ExternalLink, FileText, Pencil, Trash2, X } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

export type MediaFile = { name: string; url: string; size: number; updatedAt?: string };

export const isImageFile = (name: string) => /\.(jpe?g|png|webp|gif)$/i.test(name);
const isPdfFile = (name: string) => /\.pdf$/i.test(name);
const splitName = (name: string) => {
  const match = name.match(/^(.*?)(\.[^.]+)?$/);
  return { base: match?.[1] ?? name, extension: match?.[2] ?? "" };
};

const smallButton =
  "inline-flex items-center justify-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-xs font-medium text-[#385944] transition hover:bg-[#f5f8f5] disabled:opacity-50";

/**
 * Detail satu file di Pustaka Media: gambar ditampilkan besar, PDF dibuka langsung
 * di dalam dashboard. Dari sini file bisa diganti nama, disalin URL-nya, atau dihapus.
 */
export function MediaViewer({
  file,
  onClose,
  onRenamed,
  onDeleted,
}: {
  file: MediaFile;
  onClose: () => void;
  onRenamed: (file: MediaFile, updated: number) => void;
  onDeleted: (name: string) => void;
}) {
  const { base, extension } = splitName(file.name);
  const [newName, setNewName] = useState(base);
  const [renaming, setRenaming] = useState(false);
  const [busy, setBusy] = useState<"rename" | "delete" | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && !busy && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [busy, onClose]);

  async function rename(event: FormEvent) {
    event.preventDefault();
    setBusy("rename");
    setError("");
    try {
      const response = await fetch("/api/admin/media", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, newName }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Gagal mengganti nama.");
      setRenaming(false);
      onRenamed({ ...file, name: result.name, url: result.url }, result.updated ?? 0);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal mengganti nama.");
    } finally {
      setBusy(null);
    }
  }

  async function remove() {
    if (!window.confirm(`Hapus "${file.name}"? File tidak bisa dikembalikan.`)) return;
    setBusy("delete");
    setError("");
    try {
      let response = await fetch(`/api/admin/media?name=${encodeURIComponent(file.name)}`, { method: "DELETE" });
      let result = await response.json();
      if (response.status === 409) {
        const list = (result.usages as string[]).slice(0, 6).map((usage) => `• ${usage}`).join("\n");
        const ok = window.confirm(
          `File ini masih dipakai di:\n${list}\n\nKalau dihapus, gambar/tautan di konten tersebut akan rusak. Tetap hapus?`,
        );
        if (!ok) return;
        response = await fetch(`/api/admin/media?name=${encodeURIComponent(file.name)}&force=1`, { method: "DELETE" });
        result = await response.json();
      }
      if (!response.ok) throw new Error(result.message ?? "Gagal menghapus.");
      onDeleted(file.name);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal menghapus.");
    } finally {
      setBusy(null);
    }
  }

  async function copyUrl() {
    try {
      await navigator.clipboard.writeText(file.url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("URL tidak bisa disalin otomatis.");
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1E3528]/50 backdrop-blur-[2px] sm:items-center sm:p-6">
      <button type="button" aria-label="Tutup" className="absolute inset-0 cursor-default" onClick={() => !busy && onClose()} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={`Detail ${file.name}`}
        className="relative flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#e5ebe4] px-5 py-3">
          <p className="min-w-0 truncate text-sm font-semibold text-[#24392a]" title={file.name}>
            {file.name}
          </p>
          <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1.5 text-[#68766D] hover:bg-[#EEF2EE]">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(0,1fr)_300px]">
          <div className="flex min-h-[280px] items-center justify-center overflow-auto bg-[#eef1ee] p-3 lg:min-h-[520px]">
            {isImageFile(file.name) ? (
              // eslint-disable-next-line @next/next/no-img-element -- file dari Storage
              <img src={file.url} alt={file.name} className="max-h-[70vh] max-w-full rounded-lg object-contain" />
            ) : isPdfFile(file.name) ? (
              <object data={file.url} type="application/pdf" className="h-[60vh] w-full rounded-lg bg-white lg:h-[72vh]">
                <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-sm text-[#526157]">
                  <FileText size={36} className="text-[#96A198]" aria-hidden="true" />
                  Browser ini tidak bisa menampilkan PDF di sini.
                  <a href={file.url} target="_blank" rel="noreferrer" className={smallButton}>
                    <ExternalLink size={14} aria-hidden="true" /> Buka di tab baru
                  </a>
                </div>
              </object>
            ) : (
              <div className="flex flex-col items-center gap-3 p-6 text-center text-sm text-[#526157]">
                <FileText size={40} className="text-[#96A198]" aria-hidden="true" />
                File {extension.replace(".", "").toUpperCase()} tidak bisa ditampilkan di sini. Unduh untuk membukanya.
                <a href={`${file.url}?download=${encodeURIComponent(file.name)}`} className={smallButton}>
                  <Download size={14} aria-hidden="true" /> Unduh
                </a>
              </div>
            )}
          </div>

          <div className="space-y-5 overflow-y-auto border-t border-[#e5ebe4] p-5 lg:border-l lg:border-t-0">
            <div>
              <p className="text-xs font-medium text-[#526157]">Nama file</p>
              {renaming ? (
                <form onSubmit={rename} className="mt-1.5 space-y-2">
                  <div className="flex items-center rounded-xl border border-[#dce4dc] focus-within:border-[#63816a] focus-within:ring-4 focus-within:ring-[#63816a]/10">
                    <input
                      autoFocus
                      value={newName}
                      maxLength={80}
                      onChange={(event) => setNewName(event.target.value)}
                      aria-label="Nama baru"
                      className="min-w-0 flex-1 rounded-xl bg-transparent px-3 py-2 text-sm outline-none"
                    />
                    <span className="pr-3 text-sm text-[#96A198]">{extension}</span>
                  </div>
                  <p className="text-[11px] leading-4 text-[#87938a]">
                    Spasi & simbol diubah jadi tanda hubung. Konten yang memakai file ini otomatis ikut diperbarui.
                  </p>
                  <div className="flex gap-2">
                    <button type="submit" disabled={busy !== null} className="rounded-lg bg-brand px-3 py-2 text-xs font-semibold text-white hover:bg-brand-dark disabled:opacity-60">
                      {busy === "rename" ? "Menyimpan..." : "Simpan nama"}
                    </button>
                    <button type="button" onClick={() => { setRenaming(false); setNewName(base); }} className={smallButton}>
                      Batal
                    </button>
                  </div>
                </form>
              ) : (
                <div className="mt-1.5 flex items-start gap-2">
                  <p className="min-w-0 flex-1 break-all text-sm text-[#293b2e]">{file.name}</p>
                  <button type="button" onClick={() => setRenaming(true)} className={`${smallButton} shrink-0 px-2.5 py-1.5`}>
                    <Pencil size={13} aria-hidden="true" /> Ganti nama
                  </button>
                </div>
              )}
            </div>

            <dl className="grid grid-cols-2 gap-3 text-xs">
              <div>
                <dt className="text-[#87938a]">Ukuran</dt>
                <dd className="mt-0.5 font-medium text-[#43564a]">
                  {file.size >= 1024 * 1024 ? `${(file.size / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(file.size / 1024))} KB`}
                </dd>
              </div>
              <div>
                <dt className="text-[#87938a]">Jenis</dt>
                <dd className="mt-0.5 font-medium uppercase text-[#43564a]">{extension.replace(".", "") || "-"}</dd>
              </div>
            </dl>

            <div className="grid gap-2">
              <button type="button" onClick={() => void copyUrl()} className={smallButton}>
                {copied ? <><Check size={14} aria-hidden="true" /> Tersalin</> : <><Copy size={14} aria-hidden="true" /> Salin URL</>}
              </button>
              <a href={file.url} target="_blank" rel="noreferrer" className={smallButton}>
                <ExternalLink size={14} aria-hidden="true" /> Buka di tab baru
              </a>
              <a href={`${file.url}?download=${encodeURIComponent(file.name)}`} className={smallButton}>
                <Download size={14} aria-hidden="true" /> Unduh
              </a>
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => void remove()}
                className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-100 px-3 py-2 text-xs font-medium text-red-700 transition hover:bg-red-50 disabled:opacity-50"
              >
                <Trash2 size={14} aria-hidden="true" /> {busy === "delete" ? "Menghapus..." : "Hapus file"}
              </button>
            </div>

            {error && <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-xs text-red-700">{error}</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
