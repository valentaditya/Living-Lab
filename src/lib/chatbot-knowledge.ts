import "server-only";

import { galleryItems } from "@/data/gallery";
import { getCMSContent } from "./cms-content";
import { postPublicPath } from "./posts";
import { listPosts } from "./posts-store";
import { getBlock, getCollection } from "./site-content";
import { createSupabasePublicClient } from "./supabase/public";

export interface KnowledgeDoc {
  id: string;
  category: string;
  title: string;
  content: string;
  href: string;
  keywords: string[];
  meta?: Record<string, string>;
}

const SYNONYMS: Record<string, string[]> = {
  ig: ["instagram", "sosmed", "sosial", "media"],
  instagram: ["ig", "sosmed", "sosial"],
  wa: ["whatsapp", "kontak", "telepon", "hubungi"],
  kontak: ["email", "telepon", "alamat", "sekretariat", "hubungi", "instagram"],
  hubungi: ["kontak", "email", "telepon", "kolaborasi", "sekretariat"],
  daftar: ["kolaborasi", "mitra", "relawan", "magang", "gabung"],
  gabung: ["kolaborasi", "mitra", "relawan", "magang"],
  mitra: ["kolaborasi", "partner", "jejaring", "kerjasama"],
  berita: ["kabar", "artikel", "terbaru", "post", "info"],
  kabar: ["berita", "artikel", "terbaru"],
  agenda: ["acara", "jadwal", "kegiatan", "event"],
  galeri: ["foto", "gambar", "dokumentasi", "album"],
  foto: ["galeri", "gambar", "dokumentasi"],
  air: ["kualitas", "dataset", "sensor", "data", "sungai"],
  sungai: ["code", "winongo", "gajahwong", "gajah", "wong", "das"],
  jurnal: ["publikasi", "riset", "paper", "ilmiah", "penelitian"],
  modul: ["edukasi", "panduan", "belajar"],
  tim: ["anggota", "peneliti", "orang", "siapa"],
  visi: ["misi", "tujuan", "target"],
  misi: ["visi", "tujuan", "strategi"],
};

function tokenize(text: string): string[] {
  const base = text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 2);

  const expanded = new Set(base);
  for (const word of base) {
    const extras = SYNONYMS[word];
    if (extras) {
      for (const extra of extras) expanded.add(extra);
    }
  }
  return Array.from(expanded);
}

/**
 * Mengumpulkan seluruh isi website terkini langsung dari Supabase dan data statis.
 * Setiap kali admin memperbarui konten di dashboard, pengetahuan chatbot otomatis ikut terbaru.
 */
export async function buildLiveKnowledge(): Promise<KnowledgeDoc[]> {
  const [cms, contact, vision, missions, team, publications, datasets, modules, partners, posts] =
    await Promise.all([
      getCMSContent(),
      getBlock("contact"),
      getBlock("vision"),
      getCollection("missions"),
      getCollection("team"),
      getCollection("publications"),
      getCollection("datasets"),
      getCollection("modules"),
      getCollection("partners"),
      listPosts(createSupabasePublicClient()).catch(() => []),
    ]);

  const docs: KnowledgeDoc[] = [];

  docs.push({
    id: "site-overview",
    category: "Tentang Living Lab",
    title: cms.settings.heroTitle || "Living Lab Sungai Yogyakarta",
    content: `${cms.settings.heroDescription} Fokus utama meliputi 3 DAS di Yogyakarta: Kali Code, Kali Winongo, dan Kali Gajahwong bersama Universitas Atma Jaya Yogyakarta (UAJY) dan komunitas bantaran.`,
    href: "/tentang/profil",
    keywords: ["living lab", "yogyakarta", "uajy", "sungai", "profil", "apa itu"],
  });

  docs.push({
    id: "site-contact",
    category: "Kontak & Instagram",
    title: "Kontak, Sekretariat & Instagram Living Lab",
    content: [
      contact.email ? `Email: ${contact.email}` : "",
      contact.phone ? `Telepon: ${contact.phone}` : "",
      contact.hours ? `Jam layanan: ${contact.hours}` : "",
      contact.instagram ? `Instagram: ${contact.instagram}` : "",
      contact.address ? `Alamat: ${contact.address}` : "",
    ]
      .filter(Boolean)
      .join("\n"),
    href: "/kolaborasi",
    keywords: ["kontak", "email", "telepon", "alamat", "jam", "instagram", "ig", "sekretariat"],
    meta: {
      email: String(contact.email || ""),
      phone: String(contact.phone || ""),
      hours: String(contact.hours || ""),
      instagram: String(contact.instagram || ""),
      address: String(contact.address || ""),
    },
  });

  if (vision.statement) {
    const missionList = missions
      .map((item) => String(item.title || item.description || ""))
      .filter(Boolean)
      .slice(0, 5)
      .join("; ");
    docs.push({
      id: "site-vision",
      category: "Visi & Misi",
      title: String(vision.label || "Visi & Misi Living Lab"),
      content: `${vision.statement} ${vision.description || ""} ${missionList ? `Misi: ${missionList}` : ""}`.trim(),
      href: "/tentang/visi-misi",
      keywords: ["visi", "misi", "tujuan", "target", "2030"],
    });
  }

  for (const faq of cms.faqs) {
    docs.push({
      id: `faq-${faq.id}`,
      category: `FAQ · ${faq.category}`,
      title: faq.question,
      content: faq.answer,
      href: "/tentang/faq",
      keywords: ["faq", "tanya", faq.category.toLowerCase()],
    });
  }

  const publishedPosts = posts.filter((post) => post.status === "published");
  for (const post of publishedPosts.slice(0, 12)) {
    docs.push({
      id: `post-${post.id}`,
      category: post.kind === "jurnal" ? "Jurnal" : "Berita",
      title: post.title,
      content: `Ditulis oleh ${post.author || "Tim Living Lab"} (${post.category || "Umum"}${post.region ? `, ${post.region}` : ""}).`,
      href: postPublicPath(post),
      keywords: [post.kind, post.category, post.region, "terbaru"].filter(Boolean),
    });
  }

  for (const article of cms.articles.slice(0, 12)) {
    docs.push({
      id: `article-${article.id}`,
      category: `Berita · ${article.category}`,
      title: article.title,
      content: `${article.summary} (Penulis: ${article.author}, ${article.date}).`,
      href: article.actionHref?.startsWith("/") ? article.actionHref : "/berita",
      keywords: ["berita", "artikel", article.category, article.tag],
    });
  }

  for (const ag of cms.agenda.slice(0, 10)) {
    docs.push({
      id: `agenda-${ag.id}`,
      category: "Agenda Kegiatan",
      title: ag.title,
      content: `${ag.day} ${ag.month} (${ag.time}) — ${ag.tagLabel} di ${ag.location || "Yogyakarta"}.`,
      href: "/berita",
      keywords: ["agenda", "kegiatan", "acara", "jadwal", ag.tagLabel],
    });
  }

  for (const pub of publications.slice(0, 10)) {
    docs.push({
      id: `pub-${pub.id}`,
      category: "Jurnal & Publikasi",
      title: String(pub.title || "Publikasi Riset"),
      content: String(pub.abstract || pub.description || ""),
      href: "/pengetahuan/jurnal",
      keywords: ["jurnal", "publikasi", "riset", "paper"],
    });
  }

  for (const ds of datasets.slice(0, 10)) {
    docs.push({
      id: `dataset-${ds.id}`,
      category: "Data Kualitas Air",
      title: String(ds.title || "Dataset Kualitas Air"),
      content: String(ds.description || ds.summary || ""),
      href: "/pengetahuan/data",
      keywords: ["data", "kualitas air", "dataset", "sensor", "parameter"],
    });
  }

  for (const mod of modules.slice(0, 8)) {
    docs.push({
      id: `module-${mod.id}`,
      category: "Modul Edukasi",
      title: String(mod.title || "Modul Edukasi"),
      content: String(mod.description || mod.summary || ""),
      href: "/pengetahuan/modul",
      keywords: ["modul", "edukasi", "panduan", "belajar"],
    });
  }

  if (team.length > 0) {
    const names = team
      .slice(0, 8)
      .map((member) => `${member.name || ""}${member.role ? ` (${member.role})` : ""}`)
      .filter(Boolean)
      .join(", ");
    docs.push({
      id: "site-team",
      category: "Tim Kami",
      title: "Tim Peneliti & Koordinator Living Lab",
      content: `Anggota tim: ${names}.`,
      href: "/tentang/tim",
      keywords: ["tim", "anggota", "peneliti", "koordinator"],
    });
  }

  if (partners.length > 0) {
    const partnerNames = partners
      .slice(0, 10)
      .map((partner) => String(partner.name || partner.title || ""))
      .filter(Boolean)
      .join(", ");
    docs.push({
      id: "site-partners",
      category: "Mitra & Kolaborasi",
      title: "Mitra & Jejaring Komunitas",
      content: `Mitra yang terlibat antara lain: ${partnerNames}. Pengunjung dapat mengajukan kemitraan, relawan, atau magang riset melalui formulir di halaman Kolaborasi.`,
      href: "/kolaborasi",
      keywords: ["mitra", "kolaborasi", "relawan", "magang", "komunitas"],
    });
  }

  for (const item of galleryItems) {
    docs.push({
      id: `gallery-${item.id}`,
      category: `Galeri · ${item.category}`,
      title: item.title,
      content: `${item.description} (${item.images.length} foto dokumentasi di ${item.location}, ${item.year}).`,
      href: "/galeri",
      keywords: ["galeri", "foto", "dokumentasi", item.category.toLowerCase(), item.location.toLowerCase()],
    });
  }

  docs.push({
    id: "site-rivers",
    category: "Sungai Yogyakarta",
    title: "Profil Sungai & Kisah Sungai (Code, Winongo, Gajahwong)",
    content: "Informasi kondisi ekologis, peta aliran, dan kisah warga di sepanjang Kali Code, Kali Winongo, dan Kali Gajahwong.",
    href: "/sungai",
    keywords: ["sungai", "kali code", "kali winongo", "kali gajahwong", "kisah sungai"],
  });

  return docs;
}

export function searchKnowledge(docs: KnowledgeDoc[], query: string, limit = 5): KnowledgeDoc[] {
  const queryTokens = tokenize(query);
  if (queryTokens.length === 0) return docs.slice(0, limit);

  const scored = docs
    .map((doc) => {
      const titleLower = doc.title.toLowerCase();
      const catLower = doc.category.toLowerCase();
      const contentLower = doc.content.toLowerCase();
      const kwLower = doc.keywords.join(" ").toLowerCase();

      let score = 0;
      for (const token of queryTokens) {
        if (titleLower.includes(token)) score += 5;
        if (kwLower.includes(token)) score += 4;
        if (catLower.includes(token)) score += 3;
        if (contentLower.includes(token)) score += 1.5;
      }
      return { doc, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score);

  return scored.slice(0, limit).map((entry) => entry.doc);
}
