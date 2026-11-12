'use client';

import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { itemText, type ContentItem } from '@/lib/content-schema';
import { SectionHeaderBar } from '../molecules/SectionHeader2';

// Carousel logo mitra (jenis "Lembaga") di beranda. Data sama dengan halaman Kolaborasi,
// dikelola dari dashboard bagian "Mitra & Komunitas".
//
// Loop tanpa ujung: daftar mitra dirender 3 kali ([salinan][asli][salinan]) dan posisi
// selalu dijaga di salinan tengah. Kalau geseran masuk ke salinan kiri/kanan, setelah
// animasi selesai posisinya dipindah diam-diam (tanpa transisi) ke item yang sama di
// salinan tengah — jadi klik kanan terus bergerak ke kanan, tidak pernah balik arah.
export const MitraSection = ({ items }: { items: ContentItem[] }) => {
  const mitra = items.filter((item) => itemText(item, 'kind') === 'Lembaga');
  const count = mitra.length;
  const [index, setIndex] = useState(count);
  const [animate, setAnimate] = useState(true);
  const busy = useRef(false);
  const touchX = useRef<number | null>(null);

  const move = (dir: 1 | -1) => {
    if (busy.current || count === 0) return;
    busy.current = true;
    setAnimate(true);
    setIndex((i) => i + dir);
  };

  const handleTransitionEnd = () => {
    busy.current = false;
    if (index >= count * 2 || index < count) {
      setAnimate(false);
      setIndex((i) => (i >= count * 2 ? i - count : i + count));
    }
  };

  if (count === 0) return null;

  const loop = [...mitra, ...mitra, ...mitra];

  return (
    <section className="w-full bg-white py-12 md:py-16">
      <div className="mx-auto max-w-[96rem] px-4 sm:px-6 lg:px-8">
        <SectionHeaderBar
          badgeText="JEJARING KEMITRAAN"
          title="Mitra Kami"
          moreText="Lihat Semua Mitra"
          moreHref="/kolaborasi"
        />

        <div className="relative flex items-center gap-3">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Mitra sebelumnya"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-[#1b7a43] hover:bg-[#1b7a43] hover:text-white"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <div
            className="flex-1 overflow-hidden"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current === null) return;
              const dx = e.changedTouches[0].clientX - touchX.current;
              touchX.current = null;
              if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1);
            }}
          >
            {/* Lebar item = 100% / jumlah per layar (1, 2, atau 3), digeser per satu item */}
            <div
              className={`flex [--per:1] sm:[--per:2] lg:[--per:3] ${animate ? 'transition-transform duration-500 ease-out' : ''}`}
              style={{ transform: `translateX(calc(-100% / var(--per) * ${index}))` }}
              onTransitionEnd={handleTransitionEnd}
            >
              {loop.map((item, i) => {
                const name = itemText(item, 'name');
                const logo = itemText(item, 'logo');
                const isClone = i < count || i >= count * 2;
                return (
                  <div
                    key={`${item.id}-${i}`}
                    aria-hidden={isClone || undefined}
                    className="w-full shrink-0 px-2 sm:w-1/2 sm:px-3 lg:w-1/3"
                  >
                    <div className="flex h-36 items-center justify-center rounded-3xl bg-[#F7F8F9] px-6 transition-colors duration-300 hover:bg-[#EEF1F3] md:h-44">
                    {logo ? (
                      <img
                        src={logo}
                        alt={isClone ? '' : name}
                        title={name}
                        loading="lazy"
                        className="max-h-full max-w-[220px] object-contain"
                      />
                    ) : (
                      <span className="text-center text-base font-semibold tracking-wide text-slate-600">{name}</span>
                    )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Mitra berikutnya"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500 transition hover:border-[#1b7a43] hover:bg-[#1b7a43] hover:text-white"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </div>
    </section>
  );
};
