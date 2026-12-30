import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookMarked,
  KeyRound,
  LayoutGrid,
  List,
  Loader2,
  Menu,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  BookItem,
  BookLanguage,
  DeckPaletteId,
  GeneratedSummaryDeck,
  GenreId,
} from './types';
import { BOOKS, GENRES, getGenreMeta } from './data/books';
import { BookCover } from './components/BookCover';
import { BookDetailView, StoredPdfEntry } from './components/BookDetailView';
import { SummaryDeckViewer } from './components/SummaryDeckViewer';
import { CustomBookModal } from './components/CustomBookModal';
import { ApiKeysModal } from './components/ApiKeysModal';
import { getSmartRecommendations } from './utils/recommendations';

type LanguageFilter = 'all' | BookLanguage;
type SourceFilter = 'all' | 'curated' | 'catalog';
type EraFilter = 'all' | 'modern' | '20th' | 'classic';
interface FacetCounts {
  total: number;
  en: number;
  bn: number;
  curated: number;
  catalog: number;
  byGenre: Record<GenreId, number>;
  byEra: { modern: number; century20: number; classic: number };
}

type AppTab = 'library' | 'genres' | 'saved' | 'manual' | 'about';
type BookStage = 'details' | 'summary';
type SearchScope = 'all' | 'title' | 'author' | 'bn' | 'en';
type SortOption = 'featured' | 'newest' | 'oldest' | 'title-asc' | 'bengali-first';
type CatalogLayout = 'grid' | 'list';

const LOGO_SRC = '/assets/aistudio/file_000000001bd09211918c4d32084e080c_dc0b5070.png';
const GENRE_ICON_SRC = '/assets/aistudio/image_e362b952.png';
const CACHE_STORAGE_KEY = 'svadhya_decks_cache_v3';
const SAVED_STORAGE_KEY = 'svadhya_saved_v3';
const CUSTOM_BOOKS_KEY = 'svadhya_custom_books_v1';
const GROQ_KEY_STORAGE = 'svadhya_groq_api_key_v1';
const GEMINI_KEY_STORAGE = 'svadhya_gemini_api_key_v1';
const PAGE_STEP = 24;

function buildDeckCacheKey(bookId: string, pageCount: 3 | 4 | 5, language: BookLanguage) {
  return `${bookId}::${pageCount}::${language}`;
}

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function BrandOrnament() {
  return (
    <div className="flex items-center gap-3 w-40" aria-hidden="true">
      <span className="h-px flex-1 bg-gradient-to-r from-transparent to-[#C48617]" />
      <svg viewBox="0 0 16 16" className="w-3.5 h-3.5 text-[#C48617] shrink-0" fill="currentColor">
        <path d="M8 0 L9.8 6.2 L16 8 L9.8 9.8 L8 16 L6.2 9.8 L0 8 L6.2 6.2 Z" />
      </svg>
      <span className="h-px flex-1 bg-gradient-to-l from-transparent to-[#C48617]" />
    </div>
  );
}

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('library');
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('all');
  const [sourceFilter, setSourceFilter] = useState<SourceFilter>('all');
  const [genreFilter, setGenreFilter] = useState<'all' | GenreId>('all');
  const [eraFilter, setEraFilter] = useState<EraFilter>('all');
  const [searchScope, setSearchScope] = useState<SearchScope>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortOption, setSortOption] = useState<SortOption>('featured');
  const [catalogLayout, setCatalogLayout] = useState<CatalogLayout>('grid');
  const [visibleLimit, setVisibleLimit] = useState(PAGE_STEP);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [genreMenuOpen, setGenreMenuOpen] = useState(false);

  // Live public catalog (Open Library + Gutendex)
  const [catalogBooks, setCatalogBooks] = useState<BookItem[]>([]);
  const [isCatalogLoading, setIsCatalogLoading] = useState(true);
  const [catalogError, setCatalogError] = useState<string | null>(null);
  const [storedPdfsByBookId, setStoredPdfsByBookId] = useState<Record<string, StoredPdfEntry>>({});

  // Live cross-catalog search results
  const [remoteSearchResults, setRemoteSearchResults] = useState<BookItem[]>([]);
  const [isRemoteSearching, setIsRemoteSearching] = useState(false);

  // Custom books created by user
  const [customBooks, setCustomBooks] = useState<BookItem[]>(() =>
    loadJsonStorage<BookItem[]>(CUSTOM_BOOKS_KEY, [])
  );

  // Cached single-language decks keyed by bookId::pageCount::lang
  const [deckCache, setDeckCache] = useState<Record<string, GeneratedSummaryDeck>>(() =>
    loadJsonStorage<Record<string, GeneratedSummaryDeck>>(CACHE_STORAGE_KEY, {})
  );

  // Explicitly bookmarked / saved deck keys
  const [savedKeys, setSavedKeys] = useState<string[]>(() =>
    loadJsonStorage<string[]>(SAVED_STORAGE_KEY, [])
  );

  // Active book details & reader state
  const [selectedBook, setSelectedBook] = useState<BookItem | null>(null);
  const [bookStage, setBookStage] = useState<BookStage>('details');
  const [summaryLanguage, setSummaryLanguage] = useState<BookLanguage>('en');
  const [pageCount, setPageCount] = useState<3 | 4 | 5>(4);
  const [paletteId, setPaletteId] = useState<DeckPaletteId>('svadhya-royal');
  const [activeDeck, setActiveDeck] = useState<GeneratedSummaryDeck | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [genError, setGenError] = useState<string | null>(null);

  const [isCustomModalOpen, setIsCustomModalOpen] = useState(false);
  const [isApiKeysModalOpen, setIsApiKeysModalOpen] = useState(false);
  const [groqApiKey, setGroqApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GROQ_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [geminiApiKey, setGeminiApiKey] = useState<string>(() => {
    try {
      return localStorage.getItem(GEMINI_KEY_STORAGE) || '';
    } catch {
      return '';
    }
  });
  const [hasServerFallback, setHasServerFallback] = useState(false);

  // Fetch live public catalog on mount
  useEffect(() => {
    let cancelled = false;
    async function loadCatalog() {
      setIsCatalogLoading(true);
      setCatalogError(null);
      try {
        const res = await fetch('/api/catalog');
        const payload = await res.json();
        if (!res.ok) {
          throw new Error(payload?.error || 'Could not load public catalog.');
        }
        if (!cancelled && Array.isArray(payload.books)) {
          setCatalogBooks(payload.books);
        }
      } catch (err: unknown) {
        if (!cancelled) {
          setCatalogError(
            err instanceof Error
              ? err.message
              : 'Public catalog is temporarily unavailable.'
          );
        }
      } finally {
        if (!cancelled) setIsCatalogLoading(false);
      }
    }
    void loadCatalog();
    fetch('/api/stored-pdfs')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data?.byBookId) {
          setStoredPdfsByBookId(data.byBookId);
        }
      })
      .catch(() => {
        // Silent fallback when no stored PDFs exist
      });
    fetch('/api/ai-status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (!cancelled && data) {
          setHasServerFallback(Boolean(data.hasServerGroq || data.hasServerGemini));
        }
      })
      .catch(() => {
        // Ignore if status endpoint is unreachable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Debounced live search across Open Library + Gutendex
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setRemoteSearchResults([]);
      setIsRemoteSearching(false);
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setIsRemoteSearching(true);
      try {
        const scopedQuery =
          searchScope === 'author'
            ? `author:${q}`
            : searchScope === 'title'
              ? `title:${q}`
              : q;
        const res = await fetch(`/api/search-books?q=${encodeURIComponent(scopedQuery)}`, {
          signal: controller.signal,
        });
        if (!res.ok) {
          setRemoteSearchResults([]);
          return;
        }
        const data = await res.json();
        if (Array.isArray(data.results)) {
          setRemoteSearchResults(data.results);
        }
      } catch (err: unknown) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          setRemoteSearchResults([]);
        }
      } finally {
        setIsRemoteSearching(false);
      }
    }, 360);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery, searchScope]);

  // Reset pagination when filters/sort change
  useEffect(() => {
    setVisibleLimit(PAGE_STEP);
  }, [languageFilter, sourceFilter, genreFilter, eraFilter, searchQuery, sortOption, searchScope]);

  const curatedBooks = useMemo<BookItem[]>(
    () => [
      ...customBooks.map((b) => ({ ...b, source: b.source || ('custom' as const) })),
      ...BOOKS.map((b) => ({ ...b, source: 'curated' as const })),
    ],
    [customBooks]
  );

  const allBooks = useMemo(() => [...curatedBooks, ...catalogBooks], [curatedBooks, catalogBooks]);

  // Persist caches
  useEffect(() => {
    try {
      localStorage.setItem(CACHE_STORAGE_KEY, JSON.stringify(deckCache));
    } catch {
      // Ignore storage quota issues
    }
  }, [deckCache]);

  useEffect(() => {
    try {
      localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(savedKeys));
    } catch {
      // Ignore storage quota issues
    }
  }, [savedKeys]);

  useEffect(() => {
    try {
      localStorage.setItem(CUSTOM_BOOKS_KEY, JSON.stringify(customBooks));
    } catch {
      // Ignore storage quota issues
    }
  }, [customBooks]);

  const facetCounts = useMemo<FacetCounts>(() => {
    const byGenre: Record<GenreId, number> = {
      'self-help': 0,
      fiction: 0,
      'history-philosophy': 0,
      'business-finance': 0,
      'science-psychology': 0,
      'poetry-essays': 0,
    };
    let en = 0;
    let bn = 0;
    let curated = 0;
    let catalog = 0;
    let modern = 0;
    let century20 = 0;
    let classic = 0;

    for (const b of allBooks) {
      if (b.language === 'bn') bn += 1;
      else en += 1;

      if (b.source === 'gutenberg' || b.source === 'openlibrary') catalog += 1;
      else curated += 1;

      if (byGenre[b.genre] !== undefined) byGenre[b.genre] += 1;

      if (b.year >= 2000) modern += 1;
      else if (b.year >= 1900) century20 += 1;
      else classic += 1;
    }

    return {
      total: allBooks.length,
      en,
      bn,
      curated,
      catalog,
      byGenre,
      byEra: { modern, century20, classic },
    };
  }, [allBooks]);

  const localFilteredBooks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const filtered = allBooks.filter((book) => {
      if (languageFilter !== 'all' && book.language !== languageFilter) return false;
      if (searchScope === 'bn' && book.language !== 'bn') return false;
      if (searchScope === 'en' && book.language !== 'en') return false;
      if (
        sourceFilter === 'curated' &&
        (book.source === 'gutenberg' || book.source === 'openlibrary')
      ) {
        return false;
      }
      if (
        sourceFilter === 'catalog' &&
        book.source !== 'gutenberg' &&
        book.source !== 'openlibrary'
      ) {
        return false;
      }
      if (genreFilter !== 'all' && book.genre !== genreFilter) return false;
      if (eraFilter === 'modern' && book.year < 2000) return false;
      if (eraFilter === '20th' && (book.year < 1900 || book.year >= 2000)) return false;
      if (eraFilter === 'classic' && book.year >= 1900) return false;

      if (!q) return true;
      if (searchScope === 'title') {
        return (
          book.title.toLowerCase().includes(q) || book.titleEn.toLowerCase().includes(q)
        );
      }
      if (searchScope === 'author') {
        return (
          book.author.toLowerCase().includes(q) || book.authorEn.toLowerCase().includes(q)
        );
      }
      return (
        book.title.toLowerCase().includes(q) ||
        book.titleEn.toLowerCase().includes(q) ||
        book.author.toLowerCase().includes(q) ||
        book.authorEn.toLowerCase().includes(q) ||
        getGenreMeta(book.genre).label.toLowerCase().includes(q)
      );
    });

    const sorted = [...filtered];
    if (sortOption === 'newest') {
      sorted.sort((a, b) => b.year - a.year);
    } else if (sortOption === 'oldest') {
      sorted.sort((a, b) => a.year - b.year);
    } else if (sortOption === 'title-asc') {
      sorted.sort((a, b) => a.titleEn.localeCompare(b.titleEn));
    } else if (sortOption === 'bengali-first') {
      sorted.sort((a, b) => {
        if (a.language === b.language) return 0;
        return a.language === 'bn' ? -1 : 1;
      });
    }
    return sorted;
  }, [allBooks, languageFilter, sourceFilter, genreFilter, eraFilter, searchScope, searchQuery, sortOption]);

  const uniqueRemoteResults = useMemo(() => {
    if (searchQuery.trim().length < 2) return [];
    const localIds = new Set(localFilteredBooks.map((b) => b.id));
    const localTitles = new Set(
      localFilteredBooks.map((b) => b.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, ''))
    );

    return remoteSearchResults.filter((item) => {
      if (localIds.has(item.id)) return false;
      if (languageFilter !== 'all' && item.language !== languageFilter) return false;
      if (searchScope === 'bn' && item.language !== 'bn') return false;
      if (searchScope === 'en' && item.language !== 'en') return false;
      if (genreFilter !== 'all' && item.genre !== genreFilter) return false;
      const norm = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, '');
      return !localTitles.has(norm);
    });
  }, [remoteSearchResults, localFilteredBooks, languageFilter, searchScope, genreFilter, searchQuery]);

  const hasActiveFilters =
    languageFilter !== 'all' ||
    sourceFilter !== 'all' ||
    genreFilter !== 'all' ||
    eraFilter !== 'all' ||
    searchQuery.trim().length > 0 ||
    searchScope !== 'all';

  const showBookstoreRails = !hasActiveFilters && sortOption === 'featured';

  const notFoundState =
    searchQuery.trim().length >= 2 &&
    !isRemoteSearching &&
    localFilteredBooks.length === 0 &&
    uniqueRemoteResults.length === 0;

  const recommendations = useMemo(() => {
    if (!notFoundState) return null;
    return getSmartRecommendations(searchQuery, allBooks, 6);
  }, [notFoundState, searchQuery, allBooks]);

  const featuredTrio = useMemo(() => {
    const pickIds = ['pather-panchali', 'atomic-habits', 'gitanjali'];
    return pickIds
      .map((id) => curatedBooks.find((b) => b.id === id))
      .filter((b): b is BookItem => Boolean(b));
  }, [curatedBooks]);

  const bengaliRail = useMemo(
    () => curatedBooks.filter((b) => b.language === 'bn').slice(0, 6),
    [curatedBooks]
  );

  const englishRail = useMemo(
    () => curatedBooks.filter((b) => b.language === 'en').slice(0, 6),
    [curatedBooks]
  );

  const savedDecksList = useMemo(() => {
    return savedKeys
      .map((key) => {
        const deck = deckCache[key];
        if (!deck) return null;
        const book =
          allBooks.find((b) => b.id === deck.bookId) ||
          remoteSearchResults.find((b) => b.id === deck.bookId);
        return { key, deck, book };
      })
      .filter(
        (entry): entry is { key: string; deck: GeneratedSummaryDeck; book: BookItem | undefined } =>
          Boolean(entry)
      );
  }, [savedKeys, deckCache, allBooks, remoteSearchResults]);

  function clearAllFilters() {
    setLanguageFilter('all');
    setSourceFilter('all');
    setGenreFilter('all');
    setEraFilter('all');
    setSearchScope('all');
    setSearchQuery('');
    setSortOption('featured');
  }

  async function requestSummaryDeck(
    book: BookItem,
    language: BookLanguage,
    count: 3 | 4 | 5,
    chosenPalette: DeckPaletteId,
    forceRefresh = false
  ) {
    const key = buildDeckCacheKey(book.id, count, language);
    if (!forceRefresh && deckCache[key]) {
      setActiveDeck({ ...deckCache[key], paletteId: chosenPalette });
      setGenError(null);
      setIsGenerating(false);
      return;
    }

    setIsGenerating(true);
    setGenError(null);
    setActiveDeck(null);

    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 60000);

    try {
      const response = await fetch('/api/generate-summary', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          title: book.title,
          author: book.author,
          genre: getGenreMeta(book.genre).label,
          bookLanguage: book.language,
          outputLanguage: language,
          pageCount: count,
          year: book.year,
          synopsis: book.tagline,
          groqApiKey: groqApiKey || undefined,
          geminiApiKey: geminiApiKey || undefined,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error || 'Unable to generate summary right now.');
      }

      if (!payload?.deck?.pages?.length) {
        throw new Error('The summary came back incomplete. Please try again.');
      }

      const nowIso = new Date().toISOString();
      const deck: GeneratedSummaryDeck = {
        id: `${key}::${Date.now()}`,
        bookId: book.id,
        bookTitle: book.title,
        bookAuthor: book.author,
        bookLanguage: book.language,
        outputLanguage: language,
        genre: book.genre,
        pageCount: count,
        paletteId: chosenPalette,
        readingTime: payload.deck.readingTime,
        coreThesis: payload.deck.coreThesis,
        editorialNote: payload.deck.editorialNote,
        generatedAt: nowIso,
        pages: payload.deck.pages,
      };

      setDeckCache((prev) => ({ ...prev, [key]: deck }));
      setActiveDeck(deck);
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') {
        setGenError(
          language === 'bn'
            ? 'অনুরোধটি সম্পন্ন হতে বেশি সময় লাগছে। অনুগ্রহ করে আবার চেষ্টা করুন।'
            : 'The summary request took too long. Please try again.'
        );
      } else {
        setGenError(
          err instanceof Error ? err.message : 'Something went wrong while preparing the summary.'
        );
      }
    } finally {
      window.clearTimeout(timeoutId);
      setIsGenerating(false);
    }
  }

  function handleOpenBook(book: BookItem, preferredPages?: 3 | 4 | 5) {
    const pages = preferredPages || pageCount;
    const motherLang: BookLanguage = book.language === 'bn' ? 'bn' : 'en';

    if (
      (book.source === 'openlibrary' || book.source === 'gutenberg') &&
      !catalogBooks.some((g) => g.id === book.id) &&
      !customBooks.some((c) => c.id === book.id)
    ) {
      setCustomBooks((prev) => [book, ...prev]);
    }

    setSelectedBook(book);
    setBookStage('details');
    setSummaryLanguage(motherLang);
    setPageCount(pages);
    setPaletteId('svadhya-royal');
    setActiveDeck(null);
    setGenError(null);
    setIsGenerating(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function handleReadExcerpt(book: BookItem, targetLang?: BookLanguage, targetPages?: 3 | 4 | 5) {
    const lang: BookLanguage = targetLang || book.language;
    const pages = targetPages || pageCount;
    setSummaryLanguage(lang);
    setPageCount(pages);
    setBookStage('summary');
    window.scrollTo({ top: 0, behavior: 'smooth' });
    void requestSummaryDeck(book, lang, pages, paletteId, false);
  }

  function handleCustomBookSubmit(customBook: BookItem, _openLang: BookLanguage, pages: 3 | 4 | 5) {
    setCustomBooks((prev) => [customBook, ...prev]);
    setIsCustomModalOpen(false);
    handleOpenBook(customBook, pages);
  }

  function handleToggleSave() {
    if (!selectedBook || !activeDeck) return;
    const key = buildDeckCacheKey(selectedBook.id, pageCount, activeDeck.outputLanguage);
    setSavedKeys((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [key, ...prev]
    );
  }

  function handleRemoveSaved(key: string) {
    setSavedKeys((prev) => prev.filter((k) => k !== key));
  }

  function handleChangePalette(nextPalette: DeckPaletteId) {
    setPaletteId(nextPalette);
    if (selectedBook && activeDeck) {
      const key = buildDeckCacheKey(selectedBook.id, pageCount, activeDeck.outputLanguage);
      const updated: GeneratedSummaryDeck = {
        ...activeDeck,
        paletteId: nextPalette,
      };
      setActiveDeck(updated);
      setDeckCache((prev) => ({ ...prev, [key]: updated }));
    }
  }

  function handleSearchFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (activeTab !== 'library' || selectedBook) {
      setSelectedBook(null);
      setActiveTab('library');
    }
    const el = document.getElementById('bookstore-catalog');
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  const activeCacheKey = selectedBook
    ? buildDeckCacheKey(selectedBook.id, pageCount, summaryLanguage)
    : '';
  const isCurrentSaved = Boolean(activeCacheKey && savedKeys.includes(activeCacheKey));
  const cachedLanguagesForSelected: BookLanguage[] = selectedBook
    ? (['en', 'bn'] as const).filter((lng) =>
        Boolean(deckCache[buildDeckCacheKey(selectedBook.id, pageCount, lng)])
      )
    : [];
  const relatedBooksForSelected = useMemo(() => {
    if (!selectedBook) return [];
    const sameGenreAndLang = allBooks.filter(
      (b) => b.id !== selectedBook.id && b.genre === selectedBook.genre && b.language === selectedBook.language
    );
    const sameGenreOther = allBooks.filter(
      (b) => b.id !== selectedBook.id && b.genre === selectedBook.genre && b.language !== selectedBook.language
    );
    return [...sameGenreAndLang, ...sameGenreOther].slice(0, 6);
  }, [selectedBook, allBooks]);
  const shownLocalBooks = localFilteredBooks.slice(0, visibleLimit);

  function renderBookCard(book: BookItem) {
    const isBn = book.language === 'bn';
    const hasCachedDeck = Object.keys(deckCache).some((k) => k.startsWith(`${book.id}::`));
    const hasStoredPdf = Boolean(storedPdfsByBookId[book.id]);
    const genreLabel = getGenreMeta(book.genre).label;

    return (
      <button
        key={book.id}
        type="button"
        onClick={() => handleOpenBook(book)}
        className="group text-left flex flex-col focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E0D14] focus-visible:ring-offset-4 rounded-[4px] cursor-pointer"
      >
        <BookCover book={book} size="md" />
        <div className="mt-3 space-y-1 min-w-0 w-full">
          <h3
            className={`text-sm font-semibold text-[#1E1514] group-hover:text-[#6E0D14] transition-colors line-clamp-1 ${
              isBn ? 'font-bengali-sans' : ''
            }`}
          >
            {book.title}
          </h3>
          <p className={`text-xs text-[#261C1A] truncate ${isBn ? 'font-bengali-sans' : ''}`}>
            {book.author}
          </p>
          <p className="text-[11px] text-[#3D312E] tabular-nums truncate">
            {isBn ? 'বাংলা' : 'English'}
            <span className="mx-1.5" aria-hidden="true">·</span>
            {genreLabel.split(' ')[0]}
            {(hasStoredPdf || hasCachedDeck) && (
              <>
                <span className="mx-1.5" aria-hidden="true">·</span>
                <span className="text-[#96620C] font-medium">
                  {hasStoredPdf ? 'PDF' : 'Saved'}
                </span>
              </>
            )}
          </p>
        </div>
      </button>
    );
  }

  function renderBookListRow(book: BookItem) {
    const isBn = book.language === 'bn';
    const genreMeta = getGenreMeta(book.genre);
    return (
      <div
        key={book.id}
        className="rounded-xl bg-white border border-[#E5DDD0] p-4 sm:p-5 flex gap-4 sm:gap-6 items-start hover:border-[#C48617]/70 transition-colors"
      >
        <button
          type="button"
          onClick={() => handleOpenBook(book)}
          className="w-[76px] sm:w-[92px] shrink-0 group cursor-pointer"
        >
          <BookCover book={book} size="sm" />
        </button>

        <div className="flex-1 min-w-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <button
              type="button"
              onClick={() => handleOpenBook(book)}
              className={`text-left text-base sm:text-lg font-semibold text-[#1E1514] hover:text-[#6E0D14] transition-colors line-clamp-1 cursor-pointer ${
                isBn ? 'font-bengali-display' : 'font-display'
              }`}
            >
              {book.title}
            </button>
            <p className={`text-sm text-[#261C1A] ${isBn ? 'font-bengali-sans' : ''}`}>
              {book.author}
              <span className="mx-2 text-[#D4C7B4]" aria-hidden="true">·</span>
              <span className="text-xs text-[#3D312E] tabular-nums">
                {isBn ? 'বাংলা' : 'English'} · {genreMeta.label} · {book.year > 0 ? book.year : 'Classic'}
              </span>
            </p>
            <p
              className={`text-xs sm:text-sm text-[#261C1A] line-clamp-2 max-w-2xl leading-relaxed ${
                isBn ? 'font-bengali-sans' : ''
              }`}
            >
              {book.tagline}
            </p>
          </div>

          <button
            type="button"
            onClick={() => handleOpenBook(book)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium rounded-lg border border-[#6E0D14] text-[#6E0D14] hover:bg-[#6E0D14] hover:text-white transition-colors whitespace-nowrap shrink-0 self-start sm:self-center cursor-pointer"
          >
            <span>{isBn ? 'বিবরণ দেখুন' : 'View details'}</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    );
  }

  const activeFilterTokens: Array<{ label: string; onRemove: () => void }> = [];
  if (languageFilter !== 'all') {
    activeFilterTokens.push({
      label: languageFilter === 'bn' ? 'Language: বাংলা' : 'Language: English',
      onRemove: () => setLanguageFilter('all'),
    });
  }
  if (genreFilter !== 'all') {
    activeFilterTokens.push({
      label: `Genre: ${getGenreMeta(genreFilter).label}`,
      onRemove: () => setGenreFilter('all'),
    });
  }
  if (sourceFilter !== 'all') {
    activeFilterTokens.push({
      label: sourceFilter === 'curated' ? 'Curated only' : 'Public catalog only',
      onRemove: () => setSourceFilter('all'),
    });
  }
  if (eraFilter !== 'all') {
    activeFilterTokens.push({
      label:
        eraFilter === 'modern'
          ? 'Era: 2000+'
          : eraFilter === '20th'
            ? 'Era: 1900–1999'
            : 'Era: Classics (<1900)',
      onRemove: () => setEraFilter('all'),
    });
  }
  if (searchScope !== 'all') {
    activeFilterTokens.push({
      label: `Scope: ${searchScope}`,
      onRemove: () => setSearchScope('all'),
    });
  }

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1E1514]">
      {/* Prominent White Top Header so Svādhyā logo & wordmark blend seamlessly and read crisply */}
      <header className="no-print sticky top-0 z-40 bg-white border-b border-[#E5DDD0]">
        <div className="h-[2px] w-full bg-gradient-to-r from-[#6E0D14] via-[#C48617] to-[#6E0D14]" aria-hidden="true" />
        <div className="max-w-[1360px] mx-auto px-5 sm:px-8 h-[104px] sm:h-[124px] flex items-center justify-between gap-6 lg:gap-8">
          {/* Zone 1 (Left): Prominent Svādhyā Logo + Wordmark */}
          <button
            type="button"
            onClick={() => {
              setSelectedBook(null);
              setActiveTab('library');
            }}
            className="flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6E0D14] rounded-md cursor-pointer"
            aria-label="Svādhyā — Home"
          >
            <img
              src={LOGO_SRC}
              alt="Svādhyā — Beyond Reading. Into Self-Discovery."
              className="h-[84px] sm:h-[108px] w-auto object-contain select-none mix-blend-multiply"
            />
          </button>

          {/* Zone 2 (Center): Clean single-line navigation links */}
          <nav className="hidden md:flex items-center gap-6 lg:gap-8 text-lg lg:text-[19px] font-semibold text-[#1E1514]" aria-label="Primary">
            {(
              [
                { id: 'library', label: 'Library' },
                { id: 'genres', label: 'Genres' },
                {
                  id: 'saved',
                  label: `Saved${savedDecksList.length > 0 ? ` (${savedDecksList.length})` : ''}`,
                },
                { id: 'manual', label: 'User Manual' },
                { id: 'about', label: 'About' },
              ] as const
            ).map((item) => {
              const active = !selectedBook && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedBook(null);
                    setActiveTab(item.id);
                  }}
                  className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#6E0D14] border-[#C48617] font-bold'
                      : 'border-transparent hover:text-[#6E0D14] hover:border-[#E5DDD0]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3 (Right): Primary actions + collapsible menu toggle (mobile) */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsApiKeysModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center gap-2 px-4 sm:px-5 py-2.5 text-sm sm:text-base font-medium rounded-lg border border-[#D4C7B4] bg-white text-[#1E1514] hover:border-[#6E0D14] hover:text-[#6E0D14] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Set your Groq or Gemini API key"
            >
              <KeyRound className="w-4 h-4 text-[#96620C]" />
              <span>AI Keys</span>
              {(groqApiKey || geminiApiKey) && (
                <span className="w-2 h-2 rounded-full bg-[#065F46]" aria-hidden="true" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCustomModalOpen(true);
              }}
              className="hidden sm:inline-flex items-center px-5 sm:px-6 py-2.5 text-sm sm:text-base font-medium text-white bg-[#6E0D14] rounded-lg hover:bg-[#52080D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Add a book
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((open) => !open)}
              className="md:hidden inline-flex items-center justify-center p-2 rounded-lg border border-[#E5DDD0] bg-white text-[#1E1514] hover:border-[#6E0D14] hover:text-[#6E0D14] transition-colors cursor-pointer"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>

        {/* Collapsible mobile navigation menu (no horizontal scrollbar) */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#E5DDD0] bg-white px-5 py-3 space-y-1 shadow-sm"
            aria-label="Mobile navigation"
          >
            {(
              [
                { id: 'library', label: 'Library' },
                { id: 'genres', label: 'Genres' },
                {
                  id: 'saved',
                  label: `Saved${savedDecksList.length > 0 ? ` (${savedDecksList.length})` : ''}`,
                },
                { id: 'manual', label: 'User Manual' },
                { id: 'about', label: 'About' },
              ] as const
            ).map((item) => {
              const active = !selectedBook && activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    setSelectedBook(null);
                    setActiveTab(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-2.5 rounded-lg text-base font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#F9F0F0] text-[#6E0D14] font-semibold'
                      : 'text-[#2D2422] hover:bg-[#F7F4EE]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsApiKeysModalOpen(true);
              }}
              className="sm:hidden w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1E1514] hover:bg-[#F7F4EE] transition-colors cursor-pointer flex items-center gap-2"
            >
              <KeyRound className="w-4 h-4 text-[#96620C]" />
              <span>AI Keys</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                setIsCustomModalOpen(true);
              }}
              className="sm:hidden w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-[#1E1514] hover:bg-[#F7F4EE] transition-colors cursor-pointer"
            >
              Add a book
            </button>
          </nav>
        )}
      </header>

      {/* Bookstore Search & Quick Category Bar */}
      {!selectedBook && activeTab === 'library' && (
        <div className="no-print bg-white border-b border-[#E5DDD0]">
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-4 space-y-3">
            <form
              onSubmit={handleSearchFormSubmit}
              className="flex flex-col sm:flex-row items-stretch rounded-lg border border-[#D4C7B4] focus-within:border-[#6E0D14] bg-white overflow-hidden shadow-[0_1px_2px_rgba(30,21,20,0.04)]"
            >
              <label htmlFor="search-scope" className="sr-only">
                Search scope
              </label>
              <select
                id="search-scope"
                value={searchScope}
                onChange={(e) => setSearchScope(e.target.value as SearchScope)}
                className="px-3.5 py-2.5 text-xs sm:text-sm font-medium text-[#1E1514] bg-[#F6F2EB] border-b sm:border-b-0 sm:border-r border-[#E5DDD0] focus:outline-none cursor-pointer shrink-0"
              >
                <option value="all">All books</option>
                <option value="title">Title</option>
                <option value="author">Author</option>
                <option value="bn">Bengali (বাংলা)</option>
                <option value="en">English</option>
              </select>

              <div className="relative flex-1 flex items-center">
                <Search className="w-4 h-4 text-[#3D312E] ml-3.5 shrink-0 pointer-events-none" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search by book title, author, or category across curated shelf and public catalogs..."
                  aria-label="Search books"
                  className="w-full px-3 py-2.5 text-sm text-[#1E1514] placeholder:text-[#524440] bg-white focus:outline-none"
                />
                {isRemoteSearching ? (
                  <Loader2 className="w-4 h-4 text-[#6E0D14] animate-spin mr-3 shrink-0" />
                ) : searchQuery ? (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="mr-3 text-[#3D312E] hover:text-[#6E0D14] cursor-pointer shrink-0"
                    aria-label="Clear search"
                  >
                    <X className="w-4 h-4" />
                  </button>
                ) : null}
              </div>

              <button
                type="submit"
                className="px-6 py-2.5 text-sm font-medium bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Search
              </button>
            </form>

            {/* Structured Shelf Switcher + Genre Filter Icon Dropdown on ONE line across all widths */}
            <div className="flex items-center justify-between gap-2 pt-0.5 flex-nowrap">
              <div
                className="inline-flex items-center p-1 rounded-lg bg-[#F4F2EE] border border-[#E5DDD0] min-w-0 flex-1 sm:flex-none"
                role="group"
                aria-label="Filter library shelf"
              >
                <button
                  type="button"
                  onClick={clearAllFilters}
                  className={`flex-1 sm:flex-none px-2 sm:px-3.5 py-1.5 rounded-md text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                    languageFilter === 'all' && genreFilter === 'all'
                      ? 'bg-white text-[#6E0D14] font-semibold shadow-xs'
                      : 'text-[#261C1A] hover:text-[#1E1514]'
                  }`}
                >
                  All<span className="opacity-75 ml-1">({facetCounts.total})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguageFilter('en');
                    setGenreFilter('all');
                  }}
                  className={`flex-1 sm:flex-none px-2 sm:px-3.5 py-1.5 rounded-md text-xs font-medium tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                    languageFilter === 'en' && genreFilter === 'all'
                      ? 'bg-white text-[#6E0D14] font-semibold shadow-xs'
                      : 'text-[#261C1A] hover:text-[#1E1514]'
                  }`}
                >
                  English<span className="opacity-75 ml-1 hidden sm:inline">({facetCounts.en})</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLanguageFilter('bn');
                    setGenreFilter('all');
                  }}
                  className={`flex-1 sm:flex-none px-2 sm:px-3.5 py-1.5 rounded-md text-xs font-medium font-bengali-sans tabular-nums whitespace-nowrap transition-colors cursor-pointer ${
                    languageFilter === 'bn' && genreFilter === 'all'
                      ? 'bg-white text-[#6E0D14] font-semibold shadow-xs'
                      : 'text-[#261C1A] hover:text-[#1E1514]'
                  }`}
                >
                  বাংলা<span className="opacity-75 ml-1 hidden sm:inline">({facetCounts.bn})</span>
                </button>
              </div>

              {/* Unified Filter Icon Button (Genre, Source, Era) right beside languages */}
              <div className="relative shrink-0 sm:mr-auto sm:ml-2.5">
                <button
                  type="button"
                  onClick={() => setGenreMenuOpen((open) => !open)}
                  aria-label="Filter by genre, collection, or era"
                  aria-expanded={genreMenuOpen}
                  aria-haspopup="menu"
                  title={
                    genreFilter === 'all'
                      ? 'Filters'
                      : `Genre: ${getGenreMeta(genreFilter).label}`
                  }
                  className={`inline-flex items-center justify-center gap-1.5 h-[36px] min-w-[38px] px-2 sm:px-3 rounded-lg border transition-colors cursor-pointer shrink-0 ${
                    genreFilter !== 'all' || sourceFilter !== 'all' || eraFilter !== 'all' || genreMenuOpen
                      ? 'border-[#6E0D14] bg-[#F9F0F0] text-[#6E0D14]'
                      : 'border-[#E5DDD0] bg-white text-[#1E1514] hover:border-[#6E0D14]/60'
                  }`}
                >
                  <span className="w-5 h-5 inline-flex items-center justify-center overflow-hidden shrink-0">
                    <img
                      src={GENRE_ICON_SRC}
                      alt=""
                      aria-hidden="true"
                      className="w-7 h-7 max-w-none object-contain mix-blend-multiply"
                    />
                  </span>
                  <span className="hidden sm:inline text-xs font-medium whitespace-nowrap">
                    {genreFilter === 'all' ? 'Filter' : getGenreMeta(genreFilter).label}
                  </span>
                </button>

                {genreMenuOpen && (
                  <>
                    <button
                      type="button"
                      aria-label="Close filter menu"
                      onClick={() => setGenreMenuOpen(false)}
                      className="fixed inset-0 z-20 cursor-default"
                    />
                    <div
                      role="menu"
                      className="absolute right-0 sm:left-0 sm:right-auto mt-2 w-72 max-h-[75vh] overflow-y-auto rounded-xl bg-white border border-[#E5DDD0] shadow-lg p-3 z-30 space-y-3"
                    >
                      <div className="space-y-1">
                        <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#3D312E]">
                          Genre
                        </p>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setGenreFilter('all');
                            setGenreMenuOpen(false);
                          }}
                          className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                            genreFilter === 'all'
                              ? 'bg-[#F9F0F0] text-[#6E0D14] font-semibold'
                              : 'text-[#1E1514] hover:bg-[#F7F4EE]'
                          }`}
                        >
                          <span>All genres</span>
                          <span className="tabular-nums opacity-75">{facetCounts.total}</span>
                        </button>
                        {GENRES.map((g) => (
                          <button
                            key={g.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setGenreFilter(g.id);
                              setGenreMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              genreFilter === g.id
                                ? 'bg-[#F9F0F0] text-[#6E0D14] font-semibold'
                                : 'text-[#1E1514] hover:bg-[#F7F4EE]'
                            }`}
                          >
                            <span>{g.label}</span>
                            <span className="tabular-nums opacity-75">{facetCounts.byGenre[g.id]}</span>
                          </button>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[#EFE8DC] space-y-1">
                        <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#3D312E]">
                          Collection
                        </p>
                        {(
                          [
                            { id: 'all', label: 'All collections', count: facetCounts.total },
                            { id: 'curated', label: 'Curated shelf', count: facetCounts.curated },
                            { id: 'catalog', label: 'Public catalog', count: facetCounts.catalog },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setSourceFilter(opt.id);
                              setGenreMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              sourceFilter === opt.id
                                ? 'bg-[#F9F0F0] text-[#6E0D14] font-semibold'
                                : 'text-[#1E1514] hover:bg-[#F7F4EE]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="tabular-nums opacity-75">{opt.count}</span>
                          </button>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-[#EFE8DC] space-y-1">
                        <p className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-wider text-[#3D312E]">
                          Era
                        </p>
                        {(
                          [
                            { id: 'all', label: 'Any era', count: facetCounts.total },
                            { id: 'modern', label: '2000 & newer', count: facetCounts.byEra.modern },
                            { id: '20th', label: '1900–1999', count: facetCounts.byEra.century20 },
                            { id: 'classic', label: 'Classics (<1900)', count: facetCounts.byEra.classic },
                          ] as const
                        ).map((opt) => (
                          <button
                            key={opt.id}
                            type="button"
                            role="menuitem"
                            onClick={() => {
                              setEraFilter(opt.id);
                              setGenreMenuOpen(false);
                            }}
                            className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs transition-colors cursor-pointer ${
                              eraFilter === opt.id
                                ? 'bg-[#F9F0F0] text-[#6E0D14] font-semibold'
                                : 'text-[#1E1514] hover:bg-[#F7F4EE]'
                            }`}
                          >
                            <span>{opt.label}</span>
                            <span className="tabular-nums opacity-75">{opt.count}</span>
                          </button>
                        ))}
                      </div>

                      {(genreFilter !== 'all' || sourceFilter !== 'all' || eraFilter !== 'all') && (
                        <div className="pt-2 border-t border-[#EFE8DC]">
                          <button
                            type="button"
                            onClick={() => {
                              setGenreFilter('all');
                              setSourceFilter('all');
                              setEraFilter('all');
                              setGenreMenuOpen(false);
                            }}
                            className="w-full py-1.5 text-xs font-medium text-[#6E0D14] hover:underline cursor-pointer"
                          >
                            Reset filters
                          </button>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1">
        {selectedBook ? (
          bookStage === 'details' ? (
            <BookDetailView
              book={selectedBook}
              pageCount={pageCount}
              hasCachedMotherDeck={Boolean(
                deckCache[buildDeckCacheKey(selectedBook.id, pageCount, selectedBook.language)]
              )}
              storedPdfs={storedPdfsByBookId[selectedBook.id]}
              relatedBooks={relatedBooksForSelected}
              onBack={() => setSelectedBook(null)}
              onChangePageCount={setPageCount}
              onReadExcerpt={() => handleReadExcerpt(selectedBook, selectedBook.language, pageCount)}
              onSelectRelated={(nextBook) => handleOpenBook(nextBook)}
            />
          ) : (
            <SummaryDeckViewer
              book={selectedBook}
              deck={activeDeck}
              isLoading={isGenerating}
              error={genError}
              activeLanguage={summaryLanguage}
              cachedLanguages={cachedLanguagesForSelected}
              pageCount={pageCount}
              paletteId={paletteId}
              isSaved={isCurrentSaved}
              onBackToDetails={() => {
                setBookStage('details');
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              onBackToLibrary={() => setSelectedBook(null)}
              onChangeLanguage={(nextLang) => {
                if (nextLang === summaryLanguage && activeDeck) return;
                setSummaryLanguage(nextLang);
                void requestSummaryDeck(selectedBook, nextLang, pageCount, paletteId, false);
              }}
              onChangePageCount={(cnt) => {
                setPageCount(cnt);
                void requestSummaryDeck(selectedBook, summaryLanguage, cnt, paletteId, false);
              }}
              onChangePalette={handleChangePalette}
              onRegenerate={() => {
                void requestSummaryDeck(selectedBook, summaryLanguage, pageCount, paletteId, true);
              }}
              onToggleSave={handleToggleSave}
              onOpenApiKeys={() => setIsApiKeysModalOpen(true)}
            />
          )
        ) : activeTab === 'library' ? (
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-8 sm:py-10">
            {/* Full-Width Bookstore Catalog Pane */}
            <div id="bookstore-catalog" className="w-full space-y-10">
                {/* Editorial Bookstore Feature Banner matching Svādhyā palette */}
                {showBookstoreRails && (
                  <section className="rounded-xl bg-white border border-[#E5DDD0] p-6 sm:p-8 lg:p-10">
                    <div className="grid grid-cols-1 xl:grid-cols-[1.08fr_0.92fr] gap-8 items-center">
                      <div className="space-y-4">
                        <p className="text-xs font-medium text-[#96620C] tabular-nums">
                          {facetCounts.total} titles available
                          <span className="mx-2 text-[#D4C7B4]" aria-hidden="true">·</span>
                          {facetCounts.en} English
                          <span className="mx-2 text-[#D4C7B4]" aria-hidden="true">·</span>
                          {facetCounts.bn} Bengali
                          <span className="mx-2 text-[#D4C7B4]" aria-hidden="true">·</span>
                          Mother-language summaries
                        </p>
                        <h1 className="font-display text-[clamp(1.9rem,3vw,2.75rem)] font-semibold leading-[1.12] tracking-tight text-[#6E0D14] max-w-xl">
                          Beyond reading, into self-discovery across English & বাংলা
                        </h1>
                        <BrandOrnament />
                        <p className="text-sm sm:text-base leading-relaxed text-[#261C1A] max-w-[52ch]">
                          Know the book in 5 minutes in your preferred language. Read books and discover yourself.
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <span className="text-sm font-medium text-[#1E1514]">Browse</span>
                          <div
                            className="inline-flex items-center p-1 rounded-lg border border-[#E5DDD0] bg-[#F4F2EE]"
                            role="group"
                            aria-label="Browse by language"
                          >
                            <button
                              type="button"
                              onClick={() => setLanguageFilter('en')}
                              aria-label="Browse English books"
                              title="English"
                              className="min-w-[56px] px-4 py-1.5 rounded-md font-display text-base font-semibold bg-white text-[#6E0D14] hover:bg-[#6E0D14] hover:text-white shadow-xs transition-colors cursor-pointer"
                            >
                              A
                            </button>
                            <button
                              type="button"
                              onClick={() => setLanguageFilter('bn')}
                              aria-label="Browse Bengali books"
                              title="বাংলা (Bengali)"
                              className="min-w-[56px] px-4 py-1.5 rounded-md font-bengali-display text-base font-semibold text-[#1E1514] hover:bg-[#6E0D14] hover:text-white transition-colors cursor-pointer"
                            >
                              অ
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-4 items-end">
                        {featuredTrio.map((book, idx) => (
                          <button
                            key={book.id}
                            type="button"
                            onClick={() => handleOpenBook(book)}
                            className={`group text-left cursor-pointer ${
                              idx === 1 ? 'xl:-translate-y-2' : ''
                            }`}
                          >
                            <BookCover book={book} size="md" />
                            <p className="mt-2 text-xs font-medium text-[#261C1A] group-hover:text-[#6E0D14] truncate">
                              {book.titleEn}
                            </p>
                          </button>
                        ))}
                      </div>
                    </div>
                  </section>
                )}

                {/* Curated Bookstore Rails */}
                {showBookstoreRails && (
                  <div className="space-y-10">
                    {/* Bengali Shelf Rail */}
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4 border-b border-[#E5DDD0] pb-3">
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1E1514]">
                          Bengali Classics & Bestsellers
                          <span className="font-bengali-display text-base sm:text-lg font-medium text-[#96620C] ml-3">
                            বাংলা সেরা বই
                          </span>
                        </h2>
                        <button
                          type="button"
                          onClick={() => setLanguageFilter('bn')}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6E0D14] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>See all ({facetCounts.bn})</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-8">
                        {bengaliRail.map(renderBookCard)}
                      </div>
                    </section>

                    {/* English Shelf Rail */}
                    <section className="space-y-4">
                      <div className="flex items-baseline justify-between gap-4 border-b border-[#E5DDD0] pb-3">
                        <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1E1514]">
                          Curated English Bestsellers
                        </h2>
                        <button
                          type="button"
                          onClick={() => {
                            setLanguageFilter('en');
                            setSourceFilter('curated');
                          }}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6E0D14] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <span>See all</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-8">
                        {englishRail.map(renderBookCard)}
                      </div>
                    </section>
                  </div>
                )}

                {/* Results Toolbar */}
                <div className="space-y-3 pt-2 border-t border-[#E5DDD0]">
                  <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                    <div className="flex items-center gap-3">
                      <p className="text-sm text-[#261C1A] tabular-nums">
                        {showBookstoreRails ? (
                          <span>
                            All titles: <strong className="text-[#1E1514]">{localFilteredBooks.length}</strong> books
                          </span>
                        ) : (
                          <span>
                            Showing <strong className="text-[#1E1514]">{shownLocalBooks.length}</strong> of{' '}
                            <strong className="text-[#1E1514]">{localFilteredBooks.length}</strong> results
                            {searchQuery.trim() ? ` for “${searchQuery.trim()}”` : ''}
                          </span>
                        )}
                      </p>

                      {isCatalogLoading && (
                        <span className="hidden sm:inline-flex items-center gap-1.5 text-xs text-[#3D312E]">
                          <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6E0D14]" />
                          Syncing catalog
                        </span>
                      )}
                      {!isCatalogLoading && catalogError && (
                        <span className="text-xs text-[#6E0D14]">
                          Showing curated shelf
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2.5">
                      <label htmlFor="sort-select" className="text-xs text-[#261C1A] hidden sm:inline">
                        Sort:
                      </label>
                      <select
                        id="sort-select"
                        value={sortOption}
                        onChange={(e) => setSortOption(e.target.value as SortOption)}
                        className="px-3 py-1.5 text-xs font-medium rounded-lg border border-[#DFD6C9] bg-white text-[#1E1514] focus:outline-none focus:border-[#6E0D14] cursor-pointer"
                      >
                        <option value="featured">Featured</option>
                        <option value="bengali-first">Bengali first</option>
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                        <option value="title-asc">Title A–Z</option>
                      </select>

                      <div className="inline-flex items-center p-0.5 rounded-lg bg-[#F0EAE0]" role="group" aria-label="Catalog view">
                        <button
                          type="button"
                          onClick={() => setCatalogLayout('grid')}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            catalogLayout === 'grid'
                              ? 'bg-white text-[#6E0D14] shadow-xs'
                              : 'text-[#261C1A] hover:text-[#1E1514]'
                          }`}
                          aria-label="Grid view"
                        >
                          <LayoutGrid className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setCatalogLayout('list')}
                          className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                            catalogLayout === 'list'
                              ? 'bg-white text-[#6E0D14] shadow-xs'
                              : 'text-[#261C1A] hover:text-[#1E1514]'
                          }`}
                          aria-label="List view"
                        >
                          <List className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>

                  {activeFilterTokens.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      {activeFilterTokens.map((tok) => (
                        <button
                          key={tok.label}
                          type="button"
                          onClick={tok.onRemove}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-[#D8CEC0] bg-white text-[#1E1514] hover:border-[#6E0D14] transition-colors cursor-pointer"
                        >
                          <span>{tok.label}</span>
                          <X className="w-3 h-3" />
                        </button>
                      ))}
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="text-xs font-medium text-[#6E0D14] hover:underline ml-1 cursor-pointer"
                      >
                        Clear all
                      </button>
                    </div>
                  )}
                </div>

                {/* Not Found Anywhere — Friendly Message + Author / Genre Recommendations */}
                {notFoundState && recommendations ? (
                  <div className="rounded-xl bg-white border border-[#E5DDD0] p-8 sm:p-10 space-y-8">
                    <div className="max-w-2xl space-y-2">
                      <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#6E0D14]">
                        Sorry, “{searchQuery.trim()}” is not available
                      </h2>
                      <p className="text-sm sm:text-base text-[#261C1A] leading-relaxed">
                        We couldn’t find this title in our library, Project Gutenberg, or Open Library. You can read these titles from{' '}
                        <span className="font-medium text-[#1E1514]">{recommendations.label}</span> instead:
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-x-5 gap-y-8">
                      {recommendations.books.map(renderBookCard)}
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#EFE8DC]">
                      <button
                        type="button"
                        onClick={clearAllFilters}
                        className="px-4 py-2 text-xs font-medium rounded-lg border border-[#D8CEC0] text-[#1E1514] hover:bg-[#F5F1EA] cursor-pointer"
                      >
                        Clear search
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsCustomModalOpen(true)}
                        className="px-4 py-2 text-xs font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] cursor-pointer"
                      >
                        Add a book manually
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    {shownLocalBooks.length > 0 && (
                      <div className="space-y-6">
                        {catalogLayout === 'grid' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-9">
                            {shownLocalBooks.map(renderBookCard)}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {shownLocalBooks.map(renderBookListRow)}
                          </div>
                        )}

                        {localFilteredBooks.length > visibleLimit && (
                          <div className="flex justify-center pt-2">
                            <button
                              type="button"
                              onClick={() => setVisibleLimit((prev) => prev + PAGE_STEP)}
                              className="px-6 py-2.5 text-sm font-medium rounded-lg border border-[#C48617] bg-[#FCF6E8] text-[#6E0D14] hover:bg-[#F7EBD0] transition-colors cursor-pointer tabular-nums"
                            >
                              Show more titles ({localFilteredBooks.length - visibleLimit} remaining)
                            </button>
                          </div>
                        )}
                      </div>
                    )}

                    {uniqueRemoteResults.length > 0 && (
                      <section className="space-y-5 pt-6 border-t border-[#E5DDD0]">
                        <div className="flex items-baseline justify-between gap-4">
                          <div>
                            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#1E1514]">
                              More matches from public catalogs
                            </h2>
                            <p className="text-xs text-[#261C1A] mt-1">
                              Live results from Open Library and Project Gutenberg for “{searchQuery.trim()}”
                            </p>
                          </div>
                          <span className="text-xs text-[#3D312E] tabular-nums">
                            {uniqueRemoteResults.length} found
                          </span>
                        </div>

                        {catalogLayout === 'grid' ? (
                          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-x-5 gap-y-9">
                            {uniqueRemoteResults.map(renderBookCard)}
                          </div>
                        ) : (
                          <div className="space-y-3">
                            {uniqueRemoteResults.map(renderBookListRow)}
                          </div>
                        )}
                      </section>
                    )}

                    {localFilteredBooks.length === 0 && isRemoteSearching && (
                      <div className="rounded-xl bg-white border border-[#E5DDD0] p-12 text-center space-y-3">
                        <Loader2 className="w-6 h-6 text-[#6E0D14] animate-spin mx-auto" />
                        <p className="text-sm text-[#261C1A]">
                          Searching public catalogs for “{searchQuery.trim()}”...
                        </p>
                      </div>
                    )}

                    {searchQuery.trim().length < 2 && localFilteredBooks.length === 0 && (
                      <div className="rounded-xl bg-white border border-[#E5DDD0] p-12 text-center space-y-3">
                        <p className="font-display text-xl font-semibold text-[#1E1514]">
                          No titles match these filters
                        </p>
                        <button
                          type="button"
                          onClick={clearAllFilters}
                          className="px-4 py-2 text-xs font-medium rounded-lg border border-[#D8CEC0] text-[#1E1514] hover:bg-[#F5F1EA] cursor-pointer"
                        >
                          Clear all filters
                        </button>
                      </div>
                    )}
                  </>
                )}
            </div>
          </div>
        ) : activeTab === 'genres' ? (
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-12">
            <div className="space-y-2 border-b border-[#E5DDD0] pb-6">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#6E0D14]">
                Browse by genre
              </h1>
              <p className="text-base text-[#261C1A] max-w-2xl">
                Explore {allBooks.length} curated English & Bengali titles and public catalog classics organized by category.
              </p>
            </div>

            {GENRES.map((genre) => {
              const booksInGenre = allBooks.filter((b) => b.genre === genre.id);
              const previewBooks = booksInGenre.slice(0, 6);
              return (
                <section
                  key={genre.id}
                  className="space-y-5 pb-10 border-b border-[#EFE8DC] last:border-b-0"
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-4">
                    <div className="space-y-1">
                      <h2 className="font-display text-2xl font-semibold text-[#1E1514]">
                        {genre.label}
                        <span className="font-bengali-display text-lg font-medium text-[#96620C] ml-3">
                          {genre.labelBn}
                        </span>
                      </h2>
                      <p className="text-sm text-[#261C1A]">{genre.description}</p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="text-xs font-medium text-[#3D312E] tabular-nums">
                        {booksInGenre.length} titles
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setGenreFilter(genre.id);
                          setActiveTab('library');
                          window.scrollTo({ top: 0, behavior: 'smooth' });
                        }}
                        className="text-xs font-medium text-[#6E0D14] hover:underline cursor-pointer"
                      >
                        Browse all
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 lg:grid-cols-6 gap-x-6 gap-y-8">
                    {previewBooks.map(renderBookCard)}
                  </div>
                </section>
              );
            })}
          </div>
        ) : activeTab === 'saved' ? (
          <div className="max-w-[1360px] mx-auto px-5 sm:px-8 py-10 sm:py-12 space-y-8">
            <div className="space-y-2 border-b border-[#E5DDD0] pb-6">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#6E0D14]">
                Saved summaries
              </h1>
              <p className="text-base text-[#2D2422] max-w-2xl">
                Your bookmarked visual summaries, stored locally in this browser for instant reading and printing.
              </p>
            </div>

            {savedDecksList.length === 0 ? (
              <div className="rounded-xl bg-white border border-[#E5DDD0] p-12 text-center space-y-3">
                <BookMarked className="w-8 h-8 text-[#C48617] mx-auto" />
                <h2 className="font-display text-xl font-semibold text-[#1E1514]">
                  No saved summaries yet
                </h2>
                <p className="text-sm text-[#261C1A] max-w-md mx-auto">
                  Select any book to inspect its metadata, click Read Excerpt to open its 3–5 page visual summary, and click Save to keep it here.
                </p>
                <button
                  type="button"
                  onClick={() => setActiveTab('library')}
                  className="mt-2 px-5 py-2.5 text-sm font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] cursor-pointer"
                >
                  Browse library
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {savedDecksList.map(({ key, deck, book }) => {
                  const openSaved = () => {
                    if (!book) return;
                    setSelectedBook(book);
                    setBookStage('summary');
                    setSummaryLanguage(deck.outputLanguage);
                    setPageCount(deck.pageCount);
                    setPaletteId(deck.paletteId);
                    setActiveDeck(deck);
                    setGenError(null);
                    setIsGenerating(false);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  };
                  return (
                    <div
                      key={key}
                      className="rounded-xl bg-white border border-[#E5DDD0] p-5 flex gap-4 items-start"
                    >
                      <button
                        type="button"
                        onClick={openSaved}
                        className="w-20 shrink-0 cursor-pointer"
                      >
                        {book && <BookCover book={book} size="sm" />}
                      </button>
                      <div className="flex-1 min-w-0 space-y-2">
                        <div>
                          <button
                            type="button"
                            onClick={openSaved}
                            className="text-left font-semibold text-base text-[#1E1514] hover:text-[#6E0D14] line-clamp-1 cursor-pointer"
                          >
                            {deck.bookTitle}
                          </button>
                          <p className="text-xs text-[#261C1A] truncate">{deck.bookAuthor}</p>
                        </div>
                        <p className="text-xs text-[#3D312E] tabular-nums">
                          {deck.outputLanguage === 'bn' ? 'বাংলা' : 'English'}
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {deck.pageCount} pages
                          <span className="mx-1.5" aria-hidden="true">·</span>
                          {deck.readingTime}
                        </p>
                        <p className="text-xs text-[#261C1A] line-clamp-2 leading-relaxed">
                          {deck.coreThesis}
                        </p>
                        <div className="flex items-center justify-between pt-1">
                          <button
                            type="button"
                            onClick={openSaved}
                            className="text-xs font-medium text-[#6E0D14] hover:underline cursor-pointer"
                          >
                            Open summary
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveSaved(key)}
                            className="p-1 text-[#3D312E] hover:text-[#6E0D14] transition-colors cursor-pointer"
                            aria-label={`Remove ${deck.bookTitle} from saved`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : activeTab === 'manual' ? (
          <div className="max-w-[880px] mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-10">
            <div className="space-y-3 border-b border-[#E5DDD0] pb-6">
              <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#6E0D14]">
                User Manual
              </h1>
              <p className="text-base sm:text-lg text-[#2D2422] leading-relaxed">
                A simple step-by-step guide to browsing books, adding your free AI key, and reading or printing visual summaries.
              </p>
            </div>

            <div className="space-y-8 text-base leading-relaxed text-[#1E1514]">
              <section className="rounded-xl bg-[#FAF8F4] border border-[#E5DDD0] p-6 space-y-3">
                <h2 className="font-display text-xl font-semibold text-[#6E0D14]">
                  1. Set up your free AI Key (one-time)
                </h2>
                <p className="text-[#2D2422]">
                  Click <strong>AI Keys</strong> in the top bar. You only need to paste a free API key—no technical configuration is required:
                </p>
                <ul className="list-disc pl-5 space-y-2 text-[#2D2422]">
                  <li>
                    <strong>Primary (Groq):</strong> Click{' '}
                    <a
                      href="https://console.groq.com/keys"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#6E0D14] font-semibold underline"
                    >
                      Get your free Groq key
                    </a>
                    , create a key, and paste it into the Groq box.
                  </li>
                  <li>
                    <strong>Backup / Alternative (Gemini):</strong> Click{' '}
                    <a
                      href="https://aistudio.google.com/apikey"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[#6E0D14] font-semibold underline"
                    >
                      Get your free Gemini key
                    </a>{' '}
                    and paste it as an automatic fallback if Groq is busy or unavailable.
                  </li>
                </ul>
                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => setIsApiKeysModalOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium rounded-lg bg-[#6E0D14] text-white hover:bg-[#52080D] transition-colors cursor-pointer"
                  >
                    <KeyRound className="w-4 h-4" />
                    <span>Open AI Keys</span>
                  </button>
                </div>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-[#6E0D14]">
                  2. Browse, search, or add any book
                </h2>
                <p className="text-[#2D2422]">
                  Explore the curated English and Bengali shelves, filter by genre, era, or language, or use the search bar to search live across Open Library and Project Gutenberg. If a book is not listed, click <strong>Add a book</strong> in the top bar to enter any title and author.
                </p>
              </section>

              <section className="space-y-2.5">
                <h2 className="font-display text-xl font-semibold text-[#6E0D14]">
                  3. Read, switch language, &amp; print PDF
                </h2>
                <ul className="list-disc pl-5 space-y-2 text-[#2D2422]">
                  <li>Click any book cover to view its metadata in its mother language and choose a <strong>3, 4, or 5 page</strong> summary.</li>
                  <li>Click <strong>Read Excerpt</strong> to generate the visual summary deck with charts, timelines, and key takeaways.</li>
                  <li>Use the <strong>English / বাংলা</strong> toggle inside the reader to switch languages, pick a <strong>Color theme</strong>, or click <strong>Save</strong> to bookmark it in your browser.</li>
                  <li>Click <strong>Download / Print PDF</strong> anytime to print or save the complete multi-page summary as a PDF.</li>
                </ul>
              </section>
            </div>
          </div>
        ) : (
          <div className="max-w-[780px] mx-auto px-5 sm:px-8 py-12 sm:py-16 space-y-8">
            <div className="flex flex-col items-start gap-4 border-b border-[#E5DDD0] pb-8">
              <img
                src={LOGO_SRC}
                alt="Svādhyā — Beyond Reading. Into Self-Discovery."
                className="h-28 sm:h-32 w-auto object-contain mix-blend-multiply"
              />
              <p className="text-lg text-[#2D2422] leading-relaxed max-w-2xl">
                A curated reading companion for English and Bengali bestsellers, timeless classics, and live public catalog discovery.
              </p>
            </div>

            <div className="space-y-6 text-base leading-relaxed text-[#1E1514]">
              <section className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-[#6E0D14]">
                  Authentic Bengali editions
                </h2>
                <p className="text-[#2D2422]">
                  Bengali books display pure Bengali script titles and custom hardcover jackets instead of mismatched Hindi or English translation covers, alongside three curated fine-art Bengali illustrations.
                </p>
              </section>

              <section className="space-y-2">
                <h2 className="font-display text-xl font-semibold text-[#6E0D14]">
                  Mother-language first, instant switch when needed
                </h2>
                <p className="text-[#2D2422]">
                  Click any thumbnail to review full metadata in the book’s mother language. Press Read Excerpt to open a focused 3–5 page visual summary in that language, and use the toggle inside whenever you want to switch between English and বাংলা.
                </p>
              </section>
            </div>
          </div>
        )}
      </main>

      {/* Branded Svādhyā White Footer so logo reads cleanly */}
      <footer className="no-print border-t border-[#E5DDD0] bg-white">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-10 py-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <img
              src={LOGO_SRC}
              alt="Svādhyā"
              className="h-12 w-auto object-contain mix-blend-multiply"
            />
            <span className="hidden sm:inline text-[#D4C7B4]" aria-hidden="true">|</span>
            <span className="text-xs text-[#2D2422]">
              Curated English & Bengali library with public catalog search
            </span>
          </div>
          <span className="text-xs text-[#2D2422]">
            Designed &amp; Developed by <em className="italic font-medium">Dr Joydip Chandra</em>
          </span>
        </div>
      </footer>

      <CustomBookModal
        open={isCustomModalOpen}
        onClose={() => setIsCustomModalOpen(false)}
        onSubmit={handleCustomBookSubmit}
      />

      <ApiKeysModal
        open={isApiKeysModalOpen}
        groqKey={groqApiKey}
        geminiKey={geminiApiKey}
        hasServerFallback={hasServerFallback}
        onClose={() => setIsApiKeysModalOpen(false)}
        onSave={(nextGroq, nextGemini) => {
          setGroqApiKey(nextGroq);
          setGeminiApiKey(nextGemini);
          try {
            if (nextGroq) localStorage.setItem(GROQ_KEY_STORAGE, nextGroq);
            else localStorage.removeItem(GROQ_KEY_STORAGE);
            if (nextGemini) localStorage.setItem(GEMINI_KEY_STORAGE, nextGemini);
            else localStorage.removeItem(GEMINI_KEY_STORAGE);
          } catch {
            // Ignore storage quota issues
          }
        }}
      />
    </div>
  );
}
