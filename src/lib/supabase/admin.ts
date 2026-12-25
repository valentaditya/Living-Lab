import "server-only";

import { createClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "./config";

/**
 * Client dengan secret key Supabase: melewati RLS dan bisa memakai Auth Admin API
 * (membuat, mengubah, menghapus akun). HANYA untuk server, dan hanya dipanggil
 * setelah pemanggil terbukti owner.
 *
 * Kunci diambil dari SUPABASE_SECRET_KEY (Supabase → Project Settings → API Keys →
 * Secret keys). Jangan pernah diberi awalan NEXT_PUBLIC_.
 */
export function hasSecretKey() {
  return Boolean(process.env.SUPABASE_SECRET_KEY);
}

export function createSupabaseAdminClient() {
  const secret = process.env.SUPABASE_SECRET_KEY;
  if (!secret) {
    throw new Error(
      "SUPABASE_SECRET_KEY belum diisi di .env.local. Ambil dari Supabase → Project Settings → API Keys → Secret keys, lalu restart server.",
    );
  }
  const { url } = getSupabaseConfig();
  return createClient(url, secret, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
}
