/** Pesan dari form Kontak (halaman Kolaborasi), dikelola di menu Kotak Masuk. */

export const CONTACT_TOPICS = [
  "Menjadi Mitra Strategis",
  "Relawan Ekspedisi & Sains Warga",
  "Magang Riset Lapangan",
  "Kolaborasi Riset & Hibah Ilmiah",
  "Integrasi Jejaring Komunitas",
  "Lainnya",
] as const;

export type MessageStatus = "new" | "read" | "done";

export const MESSAGE_STATUS_LABEL: Record<MessageStatus, string> = {
  new: "Baru",
  read: "Dibaca",
  done: "Selesai",
};

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
  status: MessageStatus;
  adminNote: string;
  createdAt: string;
  updatedAt: string;
}

export interface ContactInput {
  name: string;
  email: string;
  organization: string;
  topic: string;
  message: string;
}

const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const text = (value: unknown) => (typeof value === "string" ? value.trim() : "");

export function validateContactInput(raw: unknown): { input: ContactInput } | { error: string } {
  if (!raw || typeof raw !== "object") return { error: "Format pesan tidak valid." };
  const body = raw as Record<string, unknown>;
  const input = {
    name: text(body.name),
    email: text(body.email).toLowerCase(),
    organization: text(body.organization),
    topic: text(body.topic),
    message: text(body.message).replace(/\r\n/g, "\n"),
  };
  if (!input.name) return { error: "Nama wajib diisi." };
  if (input.name.length > 120) return { error: "Nama maksimal 120 karakter." };
  if (!EMAIL.test(input.email) || input.email.length > 160) return { error: "Alamat email tidak valid." };
  if (input.organization.length > 160) return { error: "Nama institusi maksimal 160 karakter." };
  if (!CONTACT_TOPICS.includes(input.topic as (typeof CONTACT_TOPICS)[number])) return { error: "Pilih jalur kolaborasi." };
  if (input.message.length < 10) return { error: "Pesan minimal 10 karakter." };
  if (input.message.length > 5000) return { error: "Pesan maksimal 5000 karakter." };
  return { input };
}
