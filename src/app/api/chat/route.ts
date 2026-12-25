import { NextResponse } from "next/server";
import { buildLiveKnowledge, searchKnowledge, type KnowledgeDoc } from "@/lib/chatbot-knowledge";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ChatTurn {
  role: "user" | "assistant";
  content: string;
}

const WINDOW_MS = 60 * 1000;
const MAX_PER_MINUTE = 20;
const rateMap = new Map<string, number[]>();

function isRateLimited(ip: string): boolean {
  const now = Date.now();
  const hits = (rateMap.get(ip) ?? []).filter((ts) => now - ts < WINDOW_MS);
  if (hits.length >= MAX_PER_MINUTE) {
    rateMap.set(ip, hits);
    return true;
  }
  rateMap.set(ip, [...hits, now]);
  if (rateMap.size > 3000) rateMap.clear();
  return false;
}

function formatIgHandle(raw: string): string {
  const cleaned = raw
    .replace(/^https?:\/\/(www\.)?instagram\.com\//i, "")
    .replace(/\/.*$/, "")
    .replace(/^@/, "")
    .trim();
  return cleaned ? `@${cleaned}` : raw;
}

function formatCsReply(query: string, matches: KnowledgeDoc[], allDocs: KnowledgeDoc[]): string {
  const lower = query.toLowerCase().trim();

  if (/^(halo|hai|hi|hello|assalamualaikum|permisi|selamat\s+(pagi|siang|sore|malam))/.test(lower)) {
    return "Halo! Selamat datang di Living Lab Sungai Yogyakarta 😊\nAda yang bisa saya bantu hari ini? Anda bisa tanya soal berita terbaru, cara gabung kolaborasi/relawan, data kualitas air, galeri foto, atau kontak kami.";
  }

  if (/^(terima\s*kasih|makasih|thanks|oke|ok|siap|mantap)/.test(lower)) {
    return "Sama-sama! Senang bisa membantu 😊 Kalau nanti ada pertanyaan lagi seputar Living Lab, langsung chat di sini saja ya.";
  }

  if (matches.length === 0) {
    return "Mohon maaf, saya belum menemukan info yang pas untuk pertanyaan itu di situs kami. Coba tanyakan tentang **berita terbaru**, **cara kolaborasi**, **data kualitas air**, **galeri**, atau **kontak & Instagram** ya — atau Anda bisa langsung kirim pesan ke tim kami lewat halaman Kolaborasi.";
  }

  const primary = matches[0];

  if (primary.id === "site-contact" && primary.meta) {
    const { email, phone, hours, instagram, address } = primary.meta;
    const lines = ["Tentu! Anda bisa menghubungi tim sekretariat Living Lab lewat jalur berikut:"];
    if (email) lines.push(`• **Email:** ${email}`);
    if (phone) lines.push(`• **Telepon:** ${phone}${hours ? ` (${hours})` : ""}`);
    if (instagram) lines.push(`• **Instagram:** ${formatIgHandle(instagram)}`);
    if (address) lines.push(`• **Alamat:** ${address}`);
    lines.push("\nKalau mau kirim rencana kerja sama atau magang langsung, bisa lewat form di halaman **Kolaborasi** di bawah ini ya!");
    return lines.join("\n");
  }

  if (primary.id === "site-overview") {
    return `Singkatnya, **Living Lab Sungai Yogyakarta** adalah ruang kolaborasi antara peneliti Universitas Atma Jaya Yogyakarta (UAJY) dan warga bantaran untuk menjaga ekosistem sungai secara nyata.\n\nKami fokus di tiga sungai utama Yogyakarta: **Kali Code**, **Kali Winongo**, dan **Kali Gajahwong** — mulai dari pemantauan kualitas air, riset bersama, hingga aksi warga.\n\nAnda bisa kenalan lebih jauh lewat halaman **Tentang Living Lab** di bawah ini!`;
  }

  if (primary.id === "site-partners" || /\b(kolaborasi|gabung|daftar|relawan|magang|mitra)\b/.test(lower)) {
    return "Wah, senang sekali kalau Anda tertarik bergabung! 🤝 Di Living Lab terbuka beberapa jalur, mulai dari **Mitra Strategis**, **Relawan Sains Warga**, **Magang Riset Lapangan**, sampai **Kolaborasi Riset**.\n\nCaranya gampang: tinggal buka halaman **Kolaborasi**, lalu isi formulir *Mulai Inisiatif Bersama Kami*. Tim kami akan meninjau dan membalas pesan Anda.";
  }

  if (primary.id.startsWith("post-") || primary.id.startsWith("article-") || /\b(berita|kabar|artikel|terbaru)\b/.test(lower)) {
    const newsDocs = allDocs
      .filter((doc) => doc.id.startsWith("post-") || doc.id.startsWith("article-"))
      .slice(0, 3);
    const list = newsDocs
      .map((doc) => `• **${doc.title}**`)
      .join("\n");
    return `Berikut beberapa kabar terbaru dari lapangan yang bisa Anda baca:\n\n${list}\n\nKlik tombol tautan di bawah untuk langsung membaca artikel lengkapnya ya!`;
  }

  if (primary.id.startsWith("gallery-") || /\b(galeri|foto|gambar)\b/.test(lower)) {
    const galleryCount = allDocs.filter((doc) => doc.id.startsWith("gallery-")).length;
    return `Kami punya **${galleryCount} album dokumentasi** kegiatan lapangan, pemantauan sensor air, dan aksi komunitas di halaman **Galeri**.\n\nSalah satunya: **${primary.title}** — ${primary.content} Anda bisa geser dan perbesar fotonya langsung di halaman Galeri ya!`;
  }

  if (primary.id.startsWith("faq-")) {
    return `Untuk pertanyaan **${primary.title}**:\n\n${primary.content}\n\nSemoga membantu! Kalau masih ada yang ingin ditanyakan, kabari saya ya.`;
  }

  return `Mengenai **${primary.title}**:\n\n${primary.content}\n\nAnda bisa melihat detail lengkapnya lewat tautan di bawah ini. Ada lagi yang ingin ditanyakan?`;
}

async function askGemini(
  query: string,
  history: ChatTurn[],
  matches: KnowledgeDoc[],
  apiKey: string,
): Promise<string | null> {
  const contextText = matches
    .map((doc, idx) => `[${idx + 1}] (${doc.category}) ${doc.title}\nURL: ${doc.href}\nIsi: ${doc.content}`)
    .join("\n\n");

  const systemInstruction = [
    "Anda adalah Customer Service (CS) Living Lab Sungai Yogyakarta yang ramah, hangat, dan solutif.",
    "Gunakan bahasa Indonesia yang luwes seperti berbicara langsung dengan pengunjung (jangan kaku seperti membaca database, jangan pakai tanda pipa '|' atau potongan teks '...').",
    "Jawab singkat, jelas, dan hanya berdasarkan fakta dari KONTEKS WEBSITE berikut. Jika informasi tidak ada di konteks, sampaikan dengan sopan dan arahkan ke halaman Kolaborasi (/kolaborasi).",
    "",
    "KONTEKS WEBSITE TERKINI:",
    contextText || "(Tidak ada konteks tambahan)",
  ].join("\n");

  const contents = [
    ...history.slice(-6).map((turn) => ({
      role: turn.role === "assistant" ? "model" : "user",
      parts: [{ text: turn.content }],
    })),
    { role: "user", parts: [{ text: query }] },
  ];

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: { temperature: 0.4, maxOutputTokens: 500 },
      }),
    },
  );

  if (!response.ok) {
    console.warn("[chat] Gemini API gagal:", response.status);
    return null;
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };
  return data.candidates?.[0]?.content?.parts?.[0]?.text?.trim() || null;
}

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (isRateLimited(ip)) {
    return NextResponse.json(
      { message: "Wah, pertanyaannya cepat sekali! Tunggu sebentar ya sebelum mengirim lagi." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format permintaan tidak valid." }, { status: 400 });
  }

  const message = typeof body.message === "string" ? body.message.trim() : "";
  if (!message) {
    return NextResponse.json({ message: "Pertanyaan tidak boleh kosong." }, { status: 400 });
  }
  if (message.length > 500) {
    return NextResponse.json({ message: "Pertanyaan maksimal 500 karakter." }, { status: 400 });
  }

  const history: ChatTurn[] = Array.isArray(body.history)
    ? body.history
        .filter(
          (item): item is ChatTurn =>
            Boolean(item) &&
            typeof item === "object" &&
            ((item as ChatTurn).role === "user" || (item as ChatTurn).role === "assistant") &&
            typeof (item as ChatTurn).content === "string",
        )
        .slice(-6)
    : [];

  const docs = await buildLiveKnowledge();
  const matches = searchKnowledge(docs, message, 5);

  const apiKey = (process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || "").trim();
  const aiReply = apiKey ? await askGemini(message, history, matches, apiKey).catch(() => null) : null;
  const reply = aiReply || formatCsReply(message, matches, docs);

  const uniqueLinks = Array.from(
    new Map(matches.slice(0, 3).map((item) => [item.href, { label: item.category, href: item.href }])).values(),
  );

  return NextResponse.json({
    reply,
    links: uniqueLinks,
  });
}
