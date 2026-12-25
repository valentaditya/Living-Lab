import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { countNewMessages, listMessages } from "@/lib/contact-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** GET /api/admin/messages[?count=new] */
export async function GET(request: Request) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  if (new URL(request.url).searchParams.get("count") === "new") {
    return NextResponse.json({ count: await countNewMessages(admin.supabase) });
  }
  try {
    return NextResponse.json({ items: await listMessages(admin.supabase) });
  } catch (error) {
    return NextResponse.json({ message: error instanceof Error ? error.message : "Gagal memuat pesan." }, { status: 500 });
  }
}
