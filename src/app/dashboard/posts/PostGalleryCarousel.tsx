"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { PostGalleryImage } from "@/lib/posts";

export function PostGalleryCarousel({ images }: { images: PostGalleryImage[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  if (images.length === 0) return null;

  const goTo = (index: number) => {
    const clamped = Math.max(0, Math.min(images.length - 1, index));
    setActiveIndex(clamped);
    const track = trackRef.current;
    if (!track) return;
    track.scrollTo({
      left: clamped * track.clientWidth,
      behavior: "smooth",
    });
  };

  const handleScroll = () => {
    const track = trackRef.current;
    if (!track || track.clientWidth === 0) return;
    const nextIndex = Math.round(track.scrollLeft / track.clientWidth);
    if (nextIndex !== activeIndex && nextIndex >= 0 && nextIndex < images.length) {
      setActiveIndex(nextIndex);
    }
  };

  const currentCaption = images[activeIndex]?.caption;

  return (
    <figure className="my-2">
      <div className="relative overflow-hidden rounded-xl border border-[#e5ebe4] bg-[#f4f7f4]">
        <div
          ref={trackRef}
          onScroll={handleScroll}
          className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          role="region"
          aria-roledescription="carousel"
          aria-label="Galeri foto artikel"
        >
          {images.map((img, index) => (
            <div key={img.id} className="w-full shrink-0 snap-center">
              {/* eslint-disable-next-line @next/next/no-img-element -- gambar artikel memakai URL bebas */}
              <img
                src={img.url}
                alt={img.caption || `Foto galeri ${index + 1}`}
                className="aspect-[16/10] w-full object-cover"
              />
            </div>
          ))}
        </div>

        {images.length > 1 && (
          <>
            <span className="pointer-events-none absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white backdrop-blur-sm">
              {activeIndex + 1} / {images.length}
            </span>

            <button
              type="button"
              onClick={() => goTo(activeIndex === 0 ? images.length - 1 : activeIndex - 1)}
              aria-label="Gambar sebelumnya"
              className="absolute left-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white shadow transition hover:bg-black/80"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => goTo(activeIndex === images.length - 1 ? 0 : activeIndex + 1)}
              aria-label="Gambar berikutnya"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-2 text-white shadow transition hover:bg-black/80"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {currentCaption && (
        <figcaption className="mt-2 text-[13px] leading-5 text-[#7a867e]">
          {currentCaption}
        </figcaption>
      )}

      {images.length > 1 && (
        <div className="mt-3 flex items-center gap-2 overflow-x-auto pb-1">
          {images.map((img, index) => {
            const active = index === activeIndex;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => goTo(index)}
                aria-label={`Lihat gambar ke-${index + 1}`}
                aria-current={active ? "true" : undefined}
                className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 transition ${
                  active ? "border-[#1b7a43] opacity-100" : "border-transparent opacity-60 hover:opacity-90"
                }`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element -- thumbnail galeri */}
                <img src={img.url} alt="" className="h-full w-full object-cover" />
              </button>
            );
          })}
        </div>
      )}
    </figure>
  );
}
