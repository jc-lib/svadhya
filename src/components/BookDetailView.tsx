import { useState } from 'react';
import { ArrowLeft, BookOpen, Download, FileText, X } from 'lucide-react';
import { BookItem } from '../types';
import { getGenreMeta } from '../data/books';
import { BookCover } from './BookCover';

export interface StoredPdfEntry {
  default?: string;
  en?: string;
  bn?: string;
}

interface BookDetailViewProps {
  book: BookItem;
  pageCount: 3 | 4 | 5;
  hasCachedMotherDeck: boolean;
  storedPdfs?: StoredPdfEntry;
  relatedBooks: BookItem[];
  onBack: () => void;
  onChangePageCount: (count: 3 | 4 | 5) => void;
  onReadExcerpt: () => void;
  onSelectRelated: (book: BookItem) => void;
}

function toBengaliDigits(value: string | number): string {
  const digits = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
  return String(value).replace(/\d/g, (d) => digits[Number(d)] ?? d);
}

export function BookDetailView({
  book,
  pageCount,
  hasCachedMotherDeck,
  storedPdfs,
  relatedBooks,
  onBack,
  onChangePageCount,
  onReadExcerpt,
  onSelectRelated,
}: BookDetailViewProps) {
  const isBn = book.language === 'bn';
  const genreMeta = getGenreMeta(book.genre);
  const availablePdfUrl = storedPdfs
    ? (isBn ? storedPdfs.bn || storedPdfs.default || storedPdfs.en : storedPdfs.en || storedPdfs.default || storedPdfs.bn)
    : undefined;
  const [activePdfUrl, setActivePdfUrl] = useState<string | null>(null);

  const sourceLabel = (() => {
    if (isBn) {
      if (book.source === 'gutenberg') return 'প্রজেক্ট গুটেনবার্গ';
      if (book.source === 'openlibrary') return 'ওপেন লাইব্রেরি';
      if (book.source === 'custom') return 'ব্যক্তিগত সংগ্রহ';
      return 'নির্বাচিত সংগ্রহ';
    }
    if (book.source === 'gutenberg') return 'Project Gutenberg';
    if (book.source === 'openlibrary') return 'Open Library';
    if (book.source === 'custom') return 'Custom Entry';
    return 'Curated Shelf';
  })();

  const metadataRows = isBn
    ? [
        { label: 'লেখক', value: book.author },
        { label: 'ধারা', value: genreMeta.labelBn },
        { label: 'মূল ভাষা', value: 'বাংলা' },
        {
          label: 'প্রকাশকাল',
          value: book.year > 0 ? toBengaliDigits(book.year) : 'ধ্রুপদী',
        },
        {
          label: 'পৃষ্ঠা সংখ্যা',
          value: book.pages > 0 ? `${toBengaliDigits(book.pages)} পৃষ্ঠা` : 'তথ্য নেই',
        },
        { label: 'উৎস', value: sourceLabel },
        ...(book.rating ? [{ label: 'মূল্যায়ন', value: book.rating }] : []),
      ]
    : [
        { label: 'Author', value: book.author },
        { label: 'Genre', value: genreMeta.label },
        { label: 'Original Language', value: 'English' },
        {
          label: 'Published',
          value: book.year > 0 ? String(book.year) : 'Classic Edition',
        },
        {
          label: 'Length',
          value: book.pages > 0 ? `${book.pages} pages` : 'Not listed',
        },
        { label: 'Source', value: sourceLabel },
        ...(book.rating ? [{ label: 'Rating', value: book.rating }] : []),
      ];

  return (
    <div
      className={`max-w-[1160px] mx-auto px-5 sm:px-8 py-8 sm:py-10 space-y-12 ${
        isBn ? 'font-bengali-sans' : 'font-sans'
      }`}
    >
      {/* Top Breadcrumb Bar */}
      <div className="flex items-center justify-between gap-4 pb-4 border-b border-[#E5DDD0]">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 text-sm font-medium text-[#1E1514] hover:text-[#6E0D14] transition-colors cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{isBn ? 'গ্রন্থাগারে ফিরুন' : 'Back to library'}</span>
        </button>
        <span className="text-xs text-[#3A2E2C]">
          {isBn ? `${genreMeta.labelBn} · বাংলা সংস্করণ` : `${genreMeta.label} · English Edition`}
        </span>
      </div>

      {/* Main Editorial Metadata Sheet */}
      <section className="rounded-xl bg-white border border-[#E5DDD0] p-6 sm:p-10">
        <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] lg:grid-cols-[290px_1fr] gap-8 lg:gap-12 items-start">
          {/* Book Jacket Column */}
          <div className="w-full max-w-[260px] md:max-w-none mx-auto">
            <BookCover book={book} size="lg" />
          </div>

          {/* Mother-Language Metadata & Read Excerpt Action */}
          <div className="space-y-6 min-w-0">
            <div className="space-y-2.5 border-b border-[#EFE8DC] pb-5">
              <p className="text-xs font-semibold text-[#96620C]">
                {isBn ? `${genreMeta.labelBn} · ${sourceLabel}` : `${genreMeta.label} · ${sourceLabel}`}
              </p>
              <h1
                className={`${
                  isBn ? 'font-bengali-display' : 'font-display'
                } text-3xl sm:text-4xl font-semibold leading-[1.16] tracking-tight text-[#6E0D14]`}
              >
                {book.title}
              </h1>
              <p className="text-base sm:text-lg font-medium text-[#1E1514]">
                {isBn ? `রচয়িতা: ${book.author}` : `by ${book.author}`}
              </p>
            </div>

            {/* Synopsis / Reader Note */}
            <p className="text-sm sm:text-base leading-relaxed text-[#2D2422] max-w-[65ch]">
              {book.tagline ||
                (isBn
                  ? 'এই বইটির মূল ভাবনা, কাঠামো এবং গুরুত্বপূর্ণ শিক্ষা সহজ দৃশ্যমান সারসংক্ষেপে সাজানো হবে।'
                  : 'Explore the central themes, structure, and key takeaways of this title in a concise visual summary deck.')}
            </p>

            {/* Clean Mother-Language Metadata Grid */}
            <dl className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-4 py-5 border-y border-[#EFE8DC]">
              {metadataRows.map((row) => (
                <div key={row.label} className="space-y-0.5 min-w-0">
                  <dt className="text-xs font-medium text-[#3D312E]">{row.label}</dt>
                  <dd className="text-sm font-semibold text-[#1E1514] tabular-nums break-words">
                    {row.value}
                  </dd>
                </div>
              ))}
            </dl>

            {/* Summary Length + Primary Read Excerpt Button */}
            <div className="space-y-4 pt-1">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-medium text-[#261C1A]">
                  {isBn ? 'সারসংক্ষেপের দৈর্ঘ্য:' : 'Summary length:'}
                </span>
                <div
                  className="inline-flex items-center p-1 rounded-lg bg-[#F2EEE7]"
                  role="group"
                  aria-label={isBn ? 'পৃষ্ঠা সংখ্যা' : 'Summary page count'}
                >
                  {([3, 4, 5] as const).map((cnt) => (
                    <button
                      key={cnt}
                      type="button"
                      onClick={() => onChangePageCount(cnt)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                        pageCount === cnt
                          ? 'bg-white text-[#1E1514] shadow-xs'
                          : 'text-[#261C1A] hover:text-[#1E1514]'
                      }`}
                    >
                      {isBn ? `${toBengaliDigits(cnt)} পৃষ্ঠা` : `${cnt} pages`}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {availablePdfUrl && (
                  <button
                    type="button"
                    onClick={() => setActivePdfUrl(availablePdfUrl)}
                    className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg border border-[#C48617] bg-[#FCF6E8] text-[#6E0D14] hover:bg-[#F7EBD0] transition-colors cursor-pointer"
                  >
                    <FileText className="w-4 h-4 shrink-0" />
                    <span>{isBn ? 'সংরক্ষিত পিডিএফ পড়ুন' : 'Read Saved PDF'}</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onReadExcerpt}
                  className="inline-flex items-center gap-2.5 px-6 py-3 text-sm font-semibold rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 shrink-0" />
                  <span>
                    {isBn
                      ? hasCachedMotherDeck
                        ? 'সংরক্ষিত অংশ ও সারসংক্ষেপ পড়ুন'
                        : 'অংশ ও সারসংক্ষেপ পড়ুন'
                      : hasCachedMotherDeck
                        ? 'Read Saved Excerpt & Summary'
                        : 'Read Excerpt'}
                  </span>
                </button>
                {availablePdfUrl && (
                  <a
                    href={availablePdfUrl}
                    download
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E0D14] hover:underline"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>{isBn ? 'ডাউনলোড পিডিএফ' : 'Download PDF'}</span>
                  </a>
                )}
              </div>
              <p className="text-xs text-[#3A2E2C] max-w-md leading-relaxed">
                {availablePdfUrl
                  ? isBn
                    ? 'সংরক্ষিত পিডিএফ সংস্করণ বিনামূল্যে তৎক্ষণাৎ পড়তে পারবেন।'
                    : 'A pre-saved PDF edition is ready to read instantly with zero generation time.'
                  : isBn
                    ? 'প্রথমে বাংলায় খোলা হবে; ভেতরে গিয়ে ইংরেজিতে পরিবর্তন করা যাবে।'
                    : 'Opens first in English; you can switch to বাংলা inside.'}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Inline Zero-Token PDF Summary Viewer */}
      {activePdfUrl && (
        <section className="rounded-xl bg-white border border-[#E5DDD0] overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-[#E5DDD0] bg-white">
            <div className="flex items-center gap-3 min-w-0">
              <FileText className="w-4 h-4 text-[#6E0D14] shrink-0" />
              <span className="text-sm font-semibold text-[#1E1514] truncate">
                {isBn ? `${book.title} — পিডিএফ সারসংক্ষেপ` : `${book.title} — PDF Summary`}
              </span>
              {storedPdfs?.en && storedPdfs?.bn && (
                <div className="inline-flex items-center p-0.5 rounded-md bg-[#EFE8DC] text-xs">
                  <button
                    type="button"
                    onClick={() => setActivePdfUrl(storedPdfs.en!)}
                    className={`px-2.5 py-1 rounded-sm cursor-pointer ${
                      activePdfUrl === storedPdfs.en ? 'bg-white text-[#6E0D14] font-semibold' : 'text-[#261C1A]'
                    }`}
                  >
                    English
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePdfUrl(storedPdfs.bn!)}
                    className={`px-2.5 py-1 rounded-sm font-bengali-sans cursor-pointer ${
                      activePdfUrl === storedPdfs.bn ? 'bg-white text-[#6E0D14] font-semibold' : 'text-[#261C1A]'
                    }`}
                  >
                    বাংলা
                  </button>
                </div>
              )}
            </div>
            <div className="flex items-center gap-3">
              <a
                href={activePdfUrl}
                download
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#6E0D14] hover:underline"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{isBn ? 'ডাউনলোড' : 'Download'}</span>
              </a>
              <button
                type="button"
                onClick={() => setActivePdfUrl(null)}
                className="p-1 rounded-md text-[#261C1A] hover:text-[#6E0D14] hover:bg-[#EFE8DC] cursor-pointer"
                aria-label={isBn ? 'পিডিএফ বন্ধ করুন' : 'Close PDF viewer'}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          <iframe
            src={activePdfUrl}
            title={`${book.title} PDF summary`}
            className="w-full h-[760px] bg-[#F2EEE7]"
          />
        </section>
      )}

      {/* Related Shelf in Same Genre / Language */}
      {relatedBooks.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-[#E5DDD0] pb-3">
            <h2
              className={`${
                isBn ? 'font-bengali-display' : 'font-display'
              } text-xl sm:text-2xl font-semibold text-[#1E1514]`}
            >
              {isBn ? 'একই ধারার আরও বই' : 'More in this genre'}
            </h2>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-x-5 gap-y-8">
            {relatedBooks.map((item) => {
              const itemBn = item.language === 'bn';
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onSelectRelated(item)}
                  className="group text-left flex flex-col cursor-pointer"
                >
                  <BookCover book={item} size="md" />
                  <p
                    className={`mt-2.5 text-sm font-semibold text-[#1E1514] group-hover:text-[#6E0D14] line-clamp-1 ${
                      itemBn ? 'font-bengali-sans' : ''
                    }`}
                  >
                    {item.title}
                  </p>
                  <p className={`text-xs text-[#261C1A] truncate ${itemBn ? 'font-bengali-sans' : ''}`}>
                    {item.author}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
