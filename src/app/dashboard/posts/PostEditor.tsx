"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Columns2,
  Eye,
  ExternalLink,
  Heading2,
  ImagePlus,
  Images,
  LoaderCircle,
  PenLine,
  Pilcrow,
  Plus,
  Quote,
  Search,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type TextareaHTMLAttributes,
} from "react";
import {
  emptyBlock,
  emptyPostInput,
  LIMITS,
  NEW_POST_DRAFT_KEY,
  newBlockId,
  POST_KINDS,
  postPublicPath,
  type Post,
  type PostBlock,
  type PostBlockType,
  type PostGalleryImage,
  type PostInput,
  type PostKind,
  type PostStatus,
} from "@/lib/posts";
import { DraftNotice, DraftStatus, useFormDraft, useOnline } from "../drafts";
import { useDebouncedValue } from "../ListControls";
import { Bone, SkeletonRegion } from "../Skeletons";
import { PostPreview, StatusBadge } from "./PostPreview";
import { uploadToMedia } from "../fileInfo";

type View = "write" | "preview" | "split";
type MediaFile = { name: string; url: string };

const REGION_SUGGESTIONS = ["Kali Code", "Sungai Gajah Wong", "Sungai Winongo", "DAS Winongo", "Yogyakarta"];
const CATEGORY_SUGGESTIONS = ["Kegiatan", "Riset", "Pengumuman", "Komunitas", "Lingkungan", "Edukasi", "Opini"];
const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3.5 py-2.5 text-sm text-[#26392b] outline-none focus:border-[#63816a] focus:ring-4 focus:ring-[#63816a]/10";
const labelClass = "block text-xs font-medium text-[#526157]";
const iconButton =
  "rounded-md p-1.5 text-[#68766D] transition hover:bg-[#EEF2EE] hover:text-[#315C40] disabled:cursor-not-allowed disabled:opacity-30";

const BLOCK_OPTIONS: { type: PostBlockType; label: string; icon: typeof Pilcrow }[] = [
  { type: "paragraph", label: "Paragraf", icon: Pilcrow },
  { type: "image", label: "Gambar", icon: ImagePlus },
  { type: "gallery", label: "Galeri", icon: Images },
  { type: "heading", label: "Subjudul", icon: Heading2 },
  { type: "quote", label: "Kutipan", icon: Quote },
];

// ---------------------------------------------------------------- utilitas

async function uploadImage(file: File): Promise<string> {
  return (await uploadToMedia(file, ["image"])).url;
}

function imageFromClipboard(event: ClipboardEvent | DragEvent) {
  const files = "clipboardData" in event ? event.clipboardData.files : event.dataTransfer.files;
  return Array.from(files).find((file) => file.type.startsWith("image/")) ?? null;
}

/** Textarea yang tingginya mengikuti isi, supaya terasa seperti mengetik di kertas. */
function AutoTextarea({
  value,
  textareaRef,
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement> & {
  value: string;
  textareaRef?: (element: HTMLTextAreaElement | null) => void;
}) {
  const local = useRef<HTMLTextAreaElement | null>(null);
  useLayoutEffect(() => {
    const element = local.current;
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  }, [value]);
  return (
    <textarea
      {...props}
      ref={(element) => {
        local.current = element;
        textareaRef?.(element);
      }}
      value={value}
      rows={1}
      className={`block w-full resize-none overflow-hidden bg-transparent outline-none placeholder:text-[#b6bfb8] ${props.className ?? ""}`}
    />
  );
}

// ---------------------------------------------------------------- pustaka media

function MediaPickerDialog({ onClose, onPick }: { onClose: () => void; onPick: (url: string) => void }) {
  const [query, setQuery] = useState("");
  const debounced = useDebouncedValue(query, 300);
  const [result, setResult] = useState<{ query: string; items: MediaFile[] } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/admin/media?type=image&pageSize=60&q=${encodeURIComponent(debounced)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.message ?? "Gagal memuat pustaka media.");
        if (active) setResult({ query: debounced, items: data.items as MediaFile[] });
      })
      .catch((failure: unknown) => active && setError(failure instanceof Error ? failure.message : "Gagal memuat."));
    return () => {
      active = false;
    };
  }, [debounced]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const loading = result === null || result.query !== debounced;

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center bg-[#1E3528]/40 p-0 backdrop-blur-[2px] sm:items-center sm:p-6">
      <button type="button" aria-label="Tutup" className="absolute inset-0 cursor-default" onClick={onClose} />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Pilih gambar dari Pustaka Media"
        className="relative flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#e5ebe4] px-5 py-4">
          <h2 className="text-base font-semibold text-[#24392a]">Pilih dari Pustaka Media</h2>
          <button type="button" onClick={onClose} aria-label="Tutup" className={iconButton}>
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <div className="border-b border-[#e5ebe4] px-5 py-3">
          <div className="relative">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#96A198]" />
            <input
              autoFocus
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Cari nama gambar"
              aria-label="Cari gambar"
              className="w-full rounded-xl border border-[#dce4dc] py-2 pl-9 pr-3 text-sm outline-none focus:border-[#63816a] focus:ring-4 focus:ring-[#63816a]/10"
            />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-5">
          {error ? (
            <p role="alert" className="rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>
          ) : loading ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {Array.from({ length: 8 }, (_, index) => <Bone key={index} className="aspect-[4/3] rounded-lg" />)}
            </div>
          ) : result.items.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#87938a]">
              {debounced ? `Tidak ada gambar yang cocok dengan “${debounced}”.` : "Pustaka Media belum berisi gambar."}
            </p>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {result.items.map((file) => (
                <button
                  key={file.url}
                  type="button"
                  onClick={() => onPick(file.url)}
                  className="group overflow-hidden rounded-lg border border-[#e5ebe4] text-left outline-none transition hover:border-[#63816a] focus-visible:ring-4 focus-visible:ring-[#63816a]/20"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail dari Storage */}
                  <img src={file.url} alt="" loading="lazy" className="aspect-[4/3] w-full bg-[#EEF2EE] object-cover" />
                  <span className="block truncate px-2 py-1.5 text-[11px] text-[#68766D] group-hover:text-[#315C40]">{file.name}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- pemilih gambar

/** Unggah (klik, seret, atau tempel), pilih dari Pustaka Media, atau tempel URL. */
function ImageField({
  url,
  onChange,
  uploading,
  uploadError,
  onUpload,
  label,
}: {
  url: string;
  onChange: (url: string) => void;
  uploading: boolean;
  uploadError: string;
  onUpload: (file: File) => void;
  label: string;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [picking, setPicking] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [showUrl, setShowUrl] = useState(false);

  const dialog = picking && (
    <MediaPickerDialog
      onClose={() => setPicking(false)}
      onPick={(picked) => {
        onChange(picked);
        setPicking(false);
      }}
    />
  );
  const fileInput = (
    <input
      ref={fileRef}
      type="file"
      accept="image/jpeg,image/png,image/webp,image/gif"
      className="hidden"
      onChange={(event) => {
        const file = event.target.files?.[0];
        if (file) onUpload(file);
        event.target.value = "";
      }}
    />
  );

  if (url && !uploading) {
    return (
      <div className="group/image relative">
        {/* eslint-disable-next-line @next/next/no-img-element -- URL bebas dari pustaka media */}
        <img src={url} alt="" className="w-full rounded-lg bg-[#EEF2EE] object-cover" />
        <div className="absolute right-2 top-2 flex gap-1.5 opacity-100 transition sm:opacity-0 sm:group-hover/image:opacity-100 sm:group-focus-within/image:opacity-100">
          <button type="button" onClick={() => fileRef.current?.click()} className="rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-[#315C40] shadow hover:bg-white">
            Ganti
          </button>
          <button type="button" onClick={() => setPicking(true)} className="rounded-lg bg-white/95 px-2.5 py-1.5 text-xs font-medium text-[#315C40] shadow hover:bg-white">
            Pustaka
          </button>
          <button type="button" onClick={() => onChange("")} aria-label={`Hapus ${label}`} className="rounded-lg bg-white/95 px-2 py-1.5 text-red-700 shadow hover:bg-white">
            <X size={14} aria-hidden="true" />
          </button>
        </div>
        {fileInput}
        {dialog}
      </div>
    );
  }

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragOver(false);
        const file = imageFromClipboard(event);
        if (file) onUpload(file);
      }}
      onPaste={(event) => {
        const file = imageFromClipboard(event);
        if (file) {
          event.preventDefault();
          onUpload(file);
        }
      }}
      className={`rounded-xl border-2 border-dashed px-4 py-7 text-center transition ${
        dragOver ? "border-[#63816a] bg-[#EAF1EA]" : "border-[#d3ddd3] bg-[#F7F9F7]"
      }`}
    >
      {uploading ? (
        <p className="inline-flex items-center gap-2 text-sm text-[#526157]">
          <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> Mengunggah gambar...
        </p>
      ) : (
        <>
          <ImagePlus size={24} className="mx-auto text-[#96A198]" aria-hidden="true" />
          <p className="mt-2 text-sm text-[#526157]">Seret gambar ke sini, atau</p>
          <div className="mt-3 flex flex-wrap justify-center gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
            >
              <Upload size={14} aria-hidden="true" /> Unggah dari perangkat
            </button>
            <button
              type="button"
              onClick={() => setPicking(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-3 py-1.5 text-xs font-medium text-[#385944] hover:bg-[#f5f8f5]"
            >
              <Images size={14} aria-hidden="true" /> Pilih dari Pustaka Media
            </button>
            <button
              type="button"
              onClick={() => setShowUrl((shown) => !shown)}
              className="rounded-lg px-2 py-1.5 text-xs text-[#68766D] underline-offset-2 hover:underline"
            >
              Pakai URL
            </button>
          </div>
          {showUrl && (
            <input
              type="url"
              autoFocus
              placeholder="https://..."
              aria-label={`URL ${label}`}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  onChange(event.currentTarget.value.trim());
                }
              }}
              onBlur={(event) => event.target.value.trim() && onChange(event.target.value.trim())}
              className="mx-auto mt-3 block w-full max-w-md rounded-lg border border-[#dce4dc] bg-white px-3 py-2 text-sm outline-none focus:border-[#63816a]"
            />
          )}
          <p className="mt-3 text-[11px] text-[#96A198]">JPG, PNG, WebP, GIF · maks. 10 MB · bisa juga tempel (Ctrl+V)</p>
        </>
      )}
      {uploadError && <p role="alert" className="mt-3 text-xs text-red-700">{uploadError}</p>}
      {fileInput}
      {dialog}
    </div>
  );
}

function GalleryBlockEditor({
  images,
  onChange,
}: {
  images: PostGalleryImage[];
  onChange: (images: PostGalleryImage[]) => void;
}) {
  const [picking, setPicking] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement | null>(null);

  async function uploadMany(files: File[]) {
    const imageFiles = files.filter((file) => file.type.startsWith("image/"));
    if (imageFiles.length === 0) return;
    setUploading(true);
    setUploadError("");
    try {
      const uploaded: PostGalleryImage[] = [];
      for (const file of imageFiles) {
        const url = await uploadImage(file);
        uploaded.push({ id: newBlockId(), url, caption: "" });
      }
      onChange([...images, ...uploaded]);
    } catch (failure) {
      setUploadError(failure instanceof Error ? failure.message : "Gagal mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  }

  function addUrl(raw: string) {
    const trimmed = raw.trim();
    if (!trimmed) return;
    onChange([...images, { id: newBlockId(), url: trimmed, caption: "" }]);
    setUrlValue("");
    setShowUrl(false);
  }

  function moveImage(index: number, offset: number) {
    const next = [...images];
    const [moved] = next.splice(index, 1);
    next.splice(index + offset, 0, moved);
    onChange(next);
  }

  return (
    <div className="my-3 rounded-xl border border-[#dce4dc] bg-[#F7F9F7] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#315C40]">
          <Images size={15} aria-hidden="true" /> Galeri Foto ({images.length} gambar)
        </span>
        <span className="text-[11px] text-[#7a867e]">Pembaca dapat menggeser foto ke samping</span>
      </div>

      {images.length > 0 && (
        <div className="mb-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {images.map((img, index) => (
            <div key={img.id} className="overflow-hidden rounded-lg border border-[#dce4dc] bg-white">
              <div className="relative aspect-[16/10] bg-[#EEF2EE]">
                {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau URL bebas */}
                <img src={img.url} alt="" className="h-full w-full object-cover" />
                <div className="absolute right-1.5 top-1.5 flex items-center gap-1">
                  <button
                    type="button"
                    disabled={index === 0}
                    onClick={() => moveImage(index, -1)}
                    aria-label="Geser ke kiri"
                    className="rounded-md bg-white/95 p-1 text-[#315C40] shadow hover:bg-white disabled:opacity-35"
                  >
                    <ChevronLeft size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    disabled={index === images.length - 1}
                    onClick={() => moveImage(index, 1)}
                    aria-label="Geser ke kanan"
                    className="rounded-md bg-white/95 p-1 text-[#315C40] shadow hover:bg-white disabled:opacity-35"
                  >
                    <ChevronRight size={14} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onChange(images.filter((item) => item.id !== img.id))}
                    aria-label="Hapus gambar dari galeri"
                    className="rounded-md bg-white/95 p-1 text-red-700 shadow hover:bg-white"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                </div>
                <span className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  #{index + 1}
                </span>
              </div>
              <input
                value={img.caption}
                maxLength={LIMITS.caption}
                onChange={(event) =>
                  onChange(
                    images.map((item) =>
                      item.id === img.id ? { ...item, caption: event.target.value } : item,
                    ),
                  )
                }
                placeholder="Keterangan foto (opsional)"
                aria-label={`Keterangan foto ${index + 1}`}
                className="w-full border-t border-[#eef2ee] bg-white px-2.5 py-2 text-xs text-[#33453a] outline-none placeholder:text-[#b6bfb8]"
              />
            </div>
          ))}
        </div>
      )}

      <div
        onDragOver={(event) => {
          event.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(event) => {
          event.preventDefault();
          setDragOver(false);
          void uploadMany(Array.from(event.dataTransfer.files));
        }}
        className={`rounded-xl border-2 border-dashed px-4 py-5 text-center transition ${
          dragOver ? "border-[#63816a] bg-[#EAF1EA]" : "border-[#d3ddd3] bg-white"
        }`}
      >
        {uploading ? (
          <p className="inline-flex items-center gap-2 text-sm text-[#526157]">
            <LoaderCircle size={16} className="animate-spin" aria-hidden="true" /> Mengunggah gambar...
          </p>
        ) : (
          <>
            <p className="text-xs text-[#526157]">Seret beberapa gambar sekaligus ke sini, atau</p>
            <div className="mt-2.5 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="inline-flex items-center gap-1.5 rounded-lg bg-brand px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-dark"
              >
                <Upload size={14} aria-hidden="true" /> Unggah beberapa gambar
              </button>
              <button
                type="button"
                onClick={() => setPicking(true)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-3 py-1.5 text-xs font-medium text-[#385944] hover:bg-[#f5f8f5]"
              >
                <Images size={14} aria-hidden="true" /> Tambah dari Pustaka
              </button>
              <button
                type="button"
                onClick={() => setShowUrl((shown) => !shown)}
                className="rounded-lg px-2 py-1.5 text-xs text-[#68766D] underline-offset-2 hover:underline"
              >
                Pakai URL
              </button>
            </div>
            {showUrl && (
              <div className="mx-auto mt-3 flex max-w-md gap-2">
                <input
                  type="url"
                  autoFocus
                  value={urlValue}
                  onChange={(event) => setUrlValue(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter") {
                      event.preventDefault();
                      addUrl(urlValue);
                    }
                  }}
                  placeholder="https://..."
                  aria-label="URL gambar galeri"
                  className="flex-1 rounded-lg border border-[#dce4dc] bg-white px-3 py-1.5 text-xs outline-none focus:border-[#63816a]"
                />
                <button
                  type="button"
                  onClick={() => addUrl(urlValue)}
                  className="rounded-lg bg-[#315C40] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#244530]"
                >
                  Tambah
                </button>
              </div>
            )}
          </>
        )}
        {uploadError && <p role="alert" className="mt-2 text-xs text-red-700">{uploadError}</p>}
      </div>

      <input
        ref={fileRef}
        type="file"
        multiple
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(event) => {
          const files = event.target.files ? Array.from(event.target.files) : [];
          if (files.length > 0) void uploadMany(files);
          event.target.value = "";
        }}
      />

      {picking && (
        <MediaPickerDialog
          onClose={() => setPicking(false)}
          onPick={(picked) => {
            onChange([...images, { id: newBlockId(), url: picked, caption: "" }]);
            setPicking(false);
          }}
        />
      )}
    </div>
  );
}

// ---------------------------------------------------------------- penyisip blok

function InsertMenu({ onInsert, alwaysOpen = false }: { onInsert: (type: PostBlockType) => void; alwaysOpen?: boolean }) {
  const [open, setOpen] = useState(alwaysOpen);
  if (!open) {
    return (
      <div className="group/insert relative flex h-6 items-center justify-center">
        <span className="absolute inset-x-0 top-1/2 h-px bg-transparent transition group-hover/insert:bg-[#dce4dc]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Sisipkan blok di sini"
          title="Sisipkan paragraf / gambar di sini"
          className="relative rounded-full border border-[#dce4dc] bg-white p-0.5 text-[#96A198] opacity-0 transition hover:text-[#315C40] focus-visible:opacity-100 group-hover/insert:opacity-100"
        >
          <Plus size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }
  return (
    <div className={`flex flex-wrap items-center justify-center gap-2 ${alwaysOpen ? "py-3" : "py-2"}`}>
      {alwaysOpen && <span className="mr-1 text-xs text-[#96A198]">Tambah:</span>}
      {BLOCK_OPTIONS.map(({ type, label, icon: Icon }) => (
        <button
          key={type}
          type="button"
          onClick={() => {
            onInsert(type);
            if (!alwaysOpen) setOpen(false);
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-3 py-1.5 text-xs font-medium text-[#385944] transition hover:border-[#63816a] hover:bg-[#f5f8f5]"
        >
          <Icon size={14} aria-hidden="true" /> {label}
        </button>
      ))}
      {!alwaysOpen && (
        <button type="button" onClick={() => setOpen(false)} aria-label="Batal" className={iconButton}>
          <X size={14} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- editor

function EditorSkeleton() {
  return (
    <SkeletonRegion label="Memuat tulisan">
      <Bone className="mb-6 h-14 w-full rounded-2xl" />
      <div className="mx-auto max-w-[760px] space-y-4 rounded-2xl bg-white p-10">
        <Bone className="h-10 w-3/4" />
        <Bone className="h-4 w-1/2" />
        <Bone className="h-64 w-full rounded-lg" />
        <Bone className="h-4 w-full" />
        <Bone className="h-4 w-5/6" />
      </div>
    </SkeletonRegion>
  );
}

type Meta = { id: string | null; status: PostStatus; publishedAt: string | null; updatedAt: string | null };

export function PostEditor({ postId, initialView = "write" }: { postId: string | null; initialView?: View }) {
  const router = useRouter();
  const online = useOnline();
  const [input, setInput] = useState<PostInput>(() => emptyPostInput());
  const [meta, setMeta] = useState<Meta>({ id: postId, status: "draft", publishedAt: null, updatedAt: null });
  const [loaded, setLoaded] = useState(postId === null);
  const [loadError, setLoadError] = useState("");
  const [view, setView] = useState<View>(initialView);
  const [saving, setSaving] = useState<PostStatus | null>(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [uploads, setUploads] = useState<Record<string, { busy: boolean; error: string }>>({});
  const [tagDraft, setTagDraft] = useState("");
  const blockRefs = useRef(new Map<string, HTMLTextAreaElement>());
  const [focusTarget, setFocusTarget] = useState<{ id: string; at: "start" | "end" } | null>(null);

  useEffect(() => {
    if (postId === null) return;
    fetch(`/api/admin/posts/${postId}`)
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(result.message ?? "Gagal memuat tulisan.");
        const post = result.post as Post;
        setInput({
          kind: post.kind,
          title: post.title,
          summary: post.summary,
          author: post.author,
          category: post.category,
          region: post.region ?? "",
          tags: post.tags ?? [],
          coverUrl: post.coverUrl,
          coverCaption: post.coverCaption,
          blocks: post.blocks.length ? post.blocks : [emptyBlock("paragraph")],
        });
        setMeta({ id: post.id, status: post.status, publishedAt: post.publishedAt, updatedAt: post.updatedAt });
        setLoaded(true);
      })
      .catch((failure: unknown) => setLoadError(failure instanceof Error ? failure.message : "Gagal memuat tulisan."));
  }, [postId]);

  const draft = useFormDraft<PostInput>(
    loaded ? (postId ? `post:${postId}` : NEW_POST_DRAFT_KEY) : null,
    input,
    setInput,
  );

  // Fokuskan blok yang baru disisipkan / dipindah kursornya.
  useEffect(() => {
    if (!focusTarget) return;
    const element = blockRefs.current.get(focusTarget.id);
    if (!element) return;
    element.focus();
    const position = focusTarget.at === "start" ? 0 : element.value.length;
    element.setSelectionRange(position, position);
    setFocusTarget(null);
  }, [focusTarget, input.blocks]);

  const update = <K extends keyof PostInput>(key: K, value: PostInput[K]) =>
    setInput((current) => ({ ...current, [key]: value }));

  const setBlocks = useCallback(
    (change: (blocks: PostBlock[]) => PostBlock[]) => setInput((current) => ({ ...current, blocks: change(current.blocks) })),
    [],
  );
  const patchBlock = (id: string, patch: Partial<PostBlock>) =>
    setBlocks((blocks) => blocks.map((block) => (block.id === id ? ({ ...block, ...patch } as PostBlock) : block)));

  function insertBlock(index: number, type: PostBlockType, text = "") {
    const block = emptyBlock(type);
    if (block.type !== "image" && block.type !== "gallery") block.text = text;
    setBlocks((blocks) => [...blocks.slice(0, index), block, ...blocks.slice(index)]);
    if (type !== "image" && type !== "gallery") setFocusTarget({ id: block.id, at: "start" });
    return block;
  }

  function removeBlock(id: string) {
    setBlocks((blocks) => {
      const next = blocks.filter((block) => block.id !== id);
      return next.length ? next : [emptyBlock("paragraph")];
    });
  }

  function moveBlock(index: number, offset: number) {
    setBlocks((blocks) => {
      const next = [...blocks];
      const [moved] = next.splice(index, 1);
      next.splice(index + offset, 0, moved);
      return next;
    });
  }

  async function uploadInto(key: string, file: File, apply: (url: string) => void) {
    setUploads((current) => ({ ...current, [key]: { busy: true, error: "" } }));
    try {
      const url = await uploadImage(file);
      apply(url);
      setUploads((current) => {
        const next = { ...current };
        delete next[key];
        return next;
      });
    } catch (failure) {
      setUploads((current) => ({
        ...current,
        [key]: { busy: false, error: failure instanceof Error ? failure.message : "Gagal mengunggah." },
      }));
    }
  }

  /** Tempel gambar di tengah teks: gambar disisipkan sebagai blok baru setelah paragraf ini. */
  function pasteImageAfter(index: number, file: File) {
    const block = insertBlock(index + 1, "image");
    void uploadInto(block.id, file, (url) => patchBlock(block.id, { url }));
  }

  function onTextKeyDown(event: KeyboardEvent<HTMLTextAreaElement>, block: PostBlock, index: number) {
    if (block.type === "image" || block.type === "gallery") return;
    const element = event.currentTarget;
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      // Enter = paragraf baru (teks setelah kursor ikut pindah). Shift+Enter = baris baru.
      event.preventDefault();
      const before = element.value.slice(0, element.selectionStart);
      const after = element.value.slice(element.selectionEnd);
      patchBlock(block.id, { text: before });
      insertBlock(index + 1, "paragraph", after);
    } else if (event.key === "Backspace" && element.value === "" && input.blocks.length > 1) {
      event.preventDefault();
      const previous = input.blocks[index - 1];
      removeBlock(block.id);
      if (previous && previous.type !== "image" && previous.type !== "gallery") {
        setFocusTarget({ id: previous.id, at: "end" });
      }
    }
  }

  async function save(status: PostStatus) {
    setSaving(status);
    setNotice("");
    setError("");
    try {
      const response = await fetch(meta.id ? `/api/admin/posts/${meta.id}` : "/api/admin/posts", {
        method: meta.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status, post: input }),
      });
      const result = await response.json();
      if (!response.ok) throw new Error(result.message ?? "Gagal menyimpan.");
      const post = result.post as Post;
      draft.markSaved();
      setMeta({ id: post.id, status: post.status, publishedAt: post.publishedAt, updatedAt: post.updatedAt });
      setNotice(
        status === "published"
          ? meta.status === "published" ? "Perubahan diterbitkan." : "Tulisan diterbitkan."
          : meta.status === "published" ? "Tulisan ditarik menjadi draf." : "Draf disimpan ke server.",
      );
      if (!meta.id) router.replace(`/dashboard/posts/${post.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal menyimpan.");
    } finally {
      setSaving(null);
    }
  }

  // Ctrl/⌘ + S: simpan tanpa mengubah status (tulisan baru = draf).
  const saveRef = useRef(save);
  useEffect(() => {
    saveRef.current = save;
  });
  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault();
        if (loaded && !saving && navigator.onLine) void saveRef.current(meta.status);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [loaded, saving, meta.status]);

  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl">
        <Link href="/dashboard/posts" className="mb-5 inline-flex items-center gap-1.5 text-sm text-[#526157] hover:text-[#315C40]">
          <ArrowLeft size={16} aria-hidden="true" /> Kembali ke daftar
        </Link>
        <div role="alert" className="rounded-2xl border border-red-100 bg-red-50 p-5 text-sm text-red-700">
          <p className="font-medium">Tulisan belum bisa dibuka.</p>
          <p className="mt-1">{loadError}</p>
        </div>
      </div>
    );
  }
  if (!loaded) return <EditorSkeleton />;

  const published = meta.status === "published";
  const busy = saving !== null || !online || Object.values(uploads).some((upload) => upload.busy);

  const writer = (
    <div className="space-y-6">
      <DraftNotice draft={draft} />

      <section className="rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6" aria-label="Info tulisan">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <label className={labelClass}>
            Jenis tulisan
            <select value={input.kind} onChange={(event) => update("kind", event.target.value as PostKind)} className={inputClass}>
              {POST_KINDS.map((option) => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </label>
          <label className={labelClass}>
            Kategori
            <input
              list="post-categories"
              value={input.category}
              maxLength={LIMITS.category}
              onChange={(event) => update("category", event.target.value)}
              placeholder="Mis. Kegiatan"
              className={inputClass}
            />
            <datalist id="post-categories">
              {CATEGORY_SUGGESTIONS.map((category) => <option key={category} value={category} />)}
            </datalist>
          </label>
          <label className={labelClass}>
            Wilayah / tag
            <input
              list="post-regions"
              value={input.region}
              maxLength={LIMITS.region}
              onChange={(event) => update("region", event.target.value)}
              placeholder="Mis. Kali Code"
              className={inputClass}
            />
            <datalist id="post-regions">
              {REGION_SUGGESTIONS.map((region) => <option key={region} value={region} />)}
            </datalist>
          </label>
          <label className={labelClass}>
            Penulis
            <input
              value={input.author}
              maxLength={LIMITS.author}
              onChange={(event) => update("author", event.target.value)}
              placeholder="Tim Living Lab"
              className={inputClass}
            />
          </label>
        </div>

        <div className="mt-4">
          <p className={labelClass}>Tags (tampil di bawah berita &amp; untuk SEO)</p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 rounded-xl border border-[#dce4dc] bg-white px-3 py-2 focus-within:border-[#63816a] focus-within:ring-4 focus-within:ring-[#63816a]/10">
            {(input.tags ?? []).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-[#eff2f6] px-3 py-1 text-xs font-medium text-[#3b4754]"
              >
                {tag}
                <button
                  type="button"
                  onClick={() =>
                    update(
                      "tags",
                      (input.tags ?? []).filter((item) => item !== tag),
                    )
                  }
                  aria-label={`Hapus tag ${tag}`}
                  className="rounded-full p-0.5 text-[#68766D] hover:bg-black/5 hover:text-red-700"
                >
                  <X size={12} aria-hidden="true" />
                </button>
              </span>
            ))}
            <input
              type="text"
              value={tagDraft}
              maxLength={50}
              onChange={(event) => setTagDraft(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === ",") {
                  event.preventDefault();
                  const nextTag = tagDraft.replace(/,/g, "").trim();
                  if (!nextTag) return;
                  const current = input.tags ?? [];
                  if (
                    current.length < 15 &&
                    !current.some((item) => item.toLowerCase() === nextTag.toLowerCase())
                  ) {
                    update("tags", [...current, nextTag]);
                  }
                  setTagDraft("");
                }
              }}
              placeholder="Ketik tag lalu tekan Enter (mis. kali code, konservasi)"
              aria-label="Tambah tag berita"
              className="min-w-[200px] flex-1 bg-transparent py-1 text-sm text-[#26392b] outline-none placeholder:text-[#b6bfb8]"
            />
          </div>
        </div>
      </section>

      <section className="rounded-2xl border border-[#e5ebe4] bg-white px-5 py-7 sm:px-10 sm:py-10" aria-label="Naskah">
        <div className="mx-auto max-w-[680px]">
          <AutoTextarea
            value={input.title}
            maxLength={LIMITS.title}
            onChange={(event) => update("title", event.target.value.replace(/\n/g, " "))}
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
                const first = input.blocks[0];
                if (first && first.type !== "image") setFocusTarget({ id: first.id, at: "start" });
              }
            }}
            placeholder="Judul tulisan"
            aria-label="Judul"
            className="text-[28px] font-bold leading-tight tracking-tight text-[#14201a] sm:text-[34px]"
          />
          <AutoTextarea
            value={input.summary}
            maxLength={LIMITS.summary}
            onChange={(event) => update("summary", event.target.value.replace(/\n/g, " "))}
            placeholder="Ringkasan singkat (opsional), tampil di bawah judul"
            aria-label="Ringkasan"
            className="mt-3 text-base leading-7 text-[#5b675f]"
          />

          <div className="mt-6">
            <p className="mb-2 text-xs font-medium text-[#526157]">Foto utama</p>
            <ImageField
              label="foto utama"
              url={input.coverUrl}
              onChange={(url) => update("coverUrl", url)}
              uploading={uploads.cover?.busy ?? false}
              uploadError={uploads.cover?.error ?? ""}
              onUpload={(file) => void uploadInto("cover", file, (url) => update("coverUrl", url))}
            />
            {input.coverUrl && (
              <input
                value={input.coverCaption}
                maxLength={LIMITS.caption}
                onChange={(event) => update("coverCaption", event.target.value)}
                placeholder="Keterangan foto (mis. Warga membersihkan Kali Code, Sabtu (21/11). Foto: Tim Living Lab)"
                aria-label="Keterangan foto utama"
                className="mt-2 w-full border-0 border-b border-transparent bg-transparent py-1 text-[13px] text-[#7a867e] outline-none placeholder:text-[#b6bfb8] focus:border-[#dce4dc]"
              />
            )}
          </div>

          <div className="mt-6 border-t border-[#eef2ee] pt-4">
            {input.blocks.map((block, index) => {
              const upload = uploads[block.id];
              const isText = block.type !== "image" && block.type !== "gallery";
              return (
                <div key={block.id}>
                  {index > 0 && <InsertMenu onInsert={(type) => insertBlock(index, type)} />}
                  <div className="group/block relative rounded-lg transition focus-within:bg-[#FAFBFA] hover:bg-[#FAFBFA] sm:-mx-3 sm:px-3">
                    <div className="absolute -top-3 right-1 z-10 flex items-center gap-0.5 rounded-lg border border-[#e5ebe4] bg-white px-1 opacity-0 shadow-sm transition group-focus-within/block:opacity-100 group-hover/block:opacity-100">
                      {isText &&
                        BLOCK_OPTIONS.filter((option) => option.type !== "image" && option.type !== "gallery").map(({ type, label, icon: Icon }) => (
                          <button
                            key={type}
                            type="button"
                            title={`Jadikan ${label.toLowerCase()}`}
                            aria-label={`Jadikan ${label.toLowerCase()}`}
                            aria-pressed={block.type === type}
                            onClick={() => patchBlock(block.id, { type } as Partial<PostBlock>)}
                            className={`${iconButton} ${block.type === type ? "bg-[#EAF1EA] text-[#315C40]" : ""}`}
                          >
                            <Icon size={14} aria-hidden="true" />
                          </button>
                        ))}
                      {isText && <span className="mx-0.5 h-4 w-px bg-[#e5ebe4]" aria-hidden="true" />}
                      <button type="button" title="Naikkan" aria-label="Naikkan blok" disabled={index === 0} onClick={() => moveBlock(index, -1)} className={iconButton}>
                        <ArrowUp size={14} aria-hidden="true" />
                      </button>
                      <button type="button" title="Turunkan" aria-label="Turunkan blok" disabled={index === input.blocks.length - 1} onClick={() => moveBlock(index, 1)} className={iconButton}>
                        <ArrowDown size={14} aria-hidden="true" />
                      </button>
                      <button type="button" title="Hapus blok" aria-label="Hapus blok" onClick={() => removeBlock(block.id)} className={`${iconButton} hover:!text-red-700`}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>

                    {block.type === "gallery" ? (
                      <GalleryBlockEditor
                        images={block.images}
                        onChange={(images) => patchBlock(block.id, { images })}
                      />
                    ) : block.type === "image" ? (
                      <figure className="py-3">
                        <ImageField
                          label="gambar"
                          url={block.url}
                          onChange={(url) => patchBlock(block.id, { url })}
                          uploading={upload?.busy ?? false}
                          uploadError={upload?.error ?? ""}
                          onUpload={(file) => void uploadInto(block.id, file, (url) => patchBlock(block.id, { url }))}
                        />
                        <input
                          value={block.caption}
                          maxLength={LIMITS.caption}
                          onChange={(event) => patchBlock(block.id, { caption: event.target.value })}
                          placeholder="Keterangan gambar (opsional)"
                          aria-label="Keterangan gambar"
                          className="mt-2 w-full border-0 bg-transparent py-1 text-[13px] text-[#7a867e] outline-none placeholder:text-[#b6bfb8]"
                        />
                      </figure>
                    ) : (
                      <AutoTextarea
                        value={block.text}
                        maxLength={LIMITS.text}
                        textareaRef={(element) => {
                          if (element) blockRefs.current.set(block.id, element);
                          else blockRefs.current.delete(block.id);
                        }}
                        onChange={(event) => patchBlock(block.id, { text: event.target.value })}
                        onKeyDown={(event) => onTextKeyDown(event, block, index)}
                        onPaste={(event) => {
                          const file = imageFromClipboard(event);
                          if (file) {
                            event.preventDefault();
                            pasteImageAfter(index, file);
                          }
                        }}
                        onDrop={(event) => {
                          const file = imageFromClipboard(event);
                          if (file) {
                            event.preventDefault();
                            pasteImageAfter(index, file);
                          }
                        }}
                        aria-label={block.type === "heading" ? "Subjudul" : block.type === "quote" ? "Kutipan" : "Paragraf"}
                        placeholder={
                          block.type === "heading"
                            ? "Subjudul"
                            : block.type === "quote"
                              ? "Tulis kutipan..."
                              : index === 0
                                ? "Mulai menulis di sini..."
                                : "Lanjutkan tulisan..."
                        }
                        className={
                          block.type === "heading"
                            ? "py-2 text-[22px] font-bold leading-snug text-[#14201a]"
                            : block.type === "quote"
                              ? "my-2 border-l-4 border-[#1b7a43] bg-[#f4f8f4] px-5 py-4 text-[18px] italic leading-8 text-[#33453a]"
                              : "py-2 text-[17px] leading-8 text-[#26332b]"
                        }
                      />
                    )}
                  </div>
                </div>
              );
            })}
            <div className="mt-4 rounded-xl border border-dashed border-[#dce4dc]">
              <InsertMenu alwaysOpen onInsert={(type) => insertBlock(input.blocks.length, type)} />
            </div>
            <p className="mt-3 text-center text-[11px] text-[#96A198]">
              Enter = paragraf baru · Shift+Enter = baris baru · tempel gambar langsung dengan Ctrl+V · Ctrl+S = simpan
            </p>
          </div>
        </div>
      </section>
    </div>
  );

  const preview = (
    <div className="overflow-hidden rounded-2xl border border-[#e5ebe4] bg-white">
      <div className="flex items-center gap-2 border-b border-[#e5ebe4] bg-[#f6f8f5] px-4 py-2.5 text-xs font-medium text-[#526157]">
        <Eye size={14} aria-hidden="true" /> Pratinjau tampilan pembaca
      </div>
      <PostPreview post={input} date={meta.publishedAt} />
    </div>
  );

  const viewOptions: { value: View; label: string; icon: typeof Eye; className?: string }[] = [
    { value: "write", label: "Tulis", icon: PenLine },
    { value: "preview", label: "Pratinjau", icon: Eye },
    { value: "split", label: "Berdampingan", icon: Columns2, className: "hidden xl:inline-flex" },
  ];

  return (
    <>
      <div className="sticky top-[68px] z-20 -mx-4 mb-6 border-b border-[#E3E9E2] bg-[#F5F7F4]/95 px-4 py-3 backdrop-blur sm:-mx-7 sm:px-7 lg:-mx-10 lg:px-10">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/dashboard/posts" aria-label="Kembali ke daftar" className="rounded-lg p-2 text-[#526157] hover:bg-white hover:text-[#315C40]">
            <ArrowLeft size={18} aria-hidden="true" />
          </Link>
          <div className="min-w-0">
            <p className="flex items-center gap-2 text-sm font-semibold text-[#1d3024]">
              {meta.id ? "Ubah tulisan" : "Tulisan baru"} <StatusBadge status={meta.status} />
            </p>
            <DraftStatusLine draft={draft} saved={meta.id !== null} />
          </div>
          <div role="group" aria-label="Tampilan" className="flex gap-1 rounded-xl bg-[#E8EEE8] p-1 sm:ml-4">
            {viewOptions.map(({ value, label, icon: Icon, className }) => (
              <button
                key={value}
                type="button"
                aria-pressed={view === value}
                onClick={() => setView(value)}
                className={`${className ?? "inline-flex"} items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  view === value ? "bg-white text-[#315C40] shadow-sm" : "text-[#68766D] hover:text-[#315C40]"
                }`}
              >
                <Icon size={14} aria-hidden="true" /> {label}
              </button>
            ))}
          </div>
          <div className="ml-auto flex flex-wrap gap-2">
            {published && meta.id && (
              <a
                href={postPublicPath({ id: meta.id, kind: input.kind })}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium text-[#1b7a43] hover:bg-white"
              >
                <ExternalLink size={14} aria-hidden="true" /> Lihat di website
              </a>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void save("draft")}
              className="rounded-xl border border-[#dce4dc] bg-white px-4 py-2 text-sm font-medium text-[#385944] transition hover:bg-[#f5f8f5] disabled:opacity-50"
            >
              {saving === "draft" ? "Menyimpan..." : published ? "Jadikan draf" : "Simpan draf"}
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void save("published")}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand px-4 py-2 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-50"
            >
              <Send size={14} aria-hidden="true" />
              {saving === "published" ? "Menyimpan..." : published ? "Perbarui" : "Terbitkan"}
            </button>
          </div>
        </div>
      </div>

      {notice && <p role="status" className="mb-5 rounded-xl bg-[#eaf4e9] px-4 py-3 text-sm text-[#315b3d]">{notice}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {view === "write" && <div className="mx-auto max-w-[900px]">{writer}</div>}
      {view === "preview" && <div className="mx-auto max-w-[900px]">{preview}</div>}
      {view === "split" && (
        <div className="grid items-start gap-6 xl:grid-cols-2">
          {writer}
          <div className="xl:sticky xl:top-[150px] xl:max-h-[calc(100vh-170px)] xl:overflow-y-auto xl:rounded-2xl">{preview}</div>
        </div>
      )}
    </>
  );
}

/** Status draf lokal di bawah judul toolbar. */
function DraftStatusLine({ draft, saved }: { draft: { dirty: boolean; savedAt: number | null }; saved: boolean }) {
  if (!draft.dirty) {
    return <p className="text-xs text-[#87938a]">{saved ? "Semua perubahan sudah tersimpan" : "Belum ada isi"}</p>;
  }
  return (
    <p className="text-xs [&>span]:mr-0">
      <DraftStatus draft={draft} />
    </p>
  );
}
