"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { Navbar } from "./components/organisms/Navbar";
import Footer from "./components/organisms/Footer";
import { LivingLabChatbot } from "./components/organisms/LivingLabChatbot";
import type { BlockData } from "@/lib/content-schema";

const lastTracked = { path: "", at: 0 };

export function SiteChrome({ children, contact }: { children: React.ReactNode; contact: BlockData }) {
  const pathname = usePathname();
  const isPortalPage =
    pathname === "/login" ||
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/api");

  // Hitung kunjungan halaman publik (hanya alamat halaman & tanggal, tanpa data pribadi).
  useEffect(() => {
    if (isPortalPage) return;
    // Lewati panggilan ganda untuk halaman yang sama dalam 2 detik (mis. React Strict Mode).
    const now = Date.now();
    if (lastTracked.path === pathname && now - lastTracked.at < 2000) return;
    lastTracked.path = pathname;
    lastTracked.at = now;
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ path: pathname }),
      keepalive: true,
    }).catch(() => undefined);
  }, [pathname, isPortalPage]);

  return (
    <>
      {!isPortalPage && <Navbar />}
      {isPortalPage ? children : <div className="public-grid-surface">{children}</div>}
      {!isPortalPage && <Footer contact={contact} />}
      {!isPortalPage && <LivingLabChatbot />}
    </>
  );
}
