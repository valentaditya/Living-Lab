export type GalleryCategory = 'Semua' | 'Sungai' | 'Riset & Sensor' | 'Komunitas';

export interface GalleryPhoto {
  src: string;
  alt: string;
  caption?: string;
}

export interface GalleryItem {
  id: string;
  title: string;
  description: string;
  category: Exclude<GalleryCategory, 'Semua'>;
  images: GalleryPhoto[];
  location: string;
  year: string;
}

export const galleryCategories: GalleryCategory[] = [
  'Semua',
  'Sungai',
  'Riset & Sensor',
  'Komunitas',
];

export const galleryItems: GalleryItem[] = [
  {
    id: 'koridor-sungai-diy',
    title: 'Aliran Hulu & Koridor Sungai Yogyakarta',
    description: 'Dokumentasi kondisi sempadan sungai, morfologi bantaran, dan tutupan vegetasi riparian di DAS Yogyakarta.',
    category: 'Sungai',
    images: [
      {
        src: '/pictures/sungai1.jpg',
        alt: 'Pemandangan aliran sungai dan vegetasi hijau di tepiannya',
        caption: 'Tutupan vegetasi riparian di segmen hulu sebagai penyangga erosi.',
      },
      {
        src: '/pictures/sungai2.jpg',
        alt: 'Aliran sungai jernih melewati bebatuan dan bantaran',
        caption: 'Observasi profil bantaran dan kualitas air permukaan di Kali Winongo.',
      },
      {
        src: '/pictures/sungai3.jpg',
        alt: 'Lanskap sungai di kawasan permukiman',
        caption: 'Koridor interaksi antara ekosistem sungai dan permukiman di Kali Code.',
      },
    ],
    location: 'DAS Yogyakarta',
    year: '2025',
  },
  {
    id: 'kolaborasi-warga',
    title: 'Pemetaan Partisipatif & Aksi Pemuda',
    description: 'Kolaborasi tim peneliti, komunitas bantaran, dan generasi muda dalam pemetaan risiko serta aksi bersih sungai.',
    category: 'Komunitas',
    images: [
      {
        src: '/pictures/kolaborasi.png',
        alt: 'Kolaborasi warga dan relawan di bantaran sungai',
        caption: 'Penanaman vegetasi dan pemetaan partisipatif bersama warga Kali Progo.',
      },
      {
        src: '/pictures/Pemuda.png',
        alt: 'Kegiatan pemuda di kawasan sungai',
        caption: 'Pelibatan pemuda dalam aksi bersih sungai dan literasi sains warga.',
      },
      {
        src: '/pictures/laporan.png',
        alt: 'Dokumentasi penyusunan laporan lapangan Living Lab',
        caption: 'Diseminasi temuan lapangan bersama pemangku kepentingan lokal.',
      },
    ],
    location: 'Kali Progo & Yogyakarta',
    year: '2025',
  },
  {
    id: 'riset-sensor-air',
    title: 'Riset Kualitas Air & Mikroplastik',
    description: 'Pemasangan sensor pemantauan parameter fisika-kimia air dan analisis sampel mikroplastik di laboratorium.',
    category: 'Riset & Sensor',
    images: [
      {
        src: '/pictures/sensor.png',
        alt: 'Ilustrasi perangkat sensor pemantauan kualitas air',
        caption: 'Uji coba perangkat sensor kualitas air di stasiun pantau prioritas.',
      },
      {
        src: '/pictures/mikroplastik.png',
        alt: 'Dokumentasi kajian mikroplastik di perairan',
        caption: 'Identifikasi partikel mikroplastik dari sampel sedimen dan air sungai.',
      },
    ],
    location: 'Stasiun Pantau & Lab Riset',
    year: '2025',
  },
  {
    id: 'bambu-riparian',
    title: 'Konservasi Bambu & Ekosistem Tepian',
    description: 'Pemanfaatan rumpun bambu lokal dan pengamatan keanekaragaman hayati untuk menjaga stabilitas tebing sungai.',
    category: 'Sungai',
    images: [
      {
        src: '/pictures/bambu.png',
        alt: 'Rumpun bambu di tepi sungai sebagai penahan erosi',
        caption: 'Rumpun bambu alami sebagai penahan tebing sempadan sungai.',
      },
      {
        src: '/pictures/akar.png',
        alt: 'Struktur perakaran tanaman tepi sungai',
        caption: 'Sistem perakaran vegetasi riparian yang mengikat tanah bantaran.',
      },
      {
        src: '/pictures/pohon.png',
        alt: 'Vegetasi pohon di kawasan sempadan',
        caption: 'Penanaman pohon peneduh untuk menjaga mikroklimat koridor sungai.',
      },
    ],
    location: 'Sempadan Sungai DIY',
    year: '2024',
  },
  {
    id: 'biota-sungai',
    title: 'Keanekaragaman Biota Perairan',
    description: 'Dokumentasi bioindikator ekosistem sungai mulai dari ikan, udang air tawar, capung, hingga burung riparian.',
    category: 'Riset & Sensor',
    images: [
      {
        src: '/pictures/ikan.png',
        alt: 'Dokumentasi ikan lokal perairan sungai',
        caption: 'Pendataan jenis ikan lokal sebagai indikator kesehatan perairan.',
      },
      {
        src: '/pictures/udang.png',
        alt: 'Dokumentasi udang air tawar',
        caption: 'Keberadaan krustasea air tawar di segmen sungai yang masih bersih.',
      },
      {
        src: '/pictures/capung.png',
        alt: 'Capung sebagai bioindikator riparian',
        caption: 'Odonata (capung) sebagai bioindikator alami kualitas sempadan.',
      },
      {
        src: '/pictures/burung.png',
        alt: 'Burung di kawasan ekosistem sungai',
        caption: 'Pengamatan avifauna di koridor vegetasi tepi sungai.',
      },
    ],
    location: 'Kali Winongo & Code',
    year: '2025',
  },
];
