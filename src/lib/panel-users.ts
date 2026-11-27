import "server-only";

import { randomInt } from "node:crypto";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminRole } from "./auth";

export interface PanelUser {
  id: string;
  email: string;
  name: string;
  role: AdminRole;
  createdAt: string | null;
  lastSignInAt: string | null;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
export const isEmail = (value: string) => EMAIL.test(value) && value.length <= 160;
export const isRole = (value: unknown): value is AdminRole => value === "owner" || value === "admin";

/** Kata sandi sementara yang mudah diketik ulang: 4 kelompok, tanpa huruf mirip (0/O, 1/l). */
export function temporaryPassword() {
  const chars = "abcdefghjkmnpqrstuvwxyzABCDEFGHJKMNPQRSTUVWXYZ23456789";
  return Array.from({ length: 4 }, () => Array.from({ length: 4 }, () => chars[randomInt(chars.length)]).join("")).join("-");
}

/** Semua akun yang punya akses panel (terdaftar di admin_users). Memakai client secret key. */
export async function listPanelUsers(admin: SupabaseClient): Promise<PanelUser[]> {
  const [{ data: access, error: accessError }, { data: profiles }, authUsers] = await Promise.all([
    admin.from("admin_users").select("*"),
    admin.from("admin_profiles").select("user_id, full_name"),
    admin.auth.admin.listUsers({ perPage: 1000 }),
  ]);
  if (accessError) throw new Error(`Gagal memuat pengguna: ${accessError.message}`);
  if (authUsers.error) throw new Error(`Gagal memuat akun: ${authUsers.error.message}`);

  const names = new Map(((profiles ?? []) as { user_id: string; full_name: string | null }[]).map((row) => [row.user_id, row.full_name ?? ""]));
  const accounts = new Map(authUsers.data.users.map((user) => [user.id, user]));

  return ((access ?? []) as { user_id: string; role?: string; created_at: string }[])
    .map((row) => {
      const account = accounts.get(row.user_id);
      const email = account?.email ?? "";
      return {
        id: row.user_id,
        email,
        name: names.get(row.user_id) || email.split("@")[0] || "(tanpa nama)",
        role: row.role === "owner" ? "owner" : "admin",
        createdAt: account?.created_at ?? row.created_at,
        lastSignInAt: account?.last_sign_in_at ?? null,
      } satisfies PanelUser;
    })
    .sort((a, b) => (a.role === b.role ? a.name.localeCompare(b.name) : a.role === "owner" ? -1 : 1));
}

export async function countOwners(admin: SupabaseClient) {
  const { count, error } = await admin.from("admin_users").select("user_id", { count: "exact", head: true }).eq("role", "owner");
  if (error) throw new Error(error.message);
  return count ?? 0;
}
