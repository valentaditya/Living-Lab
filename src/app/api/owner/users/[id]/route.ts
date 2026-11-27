import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { countOwners, isRole, temporaryPassword } from "@/lib/panel-users";
import { createSupabaseAdminClient, hasSecretKey } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Context = { params: Promise<{ id: string }> };
const UUID = /^[0-9a-f-]{36}$/i;

const fail = (error: unknown, status = 500) =>
  NextResponse.json({ message: error instanceof Error ? error.message : String(error) }, { status });

async function prepare(params: Context["params"]) {
  const owner = await getOwnerSession();
  if (!owner) return { response: NextResponse.json({ message: "Khusus owner." }, { status: 403 }) };
  if (!hasSecretKey()) return { response: fail("SUPABASE_SECRET_KEY belum diisi di .env.local.", 503) };
  const { id } = await params;
  if (!UUID.test(id)) return { response: fail("Pengguna tidak ditemukan.", 404) };
  const admin = createSupabaseAdminClient();
  const { data: access } = await admin.from("admin_users").select("*").eq("user_id", id).maybeSingle();
  if (!access) return { response: fail("Pengguna tidak ditemukan.", 404) };
  const { data: account } = await admin.auth.admin.getUserById(id);
  return { owner, admin, id, role: (access as { role?: string }).role === "owner" ? "owner" : "admin", email: account.user?.email ?? id };
}

/** PATCH body: { role: "owner" | "admin" } atau { resetPassword: true } */
export async function PATCH(request: Request, { params }: Context) {
  const ctx = await prepare(params);
  if ("response" in ctx) return ctx.response;
  const { owner, admin, id, role, email } = ctx;

  let body: { role?: unknown; resetPassword?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Format data tidak valid.", 400);
  }

  try {
    if (body.resetPassword === true) {
      const password = temporaryPassword();
      const { error } = await admin.auth.admin.updateUserById(id, { password });
      if (error) throw new Error(`Gagal mengatur ulang kata sandi: ${error.message}`);
      await writeActivityLog(owner.supabase, "Mengatur ulang kata sandi", `Akun ${email}.`, owner.email);
      return NextResponse.json({ password });
    }

    if (!isRole(body.role)) return fail("Pilih peran: Owner atau Admin.", 400);
    if (id === owner.userId) return fail("Anda tidak bisa mengubah peran akun sendiri.", 400);
    if (role === "owner" && body.role === "admin" && (await countOwners(admin)) <= 1) {
      return fail("Harus ada minimal satu owner.", 400);
    }
    const { error } = await admin.from("admin_users").update({ role: body.role }).eq("user_id", id);
    if (error) throw new Error(`Gagal mengubah peran: ${error.message}`);
    await writeActivityLog(owner.supabase, "Mengubah peran pengguna", `${email} menjadi ${body.role === "owner" ? "Owner" : "Admin"}.`, owner.email);
    return NextResponse.json({ role: body.role });
  } catch (error) {
    return fail(error);
  }
}

/** DELETE: hapus akun beserta aksesnya. Log aktivitasnya tetap tersimpan (dengan email). */
export async function DELETE(_request: Request, { params }: Context) {
  const ctx = await prepare(params);
  if ("response" in ctx) return ctx.response;
  const { owner, admin, id, role, email } = ctx;
  if (id === owner.userId) return fail("Anda tidak bisa menghapus akun sendiri.", 400);
  try {
    if (role === "owner" && (await countOwners(admin)) <= 1) return fail("Harus ada minimal satu owner.", 400);
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) throw new Error(`Gagal menghapus akun: ${error.message}`);
    await writeActivityLog(owner.supabase, "Menghapus pengguna", `Akun ${email} dihapus.`, owner.email);
    return NextResponse.json({ message: "Akun dihapus." });
  } catch (error) {
    return fail(error);
  }
}
