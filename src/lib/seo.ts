export const SITE_NAME = "Living Lab Sungai Yogyakarta";

export const DEFAULT_DESCRIPTION =
  "Riset berbasis sains dan aksi warga kolaboratif untuk masa depan ekosistem sungai yang berkelanjutan di Daerah Istimewa Yogyakarta.";

export const DEFAULT_KEYWORDS = [
  "Living Lab Sungai Yogyakarta",
  "konservasi sungai",
  "kualitas air sungai",
  "Kali Code",
  "Kali Winongo",
  "Kali Gajah Wong",
  "citizen science",
  "sains warga",
  "ekosistem riparian",
  "Yogyakarta",
];

export function getSiteUrl(): string {
  const raw = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  if (raw) {
    try {
      return new URL(raw).origin;
    } catch {
      // Abaikan URL env yang tidak valid dan pakai fallback.
    }
  }
  return "http://localhost:3000";
}
