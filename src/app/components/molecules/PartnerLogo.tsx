import { itemText, type ContentItem } from '@/lib/content-schema';

const LINK = /^(\/(?!\/)|https?:\/\/\S+)$/;

/** Singkatan untuk mitra tanpa logo, mis. "Dinas Lingkungan Hidup DIY" → "DLH". */
function initials(name: string) {
  const words = name.replace(/\(.*?\)/g, '').split(/\s+/).filter(Boolean);
  const acronym = words.find((word) => /^[A-Z0-9]{2,5}$/.test(word));
  if (acronym) return acronym;
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return words
    .filter((word) => /^[A-Z0-9]/.test(word) || words.length <= 3)
    .slice(0, 3)
    .map((word) => word[0].toUpperCase())
    .join('');
}

/**
 * Logo mitra; bila belum ada logo, tampil lambang singkatan + nama supaya kotak tidak kosong.
 * Bila mitra punya situs web, seluruh kotak bisa diklik.
 */
export function PartnerLogo({
  item,
  size = 'md',
  decorative = false,
}: {
  item: ContentItem;
  size?: 'md' | 'lg';
  decorative?: boolean;
}) {
  const name = itemText(item, 'name');
  const logo = itemText(item, 'logo');
  const website = itemText(item, 'website');

  const content = logo ? (
    // eslint-disable-next-line @next/next/no-img-element -- logo dari Pustaka Media
    <img
      src={logo}
      alt={decorative ? '' : name}
      title={name}
      loading="lazy"
      className={`${size === 'lg' ? 'max-h-24 max-w-[220px]' : 'max-h-16 max-w-full'} w-auto object-contain`}
    />
  ) : (
    <span className="flex flex-col items-center gap-2 text-center">
      <span
        aria-hidden="true"
        className={`flex items-center justify-center rounded-full bg-[#1b7a43]/10 font-bold tracking-wide text-[#1b7a43] ${
          size === 'lg' ? 'h-14 w-14 text-base' : 'h-9 w-9 text-[11px]'
        }`}
      >
        {initials(name)}
      </span>
      <span className={`font-semibold leading-tight text-slate-700 ${size === 'lg' ? 'text-sm' : 'text-[11px]'}`}>{name}</span>
    </span>
  );

  if (website && LINK.test(website)) {
    return (
      <a
        href={website}
        target="_blank"
        rel="noopener noreferrer"
        tabIndex={decorative ? -1 : undefined}
        aria-label={decorative ? undefined : `${name} (situs web)`}
        className="flex h-full w-full items-center justify-center"
      >
        {content}
      </a>
    );
  }
  return content;
}
