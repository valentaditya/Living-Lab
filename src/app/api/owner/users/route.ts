import { NextResponse } from "next/server";
import { getOwnerSession } from "@/lib/auth";
import { writeActivityLog } from "@/lib/activity-log";
import { isEmail, isRole, listPanelUsers, temporaryPassword } from "@/lib/panel-users";
import { createSupabaseAdminClient, hasSecretKey } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const fail = (error: unknown, status = 500) =>
  NextResponse.json({ message: error instanceof Error ? error.message : String(error) }, { status });

const NEEDS_KEY = {
  message:
    "Kelola pengguna butuh SUPABASE_SECRET_KEY di .env.local (Supabase → Project Settings → API Keys → Secret keys), lalu restart server.",
  needsKey: true,
};

/** GET /api/owner/users: daftar pengguna panel. */
export async function GET() {
  const owner = await getOwnerSession();
  if (!owner) return NextResponse.json({ message: "Khusus owner." }, { status: 403 });
  if (!hasSecretKey()) return NextResponse.json(NEEDS_KEY, { status: 503 });
  try {
    return NextResponse.json({ items: await listPanelUsers(createSupabaseAdminClient()), selfId: owner.userId });
  } catch (error) {
    return fail(error);
  }
}

/**
 * POST /api/owner/users  body: { email, name, role }
 * Membuat akun baru dengan kata sandi sementara (ditampilkan sekali ke owner),
 * atau memberi akses panel ke akun yang emailnya sudah terdaftar.
 */
export async function POST(request: Request) {
  const owner = await getOwnerSession();
  if (!owner) return NextResponse.json({ message: "Khusus owner." }, { status: 403 });
  if (!hasSecretKey()) return NextResponse.json(NEEDS_KEY, { status: 503 });

  let body: { email?: unknown; name?: unknown; role?: unknown };
  try {
    body = await request.json();
  } catch {
    return fail("Format data tidak valid.", 400);
  }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const name = typeof body.name === "string" ? body.name.trim().slice(0, 120) : "";
  if (!isEmail(email)) return fail("Alamat email tidak valid.", 400);
  if (!isRole(body.role)) return fail("Pilih peran: Owner atau Admin.", 400);
  const role = body.role;

  const admin = createSupabaseAdminClient();
  try {
    const { data: existing } = await admin.auth.admin.listUsers({ perPage: 1000 });
    let user = existing?.users.find((account) => account.email?.toLowerCase() === email) ?? null;
    let password: string | null = null;

    if (user) {
      const { data: access } = await admin.from("admin_users").select("user_id").eq("user_id", user.id).maybeSingle();
      if (access) return fail(`${email} sudah punya akses panel.`, 409);
    } else {
      password = temporaryPassword();
      const created = await admin.auth.admin.createUser({ email, password, email_confirm: true });
      if (created.error) throw new Error(`Gagal membuat akun: ${created.error.message}`);
      user = created.data.user;
    }

    const { error: accessError } = await admin.from("admin_users").insert({ user_id: user.id, role });
    if (accessError) throw new Error(`Gagal memberi akses: ${accessError.message}`);
    if (name) await admin.from("admin_profiles").upsert({ user_id: user.id, full_name: name }, { onConflict: "user_id" });

    await writeActivityLog(owner.supabase, "Menambah pengguna", `${email} sebagai ${role === "owner" ? "Owner" : "Admin"}.`, owner.email);
    return NextResponse.json({ id: user.id, email, password }, { status: 201 });
  } catch (error) {
    return fail(error);
  }
}
