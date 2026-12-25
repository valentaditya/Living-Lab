import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { cache } from "react";
import { PostPreview } from "@/app/dashboard/posts/PostPreview";
import { kindLabel, postImage, postPublicPath, type PostKind } from "@/lib/posts";
import { getPublishedPost } from "@/lib/posts-store";
import { DEFAULT_KEYWORDS, SITE_NAME } from "@/lib/seo";
import { createSupabasePublicClient } from "@/lib/supabase/public";

/** Halaman baca publik untuk tulisan Pustaka Jurnal / Berita yang sudah terbit. */
const loadPost = cache(async (id: string, kind: PostKind) => {
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(id)) return null;
  const post = await getPublishedPost(createSupabasePublicClient(), id);
  return post?.kind === kind ? post : null;
});

export async function postMetadata(id: string, kind: PostKind): Promise<Metadata> {
  const post = await loadPost(id, kind);
  if (!post) {
    return {
      title: "Tulisan tidak ditemukan",
      robots: { index: false, follow: false },
    };
  }

  const tags = Array.from(
    new Set(
      [...(post.tags ?? []), kindLabel(post.kind), post.category, post.region, ...DEFAULT_KEYWORDS.slice(0, 4)]
        .map((item) => item.trim())
        .filter(Boolean),
    ),
  );
  const image = postImage(post) || "/pictures/sungai1.jpg";
  const description = post.summary || undefined;

  return {
    title: post.title,
    description,
    keywords: tags,
    authors: [{ name: post.author || "Tim Living Lab" }],
    openGraph: {
      type: "article",
      locale: "id_ID",
      siteName: SITE_NAME,
      title: post.title,
      description,
      publishedTime: post.publishedAt ?? post.createdAt,
      modifiedTime: post.updatedAt,
      authors: [post.author || "Tim Living Lab"],
      tags,
      images: [{ url: image, alt: post.coverCaption || post.title }],
    },
    twitter: {
      card: "summary_large_image",
      title: post.title,
      description,
      images: [image],
    },
  };
}

export async function PostReadPage({ id, kind }: { id: string; kind: PostKind }) {
  const post = await loadPost(id, kind);
  if (!post) notFound();
  const back = kind === "jurnal" ? { href: "/pengetahuan/jurnal", label: "Jurnal & Publikasi" } : { href: "/berita", label: "Berita" };

  return (
    <div className="min-h-screen bg-[#f6f8f6] pb-20 pt-24 md:pt-28">
      <div className="mx-auto max-w-[720px] px-4 sm:px-0">
        <Link href={back.href} className="mb-4 inline-flex items-center gap-1.5 text-sm text-[#526157] hover:text-[#1b7a43]">
          <ArrowLeft size={16} aria-hidden="true" /> {back.label}
        </Link>
      </div>
      <div className="mx-auto max-w-[720px] overflow-hidden sm:rounded-2xl sm:shadow-sm">
        <PostPreview post={post} date={post.publishedAt} sharePath={postPublicPath(post)} />
      </div>
    </div>
  );
}
