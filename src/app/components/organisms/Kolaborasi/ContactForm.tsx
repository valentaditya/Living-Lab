"use client";

import { useState, type FormEvent } from "react";
import { CONTACT_TOPICS } from "@/lib/contact-messages";

const fieldClass =
  "bg-transparent border border-gray-700 text-white px-4 py-3 rounded-sm focus:outline-none focus:border-teal-500 transition-colors text-sm";
const labelClass = "text-[10px] text-gray-400 uppercase tracking-wider";

/** Form kontak publik: pesan masuk ke menu Kotak Masuk di dashboard admin. */
export function ContactForm() {
  const [state, setState] = useState<{ status: "idle" | "sending" | "sent" | "error"; message: string }>({
    status: "idle",
    message: "",
  });

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    setState({ status: "sending", message: "" });
    try {
      const response = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      const result = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(result.message ?? "Pesan belum bisa dikirim.");
      form.reset();
      setState({ status: "sent", message: "Terima kasih! Pesan Anda sudah kami terima dan akan segera kami balas lewat email." });
    } catch (failure) {
      setState({ status: "error", message: failure instanceof Error ? failure.message : "Pesan belum bisa dikirim." });
    }
  }

  return (
    <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-6">
      <div className="flex flex-col gap-2">
        <label htmlFor="nama" className={labelClass}>Nama Lengkap / Kontak *</label>
        <input id="nama" name="name" required maxLength={120} autoComplete="name" className={fieldClass} placeholder="Dr. Bambang Sudarmo / Instansi" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="email" className={labelClass}>Alamat Email *</label>
        <input id="email" name="email" type="email" required maxLength={160} autoComplete="email" className={fieldClass} placeholder="nama@institusi.ac.id" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="institusi" className={labelClass}>Institusi / Komunitas</label>
        <input id="institusi" name="organization" maxLength={160} autoComplete="organization" className={fieldClass} placeholder="Nama Organisasi / Komunitas" />
      </div>

      <div className="flex flex-col gap-2">
        <label htmlFor="jalur" className={labelClass}>Jalur Kolaborasi *</label>
        <select id="jalur" name="topic" required defaultValue="" className={`${fieldClass} text-gray-300 appearance-none`}>
          <option value="" disabled className="text-gray-900">Pilih Jalur Kolaborasi</option>
          {CONTACT_TOPICS.map((topic, index) => (
            <option key={topic} value={topic} className="text-gray-900">
              {String(index + 1).padStart(2, "0")}. {topic}
            </option>
          ))}
        </select>
      </div>

      <div className="flex flex-col gap-2 md:col-span-2">
        <label htmlFor="pesan" className={labelClass}>Pesan atau Deskripsi Rencana Kerja Sama *</label>
        <textarea
          id="pesan"
          name="message"
          required
          minLength={10}
          maxLength={5000}
          rows={4}
          className={`${fieldClass} resize-none`}
          placeholder="Jelaskan secara singkat fokus program, kapasitas waktu, atau inisiatif yang ingin Anda rencanakan bersama Living Lab."
        />
      </div>

      {/* Kolom jebakan bot: disembunyikan dari pengunjung. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
        <label htmlFor="website">Website</label>
        <input id="website" name="website" tabIndex={-1} autoComplete="off" />
      </div>

      {state.message && (
        <p
          role={state.status === "error" ? "alert" : "status"}
          className={`md:col-span-2 rounded-sm border px-4 py-3 text-sm ${
            state.status === "error" ? "border-red-400/40 bg-red-500/10 text-red-200" : "border-teal-400/40 bg-teal-500/10 text-teal-100"
          }`}
        >
          {state.message}
        </p>
      )}

      <div className="md:col-span-2 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mt-2">
        <p className="text-[10px] text-gray-500 italic max-w-sm">
          Semua data dikirimkan kode etik riset Universitas Atma Jaya Yogyakarta.
        </p>
        <button
          type="submit"
          disabled={state.status === "sending"}
          className="bg-brand text-white px-8 py-3 rounded-sm font-semibold text-sm hover:bg-brand-dark transition-colors w-full md:w-auto disabled:opacity-60"
        >
          {state.status === "sending" ? "MENGIRIM..." : "KIRIM PESAN"}
        </button>
      </div>
    </form>
  );
}
