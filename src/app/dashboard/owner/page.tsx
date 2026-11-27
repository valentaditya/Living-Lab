import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Eye, LogIn, PencilLine, TrendingDown, TrendingUp, UsersRound } from "lucide-react";
import { getOwnerSession } from "@/lib/auth";
import { getOwnerStats, RANGES, type RangeDays } from "@/lib/owner-stats";

export const metadata: Metadata = { title: "Statistik | Panel Admin Living Lab" };
export const dynamic = "force-dynamic";

const number = new Intl.NumberFormat("id-ID");
const dayLabel = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", timeZone: "Asia/Jakarta" });
const dateTime = new Intl.DateTimeFormat("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" });
const card = "rounded-2xl border border-[#e5ebe4] bg-white p-5 sm:p-6";

function Stat({ icon: Icon, label, value, note }: { icon: typeof Eye; label: string; value: string; note?: React.ReactNode }) {
  return (
    <div className={card}>
      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#EEF4EE] text-[#315C40]">
        <Icon size={18} aria-hidden="true" />
      </span>
      <p className="mt-4 text-sm text-[#68766D]">{label}</p>
      <p className="mt-1 text-3xl font-semibold tabular-nums text-[#1d3024]">{value}</p>
      {note && <p className="mt-1 text-xs text-[#87938a]">{note}</p>}
    </div>
  );
}

export default async function OwnerStatsPage({ searchParams }: { searchParams: Promise<{ range?: string }> }) {
  const owner = await getOwnerSession();
  if (!owner) notFound();

  const requested = Number((await searchParams).range);
  const range: RangeDays = (RANGES as readonly number[]).includes(requested) ? (requested as RangeDays) : 30;
  const stats = await getOwnerStats(owner.supabase, range);
  const maxDay = Math.max(1, ...stats.days.map((day) => day.views));
  const maxPage = Math.max(1, ...stats.pages.map((page) => page.views));
  const change = stats.previousViews > 0 ? Math.round(((stats.totalViews - stats.previousViews) / stats.previousViews) * 100) : null;
  const activeUsers = stats.users.filter((user) => user.updates > 0 || user.logins > 0).length;
  const labelEvery = range <= 7 ? 1 : range <= 30 ? 5 : 15;

  return (
    <>
      <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-[#63816a]">Khusus owner</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight text-[#1d3024] sm:text-3xl">Statistik</h1>
          <p className="mt-2 text-sm leading-6 text-[#718076]">Berapa kali website dilihat, dan siapa yang mengubah konten.</p>
        </div>
        <nav aria-label="Rentang waktu" className="flex gap-1 rounded-xl bg-[#EEF2EE] p-1">
          {RANGES.map((option) => (
            <Link
              key={option}
              href={`/dashboard/owner?range=${option}`}
              aria-current={option === range ? "page" : undefined}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                option === range ? "bg-white text-[#315C40] shadow-sm ring-1 ring-[#dce4dc]" : "text-[#68766D] hover:text-[#315C40]"
              }`}
            >
              {option} hari
            </Link>
          ))}
        </nav>
      </div>

      {!stats.viewsAvailable && (
        <p role="alert" className="mb-5 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Hitungan kunjungan belum aktif. Jalankan migrasi <code>supabase/migrations/20261130000000_owner_role_page_views.sql</code> di SQL Editor Supabase.
        </p>
      )}

      <div className="mb-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Stat
          icon={Eye}
          label="Halaman dilihat"
          value={number.format(stats.totalViews)}
          note={
            change === null ? (
              `${range} hari terakhir`
            ) : (
              <span className={`inline-flex items-center gap-1 ${change >= 0 ? "text-[#1b7a43]" : "text-red-700"}`}>
                {change >= 0 ? <TrendingUp size={12} aria-hidden="true" /> : <TrendingDown size={12} aria-hidden="true" />}
                {change >= 0 ? "+" : ""}
                {change}% dibanding {range} hari sebelumnya
              </span>
            )
          }
        />
        <Stat icon={PencilLine} label="Perubahan konten" value={number.format(stats.totalUpdates)} note={`${range} hari terakhir`} />
        <Stat icon={LogIn} label="Login ke panel" value={number.format(stats.totalLogins)} note={`${range} hari terakhir`} />
        <Stat icon={UsersRound} label="Pengguna aktif" value={number.format(activeUsers)} note="login atau mengubah konten" />
      </div>

      <section className={`${card} mb-6`} aria-labelledby="views-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="views-title" className="text-base font-semibold text-[#24392a]">Kunjungan per hari</h2>
          <p className="text-xs text-[#87938a]">Tertinggi: {number.format(maxDay === 1 && stats.totalViews === 0 ? 0 : maxDay)} / hari</p>
        </div>
        {stats.totalViews === 0 ? (
          <p className="mt-6 rounded-xl bg-[#F7F9F7] px-4 py-8 text-center text-sm text-[#87938a]">
            Belum ada kunjungan tercatat pada rentang ini. Hitungan dimulai sejak fitur ini aktif.
          </p>
        ) : (
          <div className="mt-6">
            <div className="flex h-44 items-end gap-[2px]" role="img" aria-label={`Grafik kunjungan ${range} hari terakhir`}>
              {stats.days.map((day) => (
                <div key={day.day} className="group relative flex h-full flex-1 items-end">
                  <div
                    className="w-full rounded-t-[3px] bg-[#1b7a43]/80 transition group-hover:bg-[#1b7a43]"
                    style={{ height: `${Math.max(day.views ? 3 : 0, (day.views / maxDay) * 100)}%` }}
                  />
                  <span className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-1 hidden -translate-x-1/2 whitespace-nowrap rounded-md bg-[#1d3024] px-2 py-1 text-[11px] text-white group-hover:block">
                    {dayLabel.format(new Date(`${day.day}T12:00:00+07:00`))}: {number.format(day.views)}
                  </span>
                </div>
              ))}
            </div>
            <div className="mt-2 flex gap-[2px] text-[10px] text-[#96A198]">
              {stats.days.map((day, index) => (
                <span key={day.day} className="flex-1 text-center">
                  {(stats.days.length - 1 - index) % labelEvery === 0 ? dayLabel.format(new Date(`${day.day}T12:00:00+07:00`)) : ""}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="mb-6 grid items-start gap-6 xl:grid-cols-2">
        <section className={card} aria-labelledby="pages-title">
          <h2 id="pages-title" className="text-base font-semibold text-[#24392a]">Halaman paling sering dilihat</h2>
          {stats.pages.length === 0 ? (
            <p className="mt-4 text-sm text-[#87938a]">Belum ada data.</p>
          ) : (
            <ol className="mt-4 space-y-3">
              {stats.pages.map((page) => (
                <li key={page.path}>
                  <div className="flex items-baseline justify-between gap-3 text-sm">
                    <a href={page.path} target="_blank" rel="noreferrer" className="min-w-0 truncate text-[#293b2e] hover:text-[#1b7a43] hover:underline" title={page.path}>
                      {page.label}
                    </a>
                    <span className="shrink-0 tabular-nums text-[#43564a]">{number.format(page.views)}</span>
                  </div>
                  <div className="mt-1 h-1.5 rounded-full bg-[#EEF2EE]">
                    <div className="h-full rounded-full bg-[#1b7a43]/70" style={{ width: `${(page.views / maxPage) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ol>
          )}
        </section>

        <section className={card} aria-labelledby="actions-title">
          <h2 id="actions-title" className="text-base font-semibold text-[#24392a]">Jenis perubahan</h2>
          {stats.actions.length === 0 ? (
            <p className="mt-4 text-sm text-[#87938a]">Belum ada perubahan konten pada rentang ini.</p>
          ) : (
            <ul className="mt-4 divide-y divide-[#EEF2EE]">
              {stats.actions.map((item) => (
                <li key={item.action} className="flex items-center justify-between py-2 text-sm">
                  <span className="text-[#43564a]">{item.action}</span>
                  <span className="tabular-nums font-medium text-[#1d3024]">{number.format(item.count)}×</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className={`${card} mb-6 overflow-x-auto`} aria-labelledby="users-title">
        <h2 id="users-title" className="text-base font-semibold text-[#24392a]">Aktivitas per pengguna</h2>
        {stats.users.length === 0 ? (
          <p className="mt-4 text-sm text-[#87938a]">Belum ada aktivitas.</p>
        ) : (
          <table className="mt-4 w-full min-w-[640px] text-left text-sm">
            <thead>
              <tr className="border-b border-[#e5ebe4] text-xs text-[#87938a]">
                <th scope="col" className="py-2 pr-3 font-medium">Pengguna</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Perubahan</th>
                <th scope="col" className="py-2 pr-3 text-right font-medium">Login</th>
                <th scope="col" className="py-2 pr-3 font-medium">Paling sering</th>
                <th scope="col" className="py-2 font-medium">Terakhir aktif</th>
              </tr>
            </thead>
            <tbody>
              {stats.users.map((user) => (
                <tr key={user.key} className="border-b border-[#EEF2EE] last:border-0">
                  <td className="py-3 pr-3">
                    <p className="font-medium text-[#293b2e]">{user.name}</p>
                    <p className="text-xs text-[#87938a]">{user.email}</p>
                  </td>
                  <td className="py-3 pr-3 text-right tabular-nums font-semibold text-[#1d3024]">{number.format(user.updates)}</td>
                  <td className="py-3 pr-3 text-right tabular-nums text-[#43564a]">{number.format(user.logins)}</td>
                  <td className="py-3 pr-3 text-xs text-[#68766D]">
                    {user.topActions.map((item) => `${item.action} (${item.count})`).join(", ") || "-"}
                  </td>
                  <td className="py-3 text-xs text-[#68766D]">{user.lastActivity ? dateTime.format(new Date(user.lastActivity)) : "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>

      <section className={card} aria-labelledby="recent-title">
        <div className="flex items-baseline justify-between gap-3">
          <h2 id="recent-title" className="text-base font-semibold text-[#24392a]">Perubahan terbaru</h2>
          <Link href="/dashboard/logs" className="text-xs font-medium text-[#1b7a43] hover:underline">Lihat semua log</Link>
        </div>
        {stats.recent.length === 0 ? (
          <p className="mt-4 text-sm text-[#87938a]">Belum ada perubahan.</p>
        ) : (
          <ul className="mt-4 divide-y divide-[#EEF2EE]">
            {stats.recent.map((item) => (
              <li key={item.id} className="flex flex-col gap-0.5 py-3 sm:flex-row sm:items-baseline sm:justify-between sm:gap-4">
                <p className="min-w-0 text-sm text-[#43564a]">
                  <span className="font-medium text-[#1d3024]">{item.name}</span> · {item.action}
                  <span className="block truncate text-xs text-[#87938a]">{item.detail}</span>
                </p>
                <span className="shrink-0 text-xs text-[#96A198]">{dateTime.format(new Date(item.createdAt))}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
