import { useState, FormEvent } from 'react';
import { X } from 'lucide-react';
import { BookItem, BookLanguage, GenreId } from '../types';
import { GENRES } from '../data/books';

interface CustomBookModalProps {
  open: boolean;
  onClose: () => void;
  onSubmit: (book: BookItem, outputLanguage: BookLanguage, pageCount: 3 | 4 | 5) => void;
}

export function CustomBookModal({ open, onClose, onSubmit }: CustomBookModalProps) {
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [bookLanguage, setBookLanguage] = useState<BookLanguage>('en');
  const [outputLanguage, setOutputLanguage] = useState<BookLanguage>('en');
  const [genre, setGenre] = useState<GenreId>('self-help');
  const [pageCount, setPageCount] = useState<3 | 4 | 5>(4);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const cleanTitle = title.trim();
    const cleanAuthor = author.trim();
    if (!cleanTitle || !cleanAuthor) {
      setError('Please enter both a book title and author name.');
      return;
    }

    const customBook: BookItem = {
      id: `custom-${cleanTitle.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]+/gi, '-')}-${Date.now()}`,
      title: cleanTitle,
      titleEn: cleanTitle,
      author: cleanAuthor,
      authorEn: cleanAuthor,
      language: bookLanguage,
      genre,
      year: new Date().getFullYear(),
      pages: 280,
      rating: 'Custom',
      defaultPalette: bookLanguage === 'bn' ? 'emerald-marigold' : 'cobalt-saffron',
      tagline: 'Custom visual summary request prepared directly from your library entry.',
      coverBg: bookLanguage === 'bn' ? '#14532D' : '#1E3A8A',
      coverInk: '#F8FAFC',
      coverAccent: '#D97706',
      coverMotif: bookLanguage === 'bn' ? 'lotus' : 'compass',
      isCustom: true,
    };

    setError('');
    setTitle('');
    setAuthor('');
    onSubmit(customBook, outputLanguage, pageCount);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="custom-book-heading"
    >
      <div className="w-full max-w-lg rounded-xl bg-white border border-[#E5DDD0] shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#EAE3D8]">
          <h2 id="custom-book-heading" className="font-display text-xl font-semibold text-[#1E1514]">
            Add a book
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#261C1A] hover:text-[#1E1514] hover:bg-[#F5F1EA] transition-colors cursor-pointer"
            aria-label="Close dialog"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-[#261C1A] leading-relaxed">
            Can’t find a book in the library or public catalog? Enter its title and author in English or Bengali to add it to your shelf, view its details, and prepare a 3–5 page summary.
          </p>

          <div className="space-y-1.5">
            <label htmlFor="custom-title" className="block text-xs font-semibold text-[#1E1514]">
              Book title
            </label>
            <input
              id="custom-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., The 7 Habits of Highly Effective People or শেষের কবিতা"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEC0] bg-white text-[#1E1514] placeholder:text-[#524440] focus:outline-none focus:border-[#6E0D14]"
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="custom-author" className="block text-xs font-semibold text-[#1E1514]">
              Author
            </label>
            <input
              id="custom-author"
              type="text"
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              placeholder="e.g., Stephen Covey or রবীন্দ্রনাথ ঠাকুর"
              className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-[#D8CEC0] bg-white text-[#1E1514] placeholder:text-[#524440] focus:outline-none focus:border-[#6E0D14]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="custom-genre" className="block text-xs font-semibold text-[#1E1514]">
                Genre
              </label>
              <select
                id="custom-genre"
                value={genre}
                onChange={(e) => setGenre(e.target.value as GenreId)}
                className="w-full px-3 py-2.5 text-sm rounded-lg border border-[#D8CEC0] bg-white text-[#1E1514] focus:outline-none focus:border-[#6E0D14]"
              >
                {GENRES.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#1E1514]">Book language</label>
              <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-[#F2EEE7]">
                <button
                  type="button"
                  onClick={() => {
                    setBookLanguage('en');
                    setOutputLanguage('en');
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                    bookLanguage === 'en' ? 'bg-white text-[#1E1514] shadow-xs' : 'text-[#261C1A]'
                  }`}
                >
                  English
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setBookLanguage('bn');
                    setOutputLanguage('bn');
                  }}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors font-bengali-sans cursor-pointer ${
                    bookLanguage === 'bn' ? 'bg-white text-[#1E1514] shadow-xs' : 'text-[#261C1A]'
                  }`}
                >
                  বাংলা
                </button>
              </div>
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#1E1514]">Summary length</label>
            <div className="grid grid-cols-3 gap-1 p-1 rounded-lg bg-[#F2EEE7]">
              {([3, 4, 5] as const).map((cnt) => (
                <button
                  key={cnt}
                  type="button"
                  onClick={() => setPageCount(cnt)}
                  className={`py-1.5 text-xs font-medium rounded-md transition-colors tabular-nums cursor-pointer ${
                    pageCount === cnt ? 'bg-white text-[#1E1514] shadow-xs' : 'text-[#261C1A]'
                  }`}
                >
                  {cnt} pages
                </button>
              ))}
            </div>
          </div>

          {error && <p className="text-xs font-medium text-rose-700">{error}</p>}

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#261C1A] hover:text-[#1E1514] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2.5 text-sm font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors cursor-pointer"
            >
              Prepare summary
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
