import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { SiteChrome } from "./SiteChrome";
import { getBlock } from "@/lib/site-content";
import { DEFAULT_DESCRIPTION, DEFAULT_KEYWORDS, getSiteUrl, SITE_NAME } from "@/lib/seo";

// Footer menampilkan kontak dari dashboard, jadi semua halaman dirender per kunjungan
// agar perubahan kontak langsung terlihat.
export const dynamic = "force-dynamic";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(getSiteUrl()),
  title: {
    default: SITE_NAME,
    template: `%s | ${SITE_NAME}`,
  },
  description: DEFAULT_DESCRIPTION,
  keywords: DEFAULT_KEYWORDS,
  authors: [{ name: "Tim Living Lab Sungai Yogyakarta" }],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITE_NAME,
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    images: [
      {
        url: "/pictures/sungai1.jpg",
        width: 1200,
        height: 630,
        alt: SITE_NAME,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_NAME,
    description: DEFAULT_DESCRIPTION,
    images: ["/pictures/sungai1.jpg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  icons: {
    icon: "/pictures/icon.png",
    shortcut: "/pictures/icon.png",
    apple: "/pictures/icon.png",
  },
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const contact = await getBlock("contact");
  return (
    <html
      lang="id"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <SiteChrome contact={contact}>{children}</SiteChrome>
      </body>
    </html>
  );
}
