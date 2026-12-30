import { BookItem, GenreId } from '../types';
import { getGenreMeta } from '../data/books';

const GENRE_KEYWORDS: Record<GenreId, string[]> = {
  'self-help': [
    'habit', 'focus', 'productivity', 'success', 'self', 'discipline', 'work',
    'routine', 'growth', 'guide', 'leadership', 'karma', 'yoga', 'আত্মউন্নয়ন',
    'অভ্যাস', 'সময়', 'সাফল্য', 'কর্ম', 'ব্যক্তিত্ব',
  ],
  'business-finance': [
    'money', 'wealth', 'rich', 'finance', 'invest', 'startup', 'business',
    'market', 'economics', 'capital', 'strategy', 'trade', 'অর্থনীতি',
    'ব্যবসা', 'টাকা', 'ধন', 'নেতৃত্ব', 'নীতি',
  ],
  'history-philosophy': [
    'history', 'sapiens', 'human', 'empire', 'war', 'peace', 'philosophy',
    'stoic', 'meaning', 'memoir', 'biography', 'nature', 'forest', 'civilization',
    'ইতিহাস', 'দর্শন', 'আত্মজীবনী', 'সভ্যতা', 'প্রকৃতি', 'অরণ্য',
  ],
  'science-psychology': [
    'mind', 'psychology', 'brain', 'think', 'science', 'physics', 'biology',
    'behavior', 'logic', 'mystery', 'cognitive', 'memory', 'মন', 'মনোবিজ্ঞান',
    'বিজ্ঞান', 'যুক্তি', 'রহস্য', 'অবচেতন',
  ],
  'poetry-essays': [
    'poem', 'poetry', 'song', 'verse', 'sonnet', 'essay', 'letter', 'lyrical',
    'spirit', 'love', 'কবিতা', 'গান', 'কাব্য', 'প্রবন্ধ', 'ছন্দ',
  ],
  fiction: [
    'novel', 'story', 'stories', 'fiction', 'tale', 'classic', 'detective',
    'adventure', 'drama', 'romance', 'thriller', 'উপন্যাস', 'গল্প', 'কথাসাহিত্য',
    'গোয়েন্দা', 'নাটক',
  ],
};

export interface RecommendationResult {
  reason: 'author' | 'genre' | 'featured';
  label: string;
  books: BookItem[];
}

export function getSmartRecommendations(
  query: string,
  catalog: BookItem[],
  limit = 6
): RecommendationResult {
  const clean = query.trim().toLowerCase();
  const tokens = clean.split(/\s+/).filter((t) => t.length >= 2);

  // 1. Check partial author match
  if (tokens.length > 0) {
    const authorMatches = catalog.filter((book) => {
      const a1 = book.author.toLowerCase();
      const a2 = book.authorEn.toLowerCase();
      return tokens.some((tok) => a1.includes(tok) || a2.includes(tok));
    });

    if (authorMatches.length > 0) {
      const primaryAuthor = authorMatches[0].author;
      return {
        reason: 'author',
        label: `same author (${primaryAuthor})`,
        books: authorMatches.slice(0, limit),
      };
    }
  }

  // 2. Check genre keyword match
  let matchedGenre: GenreId | null = null;
  let bestScore = 0;

  (Object.keys(GENRE_KEYWORDS) as GenreId[]).forEach((genreId) => {
    const keywords = GENRE_KEYWORDS[genreId];
    let score = 0;
    for (const kw of keywords) {
      if (clean.includes(kw) || tokens.some((tok) => kw.includes(tok) && tok.length >= 3)) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      matchedGenre = genreId;
    }
  });

  if (matchedGenre && bestScore > 0) {
    const genreBooks = catalog.filter((b) => b.genre === matchedGenre);
    if (genreBooks.length > 0) {
      return {
        reason: 'genre',
        label: `the ${getGenreMeta(matchedGenre).label} genre`,
        books: genreBooks.slice(0, limit),
      };
    }
  }

  // 3. Fallback: curated mix of English & Bengali favorites
  const curatedEn = catalog.filter((b) => b.source !== 'gutenberg' && b.language === 'en').slice(0, 3);
  const curatedBn = catalog.filter((b) => b.source !== 'gutenberg' && b.language === 'bn').slice(0, 3);
  const combined = [...curatedEn, ...curatedBn];

  return {
    reason: 'featured',
    label: 'our curated English & Bengali collection',
    books: (combined.length > 0 ? combined : catalog).slice(0, limit),
  };
}
