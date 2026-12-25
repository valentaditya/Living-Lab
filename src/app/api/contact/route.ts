import { NextResponse } from "next/server";
import { sendContactNotification } from "@/lib/contact-mailer";
import { validateContactInput } from "@/lib/contact-messages";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Batas sederhana per alamat IP supaya form tidak dibanjiri: 5 pesan / 10 menit. */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const recent = new Map<string, number[]>();

function rateLimited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < WINDOW_MS);
  if (hits.length >= MAX_PER_WINDOW) {
    recent.set(ip, hits);
    return true;
  }
  recent.set(ip, [...hits, now]);
  if (recent.size > 5000) recent.clear();
  return false;
}

/** POST /api/contact: pesan dari form Kontak publik. */
export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format pesan tidak valid." }, { status: 400 });
  }

  // Kolom jebakan: tidak terlihat oleh manusia, biasanya diisi bot.
  if (typeof body.website === "string" && body.website.trim()) {
    return NextResponse.json({ message: "Pesan terkirim." });
  }

  const result = validateContactInput(body);
  if ("error" in result) return NextResponse.json({ message: result.error }, { status: 400 });

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (rateLimited(ip)) {
    return NextResponse.json(
      { message: "Terlalu banyak pesan dalam waktu singkat. Coba lagi beberapa menit lagi." },
      { status: 429 },
    );
  }

  const { error } = await createSupabasePublicClient().from("contact_messages").insert(result.input);
  if (error) {
    console.error("[contact] Gagal menyimpan pesan:", error.message);
    return NextResponse.json(
      { message: "Pesan belum bisa dikirim. Silakan coba lagi atau hubungi kami lewat email." },
      { status: 500 },
    );
  }

  try {
    await sendContactNotification(result.input);
  } catch (mailError) {
    console.error(
      "[contact] Pesan tersimpan di admin, tetapi gagal mengirim email notifikasi:",
      mailError instanceof Error ? mailError.message : mailError,
    );
  }

  return NextResponse.json({ message: "Pesan terkirim." }, { status: 201 });
}
