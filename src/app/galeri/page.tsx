import React from 'react';
import { Metadata } from 'next';
import { GaleriGrid } from '@/app/components/organisms/Galeri/GaleriGrid';

export const metadata: Metadata = {
  title: 'Galeri | Living Lab Sungai Yogyakarta',
  description:
    'Dokumentasi visual kegiatan riset, pemantauan kualitas air, dan kolaborasi komunitas di koridor sungai Yogyakarta.',
};

export default function GaleriPage() {
  return (
    <div className="min-h-screen bg-white font-sans text-gray-900">
      <section className="relative w-full overflow-hidden bg-[#0a192f] pb-16 pt-32">
        <div className="container relative z-10 mx-auto max-w-7xl px-4 lg:px-8">
          <div className="max-w-3xl space-y-5">
            <span className="block text-xs font-semibold uppercase tracking-wider text-teal-400">
              Dokumentasi Visual Lapangan
            </span>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-white lg:text-6xl">
              Galeri Living Lab
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-gray-300 sm:text-base">
              Foto kegiatan lapangan, pemantauan kualitas air, dan kerja sama warga di sungai-sungai Yogyakarta.
            </p>
          </div>
        </div>
      </section>

      <GaleriGrid />
    </div>
  );
}
