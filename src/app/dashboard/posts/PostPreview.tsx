import { Clock, UserRound } from "lucide-react";
import { isBlockFilled, kindLabel, readingMinutes, type PostInput, type PostStatus } from "@/lib/posts";
import { PostGalleryCarousel } from "./PostGalleryCarousel";
import { ShareArticleButtons } from "./ShareArticleButtons";

export function StatusBadge({ status }: { status: PostStatus }) {
  return status === "published" ? (
    <span className="rounded-full bg-[#eaf4e9] px-2 py-0.5 text-[11px] font-medium text-[#1b7a43]">Terbit</span>
  ) : (
    <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">Draf</span>
  );
}

const dateFormat = new Intl.DateTimeFormat("id-ID", {
  weekday: "long",
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Paragraf: baris baru di dalam satu blok tetap menjadi baris baru. */
function Lines({ text }: { text: string }) {
  return text.split("\n").map((line, index, lines) => (
    <span key={index}>
      {line}
      {index < lines.length - 1 && <br />}
    </span>
  ));
}

/**
 * Tampilan artikel seperti portal berita: kategori, judul besar, penulis & waktu,
 * foto utama dengan keterangan, lalu isi (teks dan gambar bergantian).
 */
export function PostPreview({
  post,
  date,
  sharePath,
}: {
  post: PostInput;
  date?: string | null;
  sharePath?: string;
}) {
  const blocks = post.blocks.filter(isBlockFilled);
  const shownDate = dateFormat.format(date ? new Date(date) : new Date());
  const visibleTags =
    post.tags && post.tags.length > 0
      ? post.tags
      : [post.category, post.region].map((item) => item.trim()).filter(Boolean);

  return (
    <article className="mx-auto w-full max-w-[720px] bg-white px-5 py-8 font-sans text-[#1f2a23] sm:px-10 sm:py-10">
      <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1b7a43]">
        {kindLabel(post.kind)}
        {post.category && <span className="text-[#8a958d]"> · {post.category}</span>}
        {post.region && <span className="text-[#8a958d]"> · {post.region}</span>}
      </p>
      <h1 className="mt-3 text-[28px] font-bold leading-tight tracking-tight text-[#14201a] sm:text-[34px]">
        {post.title || <span className="text-[#b6bfb8]">Judul tulisan</span>}
      </h1>
      {post.summary && <p className="mt-3 text-base leading-7 text-[#5b675f]">{post.summary}</p>}

      <div className="mt-5 flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-[#e8ece8] pb-5 text-[13px] text-[#6d7a71]">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#33453a]">
          <UserRound size={14} aria-hidden="true" /> {post.author || "Tim Living Lab"}
        </span>
        <span>{shownDate} WIB</span>
        <span className="inline-flex items-center gap-1">
          <Clock size={13} aria-hidden="true" /> {readingMinutes(blocks)} menit baca
        </span>
      </div>

      {post.coverUrl && (
        <figure className="mt-6">
          {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau memakai URL bebas */}
          <img src={post.coverUrl} alt={post.coverCaption || post.title} className="w-full rounded-lg object-cover" />
          {post.coverCaption && (
            <figcaption className="mt-2 text-[13px] leading-5 text-[#7a867e]">{post.coverCaption}</figcaption>
          )}
        </figure>
      )}

      <div className="mt-7 space-y-5 text-[17px] leading-8 text-[#26332b]">
        {blocks.length === 0 && <p className="text-[#b6bfb8]">Isi tulisan akan tampil di sini.</p>}
        {blocks.map((block) => {
          switch (block.type) {
            case "paragraph":
              return (
                <p key={block.id}>
                  <Lines text={block.text} />
                </p>
              );
            case "heading":
              return (
                <h2 key={block.id} className="pt-2 text-[22px] font-bold leading-snug text-[#14201a]">
                  {block.text}
                </h2>
              );
            case "quote":
              return (
                <blockquote
                  key={block.id}
                  className="border-l-4 border-[#1b7a43] bg-[#f4f8f4] px-5 py-4 text-[18px] italic leading-8 text-[#33453a]"
                >
                  <Lines text={block.text} />
                </blockquote>
              );
            case "image":
              return (
                <figure key={block.id} className="py-1">
                  {/* eslint-disable-next-line @next/next/no-img-element -- pratinjau memakai URL bebas */}
                  <img src={block.url} alt={block.caption || ""} className="w-full rounded-lg object-cover" />
                  {block.caption && (
                    <figcaption className="mt-2 text-[13px] leading-5 text-[#7a867e]">{block.caption}</figcaption>
                  )}
                </figure>
              );
            case "gallery":
              return (
                <PostGalleryCarousel
                  key={block.id}
                  images={block.images.filter((img) => img.url.trim())}
                />
              );
          }
        })}
      </div>

      {visibleTags.length > 0 && (
        <div className="mt-10 border-t border-[#e8ece8] pt-6">
          <p className="text-base font-bold text-[#14201a]">Tags:</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {visibleTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-[#eff2f6] px-4 py-1.5 text-sm font-medium text-[#3b4754]"
              >
                {tag}
              </span>
            ))}
          </div>
        </div>
      )}

      <ShareArticleButtons title={post.title || "Living Lab Sungai Yogyakarta"} sharePath={sharePath} />
    </article>
  );
}
