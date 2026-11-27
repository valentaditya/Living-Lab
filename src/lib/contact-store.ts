import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import type { ContactMessage, MessageStatus } from "./contact-messages";

interface MessageRow {
  id: string;
  name: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
  status: MessageStatus;
  admin_note: string;
  created_at: string;
  updated_at: string;
}

const toMessage = (row: MessageRow): ContactMessage => ({
  id: row.id,
  name: row.name,
  email: row.email,
  organization: row.organization,
  topic: row.topic,
  message: row.message,
  status: row.status,
  adminNote: row.admin_note,
  createdAt: row.created_at,
  updatedAt: row.updated_at,
});

export function missingTableHint(message: string) {
  return /contact_messages|schema cache/.test(message)
    ? " Jalankan migrasi supabase/migrations/20261128000000_contact_messages.sql di SQL Editor Supabase."
    : "";
}

export async function listMessages(supabase: SupabaseClient): Promise<ContactMessage[]> {
  const { data, error } = await supabase
    .from("contact_messages")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(1000)
    .overrideTypes<MessageRow[], { merge: false }>();
  if (error) throw new Error(`Gagal memuat pesan: ${error.message}.${missingTableHint(error.message)}`);
  return data.map(toMessage);
}

export async function countNewMessages(supabase: SupabaseClient) {
  const { count, error } = await supabase
    .from("contact_messages")
    .select("id", { count: "exact", head: true })
    .eq("status", "new");
  return error ? 0 : count ?? 0;
}

export async function updateMessage(
  supabase: SupabaseClient,
  id: string,
  patch: { status?: MessageStatus; adminNote?: string },
): Promise<ContactMessage | null> {
  const { data, error } = await supabase
    .from("contact_messages")
    .update({
      ...(patch.status ? { status: patch.status } : {}),
      ...(patch.adminNote !== undefined ? { admin_note: patch.adminNote } : {}),
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .overrideTypes<MessageRow[], { merge: false }>();
  if (error) throw new Error(`Gagal memperbarui pesan: ${error.message}`);
  return data[0] ? toMessage(data[0]) : null;
}

export async function deleteMessage(supabase: SupabaseClient, id: string) {
  const { error } = await supabase.from("contact_messages").delete().eq("id", id);
  if (error) throw new Error(`Gagal menghapus pesan: ${error.message}`);
}
