import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/public";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|telegram|lighthouse|headless/i;
const PATH = /^\/[A-Za-z0-9/_-]{0,199}$/;

/** Batas per IP supaya hitungan tidak mudah digelembungkan: 60 / menit. */
const recent = new Map<string, number[]>();
function limited(ip: string) {
  const now = Date.now();
  const hits = (recent.get(ip) ?? []).filter((time) => now - time < 60_000);
  hits.push(now);
  recent.set(ip, hits);
  if (recent.size > 10_000) recent.clear();
  return hits.length > 60;
}

/** POST /api/track  body: { path: "/berita" } — menambah 1 kunjungan halaman publik. */
export async function POST(request: Request) {
  const userAgent = request.headers.get("user-agent") ?? "";
  if (!userAgent || BOT.test(userAgent)) return new NextResponse(null, { status: 204 });

  let path = "";
  try {
    path = String(((await request.json()) as { path?: unknown }).path ?? "");
  } catch {
    return new NextResponse(null, { status: 204 });
  }
  path = path.split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  if (!PATH.test(path) || path.startsWith("/dashboard") || path.startsWith("/api") || path === "/login") {
    return new NextResponse(null, { status: 204 });
  }

  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (limited(ip)) return new NextResponse(null, { status: 204 });

  const { error } = await createSupabasePublicClient().rpc("track_page_view", { p_path: path });
  if (error) console.error("[track] Gagal mencatat kunjungan:", error.message);
  return new NextResponse(null, { status: 204 });
}
