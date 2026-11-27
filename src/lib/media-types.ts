/**
 * Jenis file yang boleh diunggah ke Pustaka Media (bucket "media").
 * Dipakai bersama oleh form di browser dan API upload, supaya aturannya sama.
 * Harus sejalan dengan allowed_mime_types bucket di Supabase
 * (supabase/migrations/20261129000000_media_data_files.sql).
 */

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;
export const MAX_UPLOAD_LABEL = "10 MB";

type FileKind = "image" | "pdf" | "data";

interface FileType {
  kind: FileKind;
  mime: string;
  extension: string;
  /** MIME lain yang dikirim browser untuk jenis yang sama. */
  aliases?: string[];
  label: string;
}

export const FILE_TYPES: FileType[] = [
  { kind: "image", mime: "image/jpeg", extension: ".jpg", aliases: ["image/pjpeg"], label: "JPG" },
  { kind: "image", mime: "image/png", extension: ".png", label: "PNG" },
  { kind: "image", mime: "image/webp", extension: ".webp", label: "WebP" },
  { kind: "image", mime: "image/gif", extension: ".gif", label: "GIF" },
  { kind: "pdf", mime: "application/pdf", extension: ".pdf", label: "PDF" },
  {
    kind: "data",
    mime: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    extension: ".xlsx",
    label: "Excel (XLSX)",
  },
  { kind: "data", mime: "text/csv", extension: ".csv", aliases: ["application/csv", "application/vnd.ms-excel"], label: "CSV" },
  { kind: "data", mime: "application/geo+json", extension: ".geojson", aliases: ["application/json"], label: "GeoJSON" },
  { kind: "data", mime: "application/zip", extension: ".zip", aliases: ["application/x-zip-compressed"], label: "ZIP" },
];

const extensionAliases: Record<string, string> = { ".jpeg": ".jpg", ".json": ".geojson" };

/** Cocokkan file dengan jenis yang diizinkan: dari ekstensi dulu (lebih andal), lalu MIME. */
export function matchFileType(name: string, mime: string, kinds?: FileKind[]): FileType | null {
  const raw = name.match(/\.[a-z0-9]+$/i)?.[0]?.toLowerCase() ?? "";
  const extension = extensionAliases[raw] ?? raw;
  const allowed = FILE_TYPES.filter((type) => !kinds || kinds.includes(type.kind));
  const byExtension = allowed.find((type) => type.extension === extension);
  if (byExtension) {
    // Ekstensi gambar/pdf harus cocok dengan isinya menurut browser (bila browser memberi tahu).
    const mimeKnown = mime && mime !== "application/octet-stream";
    if (byExtension.kind !== "data" && mimeKnown && mime !== byExtension.mime && !byExtension.aliases?.includes(mime)) return null;
    return byExtension;
  }
  return allowed.find((type) => type.kind !== "data" && (type.mime === mime || type.aliases?.includes(mime))) ?? null;
}

export function acceptAttribute(kinds: FileKind[]) {
  return FILE_TYPES.filter((type) => kinds.includes(type.kind))
    .flatMap((type) => [type.mime, type.extension])
    .join(",");
}

export function kindsLabel(kinds: FileKind[]) {
  return FILE_TYPES.filter((type) => kinds.includes(type.kind))
    .map((type) => type.label)
    .join(", ");
}

/** Pesan galat yang sama di browser & server. null = boleh diunggah. */
export function checkUpload(file: { name: string; type: string; size: number }, kinds?: FileKind[]): string | null {
  if (file.size === 0) return "File kosong.";
  if (file.size > MAX_UPLOAD_BYTES) {
    return `Ukuran file ${(file.size / 1024 / 1024).toFixed(1)} MB, maksimal ${MAX_UPLOAD_LABEL}. Kompres dulu atau unggah ke Google Drive lalu tempel tautannya.`;
  }
  if (!matchFileType(file.name, file.type, kinds)) {
    return `Format tidak didukung. Yang bisa: ${kindsLabel(kinds ?? ["image", "pdf", "data"])}.`;
  }
  return null;
}

/** Isian "Format" di Data Kualitas Air, dari ekstensi file. */
export function datasetFormatFor(url: string) {
  const extension = url.split("?")[0].match(/\.[a-z0-9]+$/i)?.[0]?.toLowerCase();
  if (extension === ".xlsx" || extension === ".xls") return "Excel (XLSX)";
  if (extension === ".csv") return "CSV / Excel";
  if (extension === ".geojson" || extension === ".json" || extension === ".zip") return "GeoJSON / Peta";
  return "";
}
