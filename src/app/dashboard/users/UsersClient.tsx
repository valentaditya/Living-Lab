"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, KeyRound, ShieldCheck, Trash2, UserPlus, UserRound, X } from "lucide-react";
import { HeadingSkeleton, ListRowsSkeleton, SkeletonRegion } from "../Skeletons";

type Role = "owner" | "admin";
interface PanelUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  createdAt: string | null;
  lastSignInAt: string | null;
}

const ROLE_LABEL: Record<Role, string> = { owner: "Owner", admin: "Admin" };
const ROLE_HELP: Record<Role, string> = {
  owner: "Semua fitur admin + Statistik dan Kelola Pengguna.",
  admin: "Mengelola konten website (berita, media, tim, dll.).",
};
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short" });
const inputClass =
  "mt-1.5 w-full rounded-xl border border-[#dce4dc] bg-white px-3.5 py-2.5 text-sm text-[#26392b] outline-none focus:border-[#63816a] focus:ring-4 focus:ring-[#63816a]/10";
const smallButton =
  "inline-flex items-center gap-1.5 rounded-lg border border-[#dce4dc] bg-white px-2.5 py-1.5 text-xs font-medium text-[#385944] transition hover:bg-[#f5f8f5] disabled:opacity-50";

/** Kata sandi sementara: ditampilkan sekali, untuk diberikan ke pemilik akun. */
function PasswordNotice({ email, password, onClose }: { email: string; password: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  return (
    <div role="status" className="mb-6 rounded-2xl border border-[#cfe3d2] bg-[#F1F8F1] p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-[#1d3024]">Kata sandi sementara untuk {email}</p>
          <p className="mt-1 text-xs leading-5 text-[#526157]">
            Hanya ditampilkan sekali. Berikan ke pemilik akun, lalu minta ia menggantinya di menu Profil Saya setelah login.
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Tutup" className="rounded-lg p-1 text-[#68766D] hover:bg-white">
          <X size={16} aria-hidden="true" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2">
        <code className="rounded-lg bg-white px-3 py-2 font-mono text-base tracking-wider text-[#1d3024] ring-1 ring-[#dce4dc]">{password}</code>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(password).catch(() => undefined);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
          className={smallButton}
        >
          {copied ? <Check size={13} aria-hidden="true" /> : <Copy size={13} aria-hidden="true" />} {copied ? "Tersalin" : "Salin"}
        </button>
      </div>
    </div>
  );
}

export function UsersClient() {
  const [items, setItems] = useState<PanelUser[] | null>(null);
  const [selfId, setSelfId] = useState("");
  const [loadError, setLoadError] = useState<{ message: string; needsKey?: boolean } | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [busyId, setBusyId] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [password, setPassword] = useState<{ email: string; password: string } | null>(null);
  const [form, setForm] = useState({ email: "", name: "", role: "admin" as Role });
  const [adding, setAdding] = useState(false);

  useEffect(() => {
    fetch("/api/owner/users")
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) {
          setLoadError({ message: result.message ?? "Gagal memuat pengguna.", needsKey: result.needsKey });
          setItems([]);
          return;
        }
        setLoadError(null);
        setItems(result.items as PanelUser[]);
        setSelfId(result.selfId as string);
      })
      .catch(() => {
        setLoadError({ message: "Gagal memuat pengguna." });
        setItems([]);
      });
  }, [reloadKey]);

  const reload = () => setReloadKey((key) => key + 1);

  async function call(url: string, init: RequestInit) {
    const response = await fetch(url, { headers: { "Content-Type": "application/json" }, ...init });
    const result = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(result.message ?? "Terjadi kesalahan.");
    return result;
  }

  async function addUser(event: FormEvent) {
    event.preventDefault();
    setAdding(true);
    setError("");
    setNotice("");
    try {
      const result = await call("/api/owner/users", { method: "POST", body: JSON.stringify(form) });
      setPassword(result.password ? { email: result.email, password: result.password } : null);
      setNotice(
        result.password
          ? `Akun ${result.email} dibuat sebagai ${ROLE_LABEL[form.role]}.`
          : `${result.email} sudah punya akun; sekarang diberi akses panel sebagai ${ROLE_LABEL[form.role]} dengan kata sandi lamanya.`,
      );
      setForm({ email: "", name: "", role: "admin" });
      reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Gagal menambah pengguna.");
    } finally {
      setAdding(false);
    }
  }

  async function act(user: PanelUser, kind: "role" | "reset" | "delete") {
    const nextRole: Role = user.role === "owner" ? "admin" : "owner";
    const question =
      kind === "role"
        ? `Ubah peran ${user.email} menjadi ${ROLE_LABEL[nextRole]}?`
        : kind === "reset"
          ? `Buat kata sandi sementara baru untuk ${user.email}? Kata sandi lamanya tidak berlaku lagi.`
          : `Hapus akun ${user.email}? Ia tidak bisa login lagi. Riwayat log aktivitasnya tetap tersimpan.`;
    if (!window.confirm(question)) return;
    setBusyId(user.id);
    setError("");
    setNotice("");
    try {
      if (kind === "delete") {
        await call(`/api/owner/users/${user.id}`, { method: "DELETE" });
        setNotice(`Akun ${user.email} dihapus.`);
      } else if (kind === "reset") {
        const result = await call(`/api/owner/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ resetPassword: true }) });
        setPassword({ email: user.email, password: result.password });
      } else {
        await call(`/api/owner/users/${user.id}`, { method: "PATCH", body: JSON.stringify({ role: nextRole }) });
        setNotice(`${user.email} sekarang ${ROLE_LABEL[nextRole]}.`);
      }
      reload();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Terjadi kesalahan.");
    } finally {
      setBusyId("");
    }
  }

  const heading = (
    <div className="mb-7">
      <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#63816a]">Khusus owner</p>
      <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d3024] sm:text-3xl">Kelola Pengguna</h1>
      <p className="mt-2 text-sm leading-6 text-[#718076]">Tambah akun panel admin, atur perannya, atur ulang kata sandi, atau hapus akun.</p>
    </div>
  );

  if (items === null) {
    return (
      <SkeletonRegion label="Memuat pengguna">
        <HeadingSkeleton />
        <ListRowsSkeleton rows={4} />
      </SkeletonRegion>
    );
  }

  if (loadError) {
    return (
      <>
        {heading}
        <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900">
          <p className="font-medium">{loadError.needsKey ? "Satu langkah lagi untuk mengaktifkan Kelola Pengguna" : "Pengguna belum bisa dimuat"}</p>
          <p className="mt-1">{loadError.message}</p>
          {loadError.needsKey && (
            <ol className="mt-3 list-decimal space-y-1 pl-5 text-xs leading-5">
              <li>Buka Supabase → Project Settings → API Keys → bagian Secret keys, salin kuncinya.</li>
              <li>Tambahkan baris <code className="rounded bg-white px-1">SUPABASE_SECRET_KEY=…</code> di file <code className="rounded bg-white px-1">.env.local</code> (juga di pengaturan hosting saat online).</li>
              <li>Restart server, lalu buka halaman ini lagi.</li>
            </ol>
          )}
          <button type="button" onClick={() => { setItems(null); reload(); }} className="mt-4 rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium hover:bg-amber-100">
            Coba lagi
          </button>
        </div>
      </>
    );
  }

  return (
    <>
      {heading}
      {password && <PasswordNotice email={password.email} password={password.password} onClose={() => setPassword(null)} />}
      {notice && <p role="status" className="mb-5 rounded-xl bg-[#eaf4e9] px-4 py-3 text-sm text-[#315b3d]">{notice}</p>}
      {error && <p role="alert" className="mb-5 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
        <section aria-labelledby="users-list" className="overflow-hidden rounded-2xl border border-[#e5ebe4] bg-white">
          <h2 id="users-list" className="border-b border-[#EEF2EE] px-5 py-4 text-base font-semibold text-[#24392a]">
            Pengguna panel ({items.length})
          </h2>
          <ul className="divide-y divide-[#EEF2EE]">
            {items.map((user) => {
              const self = user.id === selfId;
              return (
                <li key={user.id} className="flex flex-col gap-3 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${user.role === "owner" ? "bg-amber-50 text-amber-700" : "bg-[#EEF4EE] text-[#315C40]"}`}>
                      {user.role === "owner" ? <ShieldCheck size={18} aria-hidden="true" /> : <UserRound size={18} aria-hidden="true" />}
                    </span>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-[#293b2e]">
                        {user.name}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${user.role === "owner" ? "bg-amber-50 text-amber-700 ring-1 ring-amber-200" : "bg-[#EEF2EE] text-[#526157]"}`}>
                          {ROLE_LABEL[user.role]}
                        </span>
                        {self && <span className="text-[11px] text-[#87938a]">(Anda)</span>}
                      </p>
                      <p className="truncate text-xs text-[#68766D]">{user.email}</p>
                      <p className="mt-0.5 text-[11px] text-[#96A198]">
                        Login terakhir: {user.lastSignInAt ? dateTime.format(new Date(user.lastSignInAt)) : "belum pernah"}
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-2 lg:shrink-0">
                    {!self && (
                      <button type="button" disabled={busyId !== ""} onClick={() => void act(user, "role")} className={smallButton}>
                        <ShieldCheck size={13} aria-hidden="true" /> Jadikan {ROLE_LABEL[user.role === "owner" ? "admin" : "owner"]}
                      </button>
                    )}
                    <button type="button" disabled={busyId !== ""} onClick={() => void act(user, "reset")} className={smallButton}>
                      <KeyRound size={13} aria-hidden="true" /> Atur ulang sandi
                    </button>
                    {!self && (
                      <button
                        type="button"
                        disabled={busyId !== ""}
                        onClick={() => void act(user, "delete")}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-red-100 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={13} aria-hidden="true" /> Hapus
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        <form onSubmit={addUser} className="space-y-4 rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6 xl:sticky xl:top-24">
          <h2 className="flex items-center gap-2 text-base font-semibold text-[#24392a]">
            <UserPlus size={18} aria-hidden="true" /> Tambah pengguna
          </h2>
          <label className="block text-xs font-medium text-[#526157]">
            Email
            <input required type="email" maxLength={160} value={form.email} onChange={(event) => setForm({ ...form, email: event.target.value })} placeholder="nama@institusi.ac.id" className={inputClass} />
          </label>
          <label className="block text-xs font-medium text-[#526157]">
            Nama (opsional)
            <input maxLength={120} value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="Siti Rahma" className={inputClass} />
          </label>
          <fieldset>
            <legend className="text-xs font-medium text-[#526157]">Peran</legend>
            <div className="mt-1.5 space-y-2">
              {(["admin", "owner"] as Role[]).map((role) => (
                <label key={role} className={`flex cursor-pointer gap-3 rounded-xl border p-3 transition ${form.role === role ? "border-[#63816a] bg-[#F5F9F5]" : "border-[#dce4dc]"}`}>
                  <input type="radio" name="role" value={role} checked={form.role === role} onChange={() => setForm({ ...form, role })} className="mt-0.5 accent-[#1b7a43]" />
                  <span>
                    <span className="block text-sm font-medium text-[#293b2e]">{ROLE_LABEL[role]}</span>
                    <span className="block text-xs text-[#68766D]">{ROLE_HELP[role]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <p className="text-[11px] leading-4 text-[#87938a]">Kata sandi sementara dibuat otomatis dan ditampilkan sekali setelah akun dibuat.</p>
          <button type="submit" disabled={adding} className="w-full rounded-xl bg-brand px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-dark disabled:opacity-60">
            {adding ? "Menambahkan..." : "Tambah pengguna"}
          </button>
        </form>
      </div>
    </>
  );
}
