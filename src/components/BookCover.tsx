import { useState } from 'react';
import { BookItem, CoverMotif } from '../types';

interface BookCoverProps {
  book: BookItem;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

function CoverMotifSvg({ motif, accent, ink }: { motif: CoverMotif; accent: string; ink: string }) {
  const stroke = accent;
  const subtle = ink;

  switch (motif) {
    case 'labyrinth':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g fill="none" stroke={stroke} strokeWidth="2.2" opacity="0.88">
            <rect x="24" y="14" width="132" height="92" rx="4" />
            <rect x="42" y="28" width="96" height="64" rx="3" opacity="0.72" />
            <rect x="60" y="42" width="60" height="36" rx="2" opacity="0.58" />
            <circle cx="90" cy="60" r="8" fill={stroke} stroke="none" />
          </g>
        </svg>
      );
    case 'waves':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g fill="none" strokeWidth="2.4">
            <path d="M10 42 C45 14, 75 70, 110 42 S155 18, 174 36" stroke={stroke} />
            <path d="M10 64 C45 36, 75 92, 110 64 S155 40, 174 58" stroke={subtle} opacity="0.45" />
            <path d="M10 86 C45 58, 75 114, 110 86 S155 62, 174 80" stroke={stroke} opacity="0.55" />
          </g>
        </svg>
      );
    case 'horizon':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <circle cx="90" cy="64" r="30" fill={stroke} opacity="0.9" />
          <line x1="16" y1="68" x2="164" y2="68" stroke={subtle} strokeWidth="2" opacity="0.7" />
          <path d="M24 88 Q90 66 156 88" fill="none" stroke={subtle} strokeWidth="1.6" opacity="0.45" />
          <path d="M38 102 Q90 84 142 102" fill="none" stroke={subtle} strokeWidth="1.2" opacity="0.28" />
        </svg>
      );
    case 'compass':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g transform="translate(90,60)">
            <circle r="40" fill="none" stroke={subtle} strokeWidth="1.5" opacity="0.45" />
            <circle r="28" fill="none" stroke={stroke} strokeWidth="1.4" strokeDasharray="4 4" opacity="0.75" />
            <polygon points="0,-34 7,0 0,34 -7,0" fill={stroke} opacity="0.9" />
            <polygon points="-30,0 0,-6 30,0 0,6" fill={subtle} opacity="0.55" />
            <circle r="4" fill={subtle} />
          </g>
        </svg>
      );
    case 'lotus':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g transform="translate(90,72)" fill="none" stroke={stroke} strokeWidth="1.8">
            <path d="M0 -44 C18 -26, 18 -6, 0 12 C-18 -6, -18 -26, 0 -44 Z" fill={stroke} fillOpacity="0.28" />
            <path d="M-24 -28 C-14 -14, -4 -2, 0 12 C-20 8, -32 -6, -24 -28 Z" opacity="0.82" />
            <path d="M24 -28 C14 -14, 4 -2, 0 12 C20 8, 32 -6, 24 -28 Z" opacity="0.82" />
            <path d="M-40 -6 C-26 -2, -12 4, 0 12 C-18 20, -34 14, -40 -6 Z" stroke={subtle} opacity="0.45" />
            <path d="M40 -6 C26 -2, 12 4, 0 12 C18 20, 34 14, 40 -6 Z" stroke={subtle} opacity="0.45" />
            <line x1="-58" y1="22" x2="58" y2="22" stroke={subtle} strokeWidth="1.2" opacity="0.4" />
          </g>
        </svg>
      );
    case 'magnifying':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g transform="translate(86,56)">
            <circle cx="0" cy="0" r="30" fill="none" stroke={stroke} strokeWidth="3.2" />
            <circle cx="0" cy="0" r="20" fill="none" stroke={subtle} strokeWidth="1.4" opacity="0.45" />
            <line x1="22" y1="22" x2="46" y2="46" stroke={stroke} strokeWidth="5.5" strokeLinecap="round" />
            <circle cx="-10" cy="-9" r="3" fill={subtle} opacity="0.65" />
          </g>
        </svg>
      );
    case 'columns':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g fill={stroke} opacity="0.85">
            <rect x="34" y="24" width="112" height="7" rx="1" />
            <rect x="44" y="37" width="14" height="52" rx="1" opacity="0.72" />
            <rect x="83" y="37" width="14" height="52" rx="1" opacity="0.92" />
            <rect x="122" y="37" width="14" height="52" rx="1" opacity="0.58" />
            <rect x="28" y="95" width="124" height="8" rx="1" fill={subtle} opacity="0.55" />
          </g>
        </svg>
      );
    case 'monsoon':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g stroke={stroke} strokeWidth="1.8" strokeLinecap="round" opacity="0.8">
            <line x1="36" y1="20" x2="24" y2="54" />
            <line x1="62" y1="14" x2="46" y2="62" />
            <line x1="90" y1="22" x2="76" y2="64" />
            <line x1="118" y1="14" x2="104" y2="58" />
            <line x1="144" y1="24" x2="132" y2="60" />
          </g>
          <path d="M18 92 Q56 68 92 88 T162 84" fill="none" stroke={subtle} strokeWidth="2.4" opacity="0.6" />
          <path d="M22 104 Q66 86 108 100 T160 98" fill="none" stroke={stroke} strokeWidth="1.6" opacity="0.45" />
        </svg>
      );
    case 'arch':
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <g fill="none" stroke={stroke} strokeWidth="2.4">
            <path d="M40 102 L40 60 A50 44 0 0 1 140 60 L140 102" />
            <path d="M58 102 L58 64 A32 30 0 0 1 122 64 L122 102" opacity="0.65" />
            <path d="M76 102 L76 68 A14 14 0 0 1 104 68 L104 102" opacity="0.45" />
            <line x1="22" y1="102" x2="158" y2="102" stroke={subtle} opacity="0.55" />
          </g>
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 180 120" className="w-full h-full" aria-hidden="true">
          <circle cx="90" cy="60" r="34" fill="none" stroke={stroke} strokeWidth="2" opacity="0.85" />
          <circle cx="90" cy="60" r="18" fill={stroke} opacity="0.3" />
          <circle cx="90" cy="60" r="5" fill={subtle} />
        </svg>
      );
  }
}

export function BookCover({ book, size = 'md', className = '' }: BookCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(book.coverImage && !imgFailed);

  const isBn = book.language === 'bn';
  const titleSizeClass =
    size === 'sm'
      ? 'text-xs leading-snug'
      : size === 'lg'
        ? 'text-2xl leading-tight'
        : 'text-[17px] leading-tight';

  const authorSizeClass = size === 'sm' ? 'text-[10px]' : size === 'lg' ? 'text-sm' : 'text-[11px]';

  const isExternalCatalogCover =
    book.source === 'gutenberg' || book.source === 'openlibrary';

  if (showImage) {
    return (
      <div
        className={`relative aspect-[3/4] w-full overflow-hidden rounded-[4px] book-jacket-shadow transition-transform duration-200 select-none ${className}`}
        style={{ backgroundColor: book.coverBg }}
      >
        <img
          src={book.coverImage}
          alt={`${book.title} by ${book.author}`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition-transform duration-300 ${
            isExternalCatalogCover
              ? 'group-hover:scale-[1.04]'
              : 'scale-[1.09] group-hover:scale-[1.13]'
          }`}
        />
        <div className="absolute inset-0 book-spine-crease pointer-events-none" aria-hidden="true" />
        {!isExternalCatalogCover && (
          <>
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/82 via-black/22 to-black/8 pointer-events-none"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 p-3.5 text-left text-white">
              <p
                className={`${isBn ? 'font-bengali-display font-semibold' : 'font-display font-semibold'} ${titleSizeClass} tracking-tight drop-shadow-sm line-clamp-2`}
              >
                {book.title}
              </p>
              <p className={`${isBn ? 'font-bengali-sans' : 'font-sans'} ${authorSizeClass} text-white/85 mt-1 truncate`}>
                {book.author}
              </p>
            </div>
          </>
        )}
      </div>
    );
  }

  return (
    <div
      className={`relative aspect-[3/4] w-full overflow-hidden rounded-[4px] book-jacket-shadow transition-transform duration-200 select-none flex flex-col justify-between ${
        size === 'sm' ? 'p-2.5' : size === 'lg' ? 'p-6' : 'p-4'
      } ${className}`}
      style={{ backgroundColor: book.coverBg, color: book.coverInk }}
    >
      <div className="absolute inset-0 book-spine-crease pointer-events-none" aria-hidden="true" />
      <div
        className="absolute inset-2 rounded-[2px] border pointer-events-none opacity-28"
        style={{ borderColor: book.coverInk }}
        aria-hidden="true"
      />
      <div
        className="absolute inset-[11px] rounded-[1px] border pointer-events-none opacity-14"
        style={{ borderColor: book.coverAccent }}
        aria-hidden="true"
      />

      {/* Top hairline rule + edition label & year */}
      <div className="relative z-10 flex items-center justify-between gap-2 text-[10px] tabular-nums opacity-78">
        <span className={isBn ? 'font-bengali-sans' : 'font-sans'}>
          {isBn ? 'বাংলা সংস্করণ' : 'English Edition'}
        </span>
        <span>{book.year > 0 ? book.year : 'c. 300 BCE'}</span>
      </div>

      {/* Bespoke geometric / editorial SVG illustration */}
      <div className="relative z-10 my-auto py-2 w-full flex-1 max-h-[46%] flex items-center justify-center">
        <CoverMotifSvg motif={book.coverMotif} accent={book.coverAccent} ink={book.coverInk} />
      </div>

      {/* Bottom typographic lockup */}
      <div className="relative z-10 text-left">
        <div
          className="h-px w-8 mb-2.5 opacity-70"
          style={{ backgroundColor: book.coverAccent }}
          aria-hidden="true"
        />
        <p
          className={`${isBn ? 'font-bengali-display font-semibold' : 'font-display font-semibold'} ${titleSizeClass} tracking-tight line-clamp-2`}
        >
          {book.title}
        </p>
        <p className={`${isBn ? 'font-bengali-sans' : 'font-sans'} ${authorSizeClass} opacity-82 mt-1 truncate`}>
          {book.author}
        </p>
      </div>
    </div>
  );
}
