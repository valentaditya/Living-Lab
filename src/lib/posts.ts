/**
 * Tulisan jurnal & berita yang diketik langsung di dashboard (Pustaka Jurnal / Berita).
 * Isi tulisan berupa susunan blok (paragraf, subjudul, gambar, kutipan) seperti
 * artikel portal berita: teks, lalu gambar, lalu teks lagi.
 *
 * Disimpan di tabel `content_entries` dengan collection "posts", jadi tidak perlu
 * migrasi database baru.
 */

export const POST_COLLECTION = "posts";

/** Kunci draf browser untuk tulisan baru yang belum pernah disimpan ke server. */
export const NEW_POST_DRAFT_KEY = "post:new";

export const POST_KINDS = [
  { value: "berita", label: "Berita" },
  { value: "jurnal", label: "Jurnal" },
] as const;
export type PostKind = (typeof POST_KINDS)[number]["value"];

export type PostStatus = "draft" | "published";

export interface PostGalleryImage {
  id: string;
  url: string;
  caption: string;
}

export type PostBlock =
  | { id: string; type: "paragraph"; text: string }
  | { id: string; type: "heading"; text: string }
  | { id: string; type: "quote"; text: string }
  | { id: string; type: "image"; url: string; caption: string }
  | { id: string; type: "gallery"; images: PostGalleryImage[] };
export type PostBlockType = PostBlock["type"];

/** Isian yang diketik admin (tanpa id & waktu, yang diatur server). */
export interface PostInput {
  kind: PostKind;
  title: string;
  summary: string;
  author: string;
  category: string;
  /** Wilayah / tag, mis. "Kali Code" atau "DAS Winongo". */
  region: string;
  tags?: string[];
  coverUrl: string;
  coverCaption: string;
  blocks: PostBlock[];
}

export interface Post extends PostInput {
  id: string;
  status: PostStatus;
  createdAt: string;
  updatedAt: string;
  publishedAt: string | null;
}

/** Baris di halaman daftar (tanpa isi blok). */
export interface PostSummary {
  id: string;
  kind: PostKind;
  status: PostStatus;
  title: string;
  author: string;
  category: string;
  region: string;
  coverUrl: string;
  updatedAt: string;
  publishedAt: string | null;
}

export const LIMITS = {
  title: 200,
  summary: 400,
  author: 120,
  category: 60,
  region: 80,
  caption: 300,
  text: 20000,
  blocks: 200,
} as const;

export const newBlockId = () => Math.random().toString(36).slice(2, 10);

export function emptyBlock(type: PostBlockType): PostBlock {
  const id = newBlockId();
  if (type === "image") return { id, type, url: "", caption: "" };
  if (type === "gallery") return { id, type, images: [] };
  return { id, type, text: "" };
}

export function emptyPostInput(): PostInput {
  return {
    kind: "berita",
    title: "",
    summary: "",
    author: "",
    category: "",
    region: "",
    tags: [],
    coverUrl: "",
    coverCaption: "",
    blocks: [emptyBlock("paragraph")],
  };
}

const LINK = /^(\/(?!\/)|https?:\/\/\S+)$/;
const asString = (value: unknown) => (typeof value === "string" ? value : "");

/** True bila blok punya isi yang layak ditampilkan (bukan celah kosong). */
export function isBlockFilled(block: PostBlock): boolean {
  if (block.type === "image") return Boolean(block.url.trim());
  if (block.type === "gallery") return block.images.some((img) => Boolean(img.url.trim()));
  return Boolean(block.text.trim());
}

/**
 * Membersihkan & memeriksa isian dari browser.
 * Draf boleh belum lengkap; tulisan yang diterbitkan wajib punya judul dan isi.
 */
export function validatePostInput(
  raw: unknown,
  status: PostStatus,
): { input: PostInput } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Format tulisan tidak valid." };
  const body = raw as Record<string, unknown>;

  const kind = POST_KINDS.some((option) => option.value === body.kind) ? (body.kind as PostKind) : null;
  if (!kind) return { error: "Pilih jenis tulisan: Berita atau Jurnal." };

  const text = (key: keyof typeof LIMITS, value: unknown, label: string) => {
    const trimmed = asString(value).trim();
    return trimmed.length > LIMITS[key] ? `${label} maksimal ${LIMITS[key]} karakter.` : trimmed;
  };

  const fields = {
    title: text("title", body.title, "Judul"),
    summary: text("summary", body.summary, "Ringkasan"),
    author: text("author", body.author, "Penulis"),
    category: text("category", body.category, "Kategori"),
    region: text("region", body.region, "Wilayah / tag"),
    coverCaption: text("caption", body.coverCaption, "Keterangan foto utama"),
  };
  const tooLong = Object.entries(fields).find(([key, value]) => value !== asString(body[key]).trim());
  if (tooLong) return { error: tooLong[1] };

  const coverUrl = asString(body.coverUrl).trim();
  if (coverUrl && !LINK.test(coverUrl)) return { error: "Alamat foto utama tidak valid." };

  const tags: string[] = [];
  if (body.tags !== undefined) {
    if (!Array.isArray(body.tags)) return { error: "Format tags tidak valid." };
    const seen = new Set<string>();
    for (const rawTag of body.tags) {
      const tag = asString(rawTag).trim();
      if (!tag) continue;
      if (tag.length > 50) return { error: "Setiap tag maksimal 50 karakter." };
      const key = tag.toLowerCase();
      if (!seen.has(key)) {
        seen.add(key);
        tags.push(tag);
      }
      if (tags.length >= 15) break;
    }
  }

  if (!Array.isArray(body.blocks)) return { error: "Isi tulisan tidak valid." };
  if (body.blocks.length > LIMITS.blocks) return { error: `Isi tulisan maksimal ${LIMITS.blocks} blok.` };

  const blocks: PostBlock[] = [];
  for (const [index, item] of body.blocks.entries()) {
    if (!item || typeof item !== "object") return { error: `Blok ke-${index + 1} tidak valid.` };
    const block = item as Record<string, unknown>;
    const id = /^[A-Za-z0-9_-]{1,32}$/.test(asString(block.id)) ? asString(block.id) : newBlockId();
    if (block.type === "image") {
      const url = asString(block.url).trim();
      const caption = asString(block.caption).trim();
      if (url && !LINK.test(url)) return { error: `Alamat gambar pada blok ke-${index + 1} tidak valid.` };
      if (caption.length > LIMITS.caption) return { error: `Keterangan gambar maksimal ${LIMITS.caption} karakter.` };
      blocks.push({ id, type: "image", url, caption });
    } else if (block.type === "gallery") {
      if (!Array.isArray(block.images)) return { error: `Galeri pada blok ke-${index + 1} tidak valid.` };
      if (block.images.length > 30) return { error: `Galeri pada blok ke-${index + 1} maksimal 30 gambar.` };
      const images: PostGalleryImage[] = [];
      for (const [imgIndex, rawImg] of block.images.entries()) {
        if (!rawImg || typeof rawImg !== "object") {
          return { error: `Gambar ke-${imgIndex + 1} pada blok galeri ke-${index + 1} tidak valid.` };
        }
        const img = rawImg as Record<string, unknown>;
        const imgId = /^[A-Za-z0-9_-]{1,32}$/.test(asString(img.id)) ? asString(img.id) : newBlockId();
        const url = asString(img.url).trim();
        const caption = asString(img.caption).trim();
        if (url && !LINK.test(url)) {
          return { error: `Alamat gambar ke-${imgIndex + 1} pada blok galeri ke-${index + 1} tidak valid.` };
        }
        if (caption.length > LIMITS.caption) {
          return { error: `Keterangan gambar galeri maksimal ${LIMITS.caption} karakter.` };
        }
        if (url) images.push({ id: imgId, url, caption });
      }
      blocks.push({ id, type: "gallery", images });
    } else if (block.type === "paragraph" || block.type === "heading" || block.type === "quote") {
      const value = asString(block.text).replace(/\r\n/g, "\n").trim();
      if (value.length > LIMITS.text) return { error: `Blok ke-${index + 1} maksimal ${LIMITS.text} karakter.` };
      blocks.push({ id, type: block.type, text: value });
    } else {
      return { error: `Jenis blok ke-${index + 1} tidak dikenal.` };
    }
  }
  const filled = blocks.filter(isBlockFilled);

  if (status === "published") {
    if (!fields.title) return { error: "Judul wajib diisi sebelum diterbitkan." };
    if (!filled.some((block) => block.type === "paragraph")) {
      return { error: "Tulis minimal satu paragraf sebelum diterbitkan." };
    }
  }

  return { input: { kind, ...fields, tags, coverUrl, blocks: filled } };
}

/** Perkiraan lama baca (±200 kata per menit). */
export function readingMinutes(blocks: PostBlock[]) {
  const words = blocks
    .map((block) => {
      if (block.type === "image") return block.caption;
      if (block.type === "gallery") return block.images.map((img) => img.caption).join(" ");
      return block.text;
    })
    .join(" ")
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export const kindLabel = (kind: PostKind) => POST_KINDS.find((option) => option.value === kind)?.label ?? kind;

/** Gambar untuk kartu/daftar: foto utama, atau gambar pertama di isi tulisan. */
export function postImage(post: Pick<PostInput, "coverUrl" | "blocks">) {
  if (post.coverUrl) return post.coverUrl;
  for (const block of post.blocks) {
    if (block.type === "image" && block.url) return block.url;
    if (block.type === "gallery") {
      const first = block.images.find((img) => img.url);
      if (first) return first.url;
    }
  }
  return "";
}

/** Alamat halaman baca publik untuk tulisan yang sudah terbit. */
export const postPublicPath = (post: { id: string; kind: PostKind }) =>
  post.kind === "jurnal" ? `/pengetahuan/jurnal/baca/${post.id}` : `/berita/baca/${post.id}`;

/** Ambil id tulisan dari alamat halaman baca (dipakai berita yang terhubung ke pustaka). */
export function postIdFromPath(path: string | undefined) {
  return path?.match(/^\/(?:berita|pengetahuan\/jurnal)\/baca\/([A-Za-z0-9_-]{1,64})$/)?.[1] ?? null;
}
