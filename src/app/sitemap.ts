import type { MetadataRoute } from "next";
import { postPublicPath } from "@/lib/posts";
import { listPosts } from "@/lib/posts-store";
import { getSiteUrl } from "@/lib/seo";
import { createSupabasePublicClient } from "@/lib/supabase/public";

const STATIC_ROUTES = [
  "/",
  "/tentang/profil",
  "/tentang/tim",
  "/tentang/visi-misi",
  "/sungai",
  "/kisah-sungai",
  "/pengetahuan/jurnal",
  "/pengetahuan/data",
  "/pengetahuan/modul",
  "/berita",
  "/galeri",
  "/kolaborasi",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = STATIC_ROUTES.map((route) => ({
    url: `${siteUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" || route === "/berita" ? "daily" : "weekly",
    priority: route === "/" ? 1 : 0.8,
  }));

  try {
    const posts = await listPosts(createSupabasePublicClient());
    const postEntries: MetadataRoute.Sitemap = posts
      .filter((post) => post.status === "published")
      .map((post) => ({
        url: `${siteUrl}${postPublicPath(post)}`,
        lastModified: new Date(post.updatedAt || post.publishedAt || now),
        changeFrequency: "monthly",
        priority: 0.7,
      }));
    return [...staticEntries, ...postEntries];
  } catch (error) {
    console.warn("[sitemap] Gagal memuat daftar tulisan:", error instanceof Error ? error.message : error);
    return staticEntries;
  }
}
