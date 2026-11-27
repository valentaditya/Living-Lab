const supabaseHostname = process.env.NEXT_PUBLIC_SUPABASE_URL
  ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
  : undefined;

const nextConfig = {
  experimental: {
    // Unggahan Pustaka Media maksimal 10 MB + data form. Bawaan proxy (10 MB) akan
    // memotong body yang sedikit lebih besar, sehingga file mendekati 10 MB gagal.
    proxyClientMaxBodySize: '11mb',
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**', // Mengizinkan semua path di domain ini
      },
      // File yang diunggah lewat dashboard (Supabase Storage, bucket publik)
      ...(supabaseHostname
        ? [
            {
              protocol: 'https',
              hostname: supabaseHostname,
              pathname: '/storage/v1/object/public/**',
            },
          ]
        : []),
    ],
  },
};

module.exports = nextConfig;
