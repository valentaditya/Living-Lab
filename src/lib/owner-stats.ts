import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";

/** Statistik untuk owner: kunjungan halaman publik dan aktivitas pengguna panel. */

export const RANGES = [7, 30, 90] as const;
export type RangeDays = (typeof RANGES)[number];

const PAGE_LABELS: Record<string, string> = {
  "/": "Beranda",
  "/sungai": "Sungai",
  "/berita": "Berita & Agenda",
  "/kolaborasi": "Kolaborasi",
  "/kisah-sungai": "Kisah Sungai",
  "/pengetahuan/jurnal": "Jurnal & Publikasi",
  "/pengetahuan/data": "Data Kualitas Air",
  "/pengetahuan/modul": "Modul Edukasi",
  "/tentang/profil": "Profil",
  "/tentang/tim": "Tim Kami",
  "/tentang/visi-misi": "Visi & Misi",
  "/tentang/roadmap": "Roadmap",
  "/tentang/faq": "FAQ",
};

/** Aksi yang bukan perubahan konten. */
const NON_UPDATE_ACTIONS = new Set(["Login", "Logout"]);

export interface DayCount {
  day: string;
  views: number;
}
export interface PageCount {
  path: string;
  label: string;
  views: number;
}
export interface UserActivity {
  key: string;
  name: string;
  email: string;
  updates: number;
  logins: number;
  lastActivity: string | null;
  topActions: { action: string; count: number }[];
}
export interface RecentUpdate {
  id: string;
  action: string;
  detail: string;
  name: string;
  createdAt: string;
}

export interface OwnerStats {
  range: RangeDays;
  viewsAvailable: boolean;
  totalViews: number;
  previousViews: number;
  days: DayCount[];
  pages: PageCount[];
  totalUpdates: number;
  totalLogins: number;
  users: UserActivity[];
  actions: { action: string; count: number }[];
  recent: RecentUpdate[];
}

const jakartaDay = (date: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(date);

export async function getOwnerStats(supabase: SupabaseClient, range: RangeDays): Promise<OwnerStats> {
  const now = new Date();
  const dayList = Array.from({ length: range }, (_, index) =>
    jakartaDay(new Date(now.getTime() - (range - 1 - index) * 86_400_000)),
  );
  const previousStart = jakartaDay(new Date(now.getTime() - (range * 2 - 1) * 86_400_000));
  const since = new Date(now.getTime() - range * 86_400_000).toISOString();

  const [views, logs, profiles, posts] = await Promise.all([
    supabase.from("page_views").select("day, path, views").gte("day", previousStart).limit(20000),
    supabase
      .from("activity_logs")
      .select("id, action, detail, actor_id, actor_email, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(5000),
    supabase.from("admin_profiles").select("user_id, full_name"),
    supabase.from("content_entries").select("id, title:data->>title").eq("collection", "posts"),
  ]);
  if (logs.error) throw new Error(`Gagal memuat log aktivitas: ${logs.error.message}`);

  // ---- Kunjungan
  const viewRows = (views.data ?? []) as { day: string; path: string; views: number }[];
  const inRange = viewRows.filter((row) => row.day >= dayList[0]);
  const perDay = new Map<string, number>();
  const perPage = new Map<string, number>();
  for (const row of inRange) {
    perDay.set(row.day, (perDay.get(row.day) ?? 0) + row.views);
    perPage.set(row.path, (perPage.get(row.path) ?? 0) + row.views);
  }
  const postTitles = new Map(((posts.data ?? []) as { id: string; title: string | null }[]).map((post) => [post.id, post.title ?? ""]));
  const pageLabel = (path: string) => {
    const read = path.match(/^\/(berita|pengetahuan\/jurnal)\/baca\/(.+)$/);
    if (read) return `Baca: ${postTitles.get(read[2]) || "(tulisan dihapus)"}`;
    const story = path.match(/^\/kisah-sungai\/(.+)$/);
    if (story) return `Kisah: ${story[1].replace(/-/g, " ")}`;
    return PAGE_LABELS[path] ?? path;
  };

  // ---- Aktivitas pengguna
  const names = new Map(
    ((profiles.data ?? []) as { user_id: string; full_name: string | null }[]).map((row) => [row.user_id, row.full_name ?? ""]),
  );
  type LogRow = { id: string; action: string; detail: string; actor_id: string | null; actor_email: string | null; created_at: string };
  const logRows = (logs.data ?? []) as LogRow[];
  const nameFor = (row: LogRow) =>
    (row.actor_id && names.get(row.actor_id)) || row.actor_email?.split("@")[0] || "Tidak diketahui";

  const users = new Map<string, UserActivity & { actionCounts: Map<string, number> }>();
  const actionCounts = new Map<string, number>();
  for (const row of logRows) {
    const key = row.actor_id ?? row.actor_email ?? "unknown";
    const user =
      users.get(key) ??
      { key, name: nameFor(row), email: row.actor_email ?? "", updates: 0, logins: 0, lastActivity: null, topActions: [], actionCounts: new Map() };
    if (!user.lastActivity || row.created_at > user.lastActivity) user.lastActivity = row.created_at;
    if (row.action === "Login") user.logins += 1;
    if (!NON_UPDATE_ACTIONS.has(row.action)) {
      user.updates += 1;
      user.actionCounts.set(row.action, (user.actionCounts.get(row.action) ?? 0) + 1);
      actionCounts.set(row.action, (actionCounts.get(row.action) ?? 0) + 1);
    }
    users.set(key, user);
  }

  const sortCounts = (map: Map<string, number>) =>
    [...map].map(([action, count]) => ({ action, count })).sort((a, b) => b.count - a.count);
  const updates = logRows.filter((row) => !NON_UPDATE_ACTIONS.has(row.action));

  return {
    range,
    viewsAvailable: !views.error,
    totalViews: inRange.reduce((sum, row) => sum + row.views, 0),
    previousViews: viewRows.filter((row) => row.day < dayList[0]).reduce((sum, row) => sum + row.views, 0),
    days: dayList.map((day) => ({ day, views: perDay.get(day) ?? 0 })),
    pages: [...perPage]
      .map(([path, count]) => ({ path, label: pageLabel(path), views: count }))
      .sort((a, b) => b.views - a.views)
      .slice(0, 10),
    totalUpdates: updates.length,
    totalLogins: logRows.filter((row) => row.action === "Login").length,
    users: [...users.values()]
      .map(({ actionCounts: counts, ...user }) => ({ ...user, topActions: sortCounts(counts).slice(0, 3) }))
      .sort((a, b) => b.updates - a.updates || b.logins - a.logins),
    actions: sortCounts(actionCounts),
    recent: updates.slice(0, 15).map((row) => ({
      id: row.id,
      action: row.action,
      detail: row.detail,
      name: nameFor(row),
      createdAt: row.created_at,
    })),
  };
}
