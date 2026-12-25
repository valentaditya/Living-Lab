"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Bot, MessageSquare, RotateCcw, Send, X } from "lucide-react";

interface ChatLink {
  label: string;
  href: string;
}

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  links?: ChatLink[];
}

const STARTER_QUESTIONS = [
  "Apa itu Living Lab?",
  "Berita terbaru apa saja?",
  "Bagaimana cara kolaborasi?",
  "Kontak & Instagram",
];

const INITIAL_MESSAGE: ChatMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Halo! Selamat datang di Living Lab Sungai Yogyakarta 😊 Saya siap bantu kalau Anda mau tanya soal berita terbaru, data kualitas air, galeri kegiatan, atau cara ikut berkolaborasi. Mau mulai dari mana?",
};

function FormattedText({ text }: { text: string }) {
  const parts = text.split(/(\*\*[^*]+\*\*)/g);
  return (
    <span className="whitespace-pre-line">
      {parts.map((part, idx) =>
        part.startsWith("**") && part.endsWith("**") ? (
          <strong key={idx} className="font-semibold">
            {part.slice(2, -2)}
          </strong>
        ) : (
          <span key={idx}>{part}</span>
        ),
      )}
    </span>
  );
}

export function LivingLabChatbot() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, open, loading]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  async function sendQuestion(rawText: string) {
    const text = rawText.trim();
    if (!text || loading) return;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setInput("");
    setLoading(true);

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: nextHistory
            .filter((item) => item.id !== "welcome")
            .slice(-6)
            .map((item) => ({ role: item.role, content: item.content })),
        }),
      });
      const data = (await response.json()) as { reply?: string; links?: ChatLink[]; message?: string };
      if (!response.ok) {
        throw new Error(data.message || "Gagal menghubungi asisten.");
      }

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: "assistant",
          content: data.reply || "Maaf, saya belum bisa menjawab pertanyaan tersebut.",
          links: data.links,
        },
      ]);
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: "assistant",
          content:
            error instanceof Error
              ? error.message
              : "Terjadi kendala sementara. Silakan coba lagi sebentar lagi.",
        },
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-5 right-5 z-40 font-sans">
      {open && (
        <section
          aria-label="Asisten Living Lab"
          className="mb-3 flex h-[500px] max-h-[75vh] w-[calc(100vw-2.5rem)] max-w-[380px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          <header className="flex items-center justify-between bg-[#0f1713] px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5">
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1b7a43] text-white">
                <Bot size={17} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold leading-tight">Asisten Living Lab</h2>
                <p className="text-[11px] text-emerald-300">Tanya seputar isi situs kami</p>
              </div>
            </div>

            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setMessages([INITIAL_MESSAGE])}
                title="Mulai ulang percakapan"
                aria-label="Mulai ulang percakapan"
                className="rounded-full p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <RotateCcw size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup chat"
                className="rounded-full p-1.5 text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <X size={17} aria-hidden="true" />
              </button>
            </div>
          </header>

          <div ref={scrollRef} className="flex-1 space-y-3 overflow-y-auto bg-[#f7f9f7] p-4">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === "user" ? "items-end" : "items-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed ${
                    msg.role === "user"
                      ? "rounded-br-sm bg-[#1b7a43] text-white"
                      : "rounded-bl-sm border border-[#e5ebe4] bg-white text-[#1f2a23]"
                  }`}
                >
                  <FormattedText text={msg.content} />
                </div>

                {msg.role === "assistant" && msg.links && msg.links.length > 0 && (
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {msg.links.map((link) => (
                      <Link
                        key={link.href}
                        href={link.href}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#dce4dc] bg-white px-2.5 py-1 text-[11px] font-medium text-[#1b7a43] transition hover:bg-[#eaf4e9]"
                      >
                        <span>{link.label}</span>
                        <ArrowUpRight size={11} aria-hidden="true" />
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            ))}

            {messages.length === 1 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {STARTER_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => void sendQuestion(q)}
                    className="rounded-full border border-[#dce4dc] bg-white px-3 py-1.5 text-xs font-medium text-[#315C40] transition hover:bg-[#eaf4e9]"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            {loading && (
              <div className="flex items-start">
                <div className="rounded-2xl rounded-bl-sm border border-[#e5ebe4] bg-white px-3.5 py-2.5 text-xs text-[#68766D]">
                  Sedang mengetik...
                </div>
              </div>
            )}
          </div>

          <form
            onSubmit={(event) => {
              event.preventDefault();
              void sendQuestion(input);
            }}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              type="text"
              value={input}
              maxLength={500}
              onChange={(event) => setInput(event.target.value)}
              placeholder="Tulis pertanyaan Anda..."
              aria-label="Tulis pertanyaan untuk asisten"
              className="flex-1 rounded-full border border-[#dce4dc] bg-[#f7f9f7] px-3.5 py-2 text-xs text-[#1f2a23] outline-none focus:border-[#1b7a43] focus:bg-white"
            />
            <button
              type="submit"
              disabled={loading || !input.trim()}
              aria-label="Kirim pertanyaan"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#1b7a43] text-white transition hover:bg-[#155f34] disabled:cursor-not-allowed disabled:opacity-45"
            >
              <Send size={15} aria-hidden="true" />
            </button>
          </form>
        </section>
      )}

      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setOpen((prev) => !prev)}
          aria-expanded={open}
          aria-label={open ? "Tutup asisten Living Lab" : "Buka asisten Living Lab"}
          className="inline-flex items-center gap-2 rounded-full bg-[#0f1713] px-4 py-3 text-xs font-semibold text-white shadow-lg ring-1 ring-white/15 transition hover:bg-[#1b7a43]"
        >
          {open ? <X size={17} aria-hidden="true" /> : <MessageSquare size={17} aria-hidden="true" />}
          <span>{open ? "Tutup Chat" : "Tanya Living Lab"}</span>
        </button>
      </div>
    </div>
  );
}
