'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { ChevronLeft, ChevronRight, Images, MapPin, X, ZoomIn } from 'lucide-react';
import {
  galleryCategories,
  galleryItems,
  type GalleryCategory,
  type GalleryItem,
} from '@/data/gallery';

export function GaleriGrid() {
  const [selectedCategory, setSelectedCategory] = useState<GalleryCategory>('Semua');
  const [cardIndices, setCardIndices] = useState<Record<string, number>>({});
  const [lightbox, setLightbox] = useState<{ item: GalleryItem; photoIndex: number } | null>(null);

  const filteredItems =
    selectedCategory === 'Semua'
      ? galleryItems
      : galleryItems.filter((item) => item.category === selectedCategory);

  const getCardIndex = (item: GalleryItem) => {
    const idx = cardIndices[item.id] ?? 0;
    return idx >= 0 && idx < item.images.length ? idx : 0;
  };

  const stepCardPhoto = (
    event: React.MouseEvent,
    item: GalleryItem,
    delta: number,
  ) => {
    event.stopPropagation();
    const current = getCardIndex(item);
    const next = (current + delta + item.images.length) % item.images.length;
    setCardIndices((prev) => ({ ...prev, [item.id]: next }));
  };

  useEffect(() => {
    if (!lightbox) return;

    const total = lightbox.item.images.length;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightbox(null);
      } else if (event.key === 'ArrowRight' && total > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, photoIndex: (prev.photoIndex + 1) % total } : null,
        );
      } else if (event.key === 'ArrowLeft' && total > 1) {
        setLightbox((prev) =>
          prev ? { ...prev, photoIndex: (prev.photoIndex - 1 + total) % total } : null,
        );
      }
    };

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [lightbox]);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <div className="mb-10 flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filter kategori galeri">
          {galleryCategories.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setSelectedCategory(category)}
                className={`rounded-full px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  active
                    ? 'bg-[#0a192f] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {category}
              </button>
            );
          })}
        </div>

        <p className="text-xs font-medium text-slate-500 sm:text-sm">
          Menampilkan {filteredItems.length} album dokumentasi
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {filteredItems.map((item) => {
          const currentIndex = getCardIndex(item);
          const currentPhoto = item.images[currentIndex];
          const hasMultiple = item.images.length > 1;

          return (
            <article
              key={item.id}
              className="group overflow-hidden rounded-xl border border-slate-200 bg-white transition-colors hover:border-teal-600/50"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-100">
                <button
                  type="button"
                  onClick={() => setLightbox({ item, photoIndex: currentIndex })}
                  className="relative block h-full w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-teal-500"
                  aria-label={`Lihat galeri ${item.title} (${currentIndex + 1} dari ${item.images.length})`}
                >
                  <Image
                    src={currentPhoto.src}
                    alt={currentPhoto.alt}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                  />
                  <span className="absolute left-3 top-3 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-semibold text-[#0a192f] backdrop-blur-sm">
                    {item.category}
                  </span>
                  {hasMultiple ? (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white backdrop-blur-sm">
                      <Images className="h-3.5 w-3.5" aria-hidden="true" />
                      {currentIndex + 1} / {item.images.length}
                    </span>
                  ) : (
                    <span className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full bg-black/55 px-2.5 py-1 text-[11px] font-medium text-white opacity-0 backdrop-blur-sm transition-opacity group-hover:opacity-100">
                      <ZoomIn className="h-3.5 w-3.5" aria-hidden="true" />
                      Lihat
                    </span>
                  )}
                </button>

                {hasMultiple && (
                  <>
                    <button
                      type="button"
                      onClick={(event) => stepCardPhoto(event, item, -1)}
                      aria-label={`Foto sebelumnya di ${item.title}`}
                      className="absolute left-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white opacity-90 transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={(event) => stepCardPhoto(event, item, 1)}
                      aria-label={`Foto berikutnya di ${item.title}`}
                      className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-black/55 p-1.5 text-white opacity-90 transition hover:bg-black/80 sm:opacity-0 sm:group-hover:opacity-100"
                    >
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </button>

                    <div className="pointer-events-none absolute inset-x-0 bottom-2.5 flex justify-center gap-1.5">
                      {item.images.map((photo, idx) => (
                        <span
                          key={photo.src + idx}
                          className={`h-1.5 rounded-full transition-all ${
                            idx === currentIndex ? 'w-4 bg-white' : 'w-1.5 bg-white/55'
                          }`}
                        />
                      ))}
                    </div>
                  </>
                )}
              </div>

              <div className="p-5">
                <div className="mb-2 flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-teal-600" aria-hidden="true" />
                    {item.location}
                  </span>
                  <span>{item.year}</span>
                </div>
                <h2 className="text-base font-semibold text-slate-900">{item.title}</h2>
                <p className="mt-1.5 line-clamp-2 text-sm leading-relaxed text-slate-600">
                  {currentPhoto.caption || item.description}
                </p>
              </div>
            </article>
          );
        })}
      </div>

      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.item.title}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setLightbox(null)}
        >
          <div
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl bg-[#0f1713] text-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightbox(null)}
              aria-label="Tutup pratinjau foto"
              className="absolute right-3 top-3 z-10 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/80"
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </button>

            <div className="relative aspect-[16/10] w-full bg-black">
              <Image
                src={lightbox.item.images[lightbox.photoIndex].src}
                alt={lightbox.item.images[lightbox.photoIndex].alt}
                fill
                className="object-contain"
                sizes="100vw"
              />

              {lightbox.item.images.length > 1 && (
                <>
                  <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                    {lightbox.photoIndex + 1} / {lightbox.item.images.length}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const total = lightbox.item.images.length;
                      setLightbox({
                        ...lightbox,
                        photoIndex: (lightbox.photoIndex - 1 + total) % total,
                      });
                    }}
                    aria-label="Foto sebelumnya"
                    className="absolute left-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/85"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const total = lightbox.item.images.length;
                      setLightbox({
                        ...lightbox,
                        photoIndex: (lightbox.photoIndex + 1) % total,
                      });
                    }}
                    aria-label="Foto berikutnya"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full bg-black/60 p-2 text-white transition hover:bg-black/85"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            <div className="p-6">
              <div className="mb-1 flex flex-wrap items-center gap-3 text-xs text-teal-300">
                <span className="font-semibold uppercase tracking-wider">{lightbox.item.category}</span>
                <span>·</span>
                <span>{lightbox.item.location}</span>
                <span>·</span>
                <span>{lightbox.item.year}</span>
              </div>
              <h3 className="text-xl font-bold text-white">{lightbox.item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-300">
                {lightbox.item.images[lightbox.photoIndex].caption || lightbox.item.description}
              </p>

              {lightbox.item.images.length > 1 && (
                <div className="mt-4 flex items-center gap-2 overflow-x-auto pb-1">
                  {lightbox.item.images.map((photo, idx) => {
                    const active = idx === lightbox.photoIndex;
                    return (
                      <button
                        key={photo.src + idx}
                        type="button"
                        onClick={() => setLightbox({ ...lightbox, photoIndex: idx })}
                        aria-label={`Pilih foto ke-${idx + 1}`}
                        className={`relative h-12 w-16 shrink-0 overflow-hidden rounded-md border-2 transition ${
                          active ? 'border-teal-400 opacity-100' : 'border-transparent opacity-60 hover:opacity-90'
                        }`}
                      >
                        <Image
                          src={photo.src}
                          alt=""
                          fill
                          className="object-cover"
                          sizes="64px"
                        />
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
