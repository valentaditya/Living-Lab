"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";
import { InstagramIcon } from "@/app/components/atoms/InstagramIcon";

interface ShareArticleButtonsProps {
  title: string;
  sharePath?: string;
}

export function ShareArticleButtons({ title, sharePath }: ShareArticleButtonsProps) {
  const [copied, setCopied] = useState(false);
  const [igNotice, setIgNotice] = useState(false);

  const getShareUrl = () => {
    if (typeof window === "undefined") return sharePath ?? "";
    if (sharePath) return `${window.location.origin}${sharePath}`;
    return window.location.href;
  };

  const copyToClipboard = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  };

  const handleCopy = async () => {
    const ok = await copyToClipboard(getShareUrl());
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    }
  };

  const handleWhatsApp = () => {
    const url = getShareUrl();
    const text = `${title}\n${url}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, "_blank", "noopener,noreferrer");
  };

  const handleInstagram = async () => {
    const url = getShareUrl();
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share({ title, text: title, url });
        return;
      } catch {
        // Jika pengguna membatalkan share sheet atau gagal, lanjutkan salin link.
      }
    }
    await copyToClipboard(url);
    setIgNotice(true);
    setTimeout(() => setIgNotice(false), 4000);
  };

  return (
    <div className="mt-6 border-t border-[#e8ece8] pt-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-sm font-bold text-[#14201a]">
          <Share2 size={16} className="text-[#1b7a43]" aria-hidden="true" />
          Bagikan Berita:
        </span>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleWhatsApp}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#25D366]/12 px-4 py-2 text-xs font-semibold text-[#15803d] transition hover:bg-[#25D366]/20"
          >
            <MessageCircle size={15} aria-hidden="true" />
            WhatsApp
          </button>

          <button
            type="button"
            onClick={handleInstagram}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#f2d0e2] bg-[#fdf2f8] px-4 py-2 text-xs font-semibold text-[#9d174d] transition hover:bg-[#fce7f3]"
          >
            <InstagramIcon />
            Instagram
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dce4dc] bg-[#f7f9f7] px-4 py-2 text-xs font-semibold text-[#33453a] transition hover:bg-[#eef2ee]"
          >
            {copied ? (
              <>
                <Check size={15} className="text-[#1b7a43]" aria-hidden="true" />
                Tersalin!
              </>
            ) : (
              <>
                <Copy size={15} aria-hidden="true" />
                Salin Link
              </>
            )}
          </button>
        </div>
      </div>

      {igNotice && (
        <p role="status" className="mt-3 rounded-lg bg-[#fdf2f8] px-3.5 py-2 text-xs text-[#9d174d]">
          Link artikel sudah disalin! Anda bisa langsung menempelkannya di Instagram Story, DM, atau Bio.{" "}
          <a
            href="https://www.instagram.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold underline underline-offset-2"
          >
            Buka Instagram
          </a>
        </p>
      )}
    </div>
  );
}
