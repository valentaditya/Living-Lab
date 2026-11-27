import "server-only";

import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseServerClient } from "./supabase/server";

export type AdminRole = "owner" | "admin";

export interface AdminSession {
  /** Client yang membawa sesi admin; semua tulis data lewat client ini agar RLS berlaku. */
  supabase: SupabaseClient;
  userId: string;
  email: string | null;
  /** owner = admin + statistik & kelola pengguna. */
  role: AdminRole;
}

/**
 * Peran akun di tabel admin_users, atau null bila bukan admin.
 * select("*") supaya tetap jalan sebelum kolom role ditambahkan (semua dianggap admin).
 */
export async function adminRole(supabase: SupabaseClient, userId: string): Promise<AdminRole | null> {
  const { data, error } = await supabase
    .from("admin_users")
    .select("*")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    console.error("[auth] Gagal memeriksa admin_users:", error.message);
    return null;
  }
  if (!data) return null;
  return (data as { role?: string }).role === "owner" ? "owner" : "admin";
}

/** Akun dianggap admin hanya jika terdaftar di tabel admin_users. */
export async function isAdminUser(supabase: SupabaseClient, userId: string) {
  return (await adminRole(supabase, userId)) !== null;
}

/**
 * Mengembalikan sesi admin yang valid, atau null.
 * Identitas diverifikasi lewat getClaims(), hak admin lewat tabel admin_users.
 * Hasilnya di-cache per request, jadi layout dan halaman tidak memeriksa dua kali.
 */
export const getAdminSession = cache(async (): Promise<AdminSession | null> => {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (error || !claims?.sub) return null;
  const role = await adminRole(supabase, claims.sub);
  if (!role) return null;

  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : null,
    role,
  };
});

/** Sesi owner, atau null (admin biasa / belum login). */
export async function getOwnerSession() {
  const admin = await getAdminSession();
  return admin?.role === "owner" ? admin : null;
}

export async function hasValidSession() {
  return (await getAdminSession()) !== null;
}
