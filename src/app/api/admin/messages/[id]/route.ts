import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { MESSAGE_STATUS_LABEL, type MessageStatus } from "@/lib/contact-messages";
import { deleteMessage, updateMessage } from "@/lib/contact-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;
const notFound = () => NextResponse.json({ message: "Pesan tidak ditemukan." }, { status: 404 });
const failed = (error: unknown) =>
  NextResponse.json({ message: error instanceof Error ? error.message : "Terjadi kesalahan." }, { status: 500 });

/** PATCH body: { status?: "new" | "read" | "done", adminNote?: string } */
export async function PATCH(request: Request, { params }: Context) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (!UUID.test(id)) return notFound();

  let body: { status?: unknown; adminNote?: unknown };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ message: "Format data tidak valid." }, { status: 400 });
  }
  const status = typeof body.status === "string" && body.status in MESSAGE_STATUS_LABEL ? (body.status as MessageStatus) : undefined;
  const adminNote = typeof body.adminNote === "string" ? body.adminNote.trim() : undefined;
  if (adminNote !== undefined && adminNote.length > 2000) {
    return NextResponse.json({ message: "Catatan maksimal 2000 karakter." }, { status: 400 });
  }
  if (!status && adminNote === undefined) return NextResponse.json({ message: "Tidak ada perubahan." }, { status: 400 });

  try {
    const message = await updateMessage(admin.supabase, id, { status, adminNote });
    if (!message) return notFound();
    if (status === "done") {
      await writeActivityLog(admin.supabase, "Menyelesaikan pesan", `Dari ${message.name} (${message.topic}).`, admin.email);
    }
    return NextResponse.json({ message });
  } catch (error) {
    return failed(error);
  }
}

export async function DELETE(_request: Request, { params }: Context) {
  const admin = await getAdminSession();
  if (!admin) return NextResponse.json({ message: "Unauthorized." }, { status: 401 });
  const { id } = await params;
  if (!UUID.test(id)) return notFound();
  try {
    await deleteMessage(admin.supabase, id);
    await writeActivityLog(admin.supabase, "Menghapus pesan", `Pesan ${id.slice(0, 8)} dihapus dari Kotak Masuk.`, admin.email);
    return NextResponse.json({ message: "Pesan dihapus." });
  } catch (error) {
    return failed(error);
  }
}
