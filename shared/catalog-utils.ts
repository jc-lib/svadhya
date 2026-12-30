const COVER_STYLES = [
  { bg: '#6E0D14', ink: '#FDF8F2', accent: '#DF9F28', palette: 'svadhya-royal' },
  { bg: '#172554', ink: '#F5F7FF', accent: '#E09F3E', palette: 'cobalt-saffron' },
  { bg: '#113A2A', ink: '#F6F3EB', accent: '#D97706', palette: 'emerald-marigold' },
  { bg: '#7C2D12', ink: '#FEF7EE', accent: '#FBBF24', palette: 'crimson-ochre' },
  { bg: '#0F3D47', ink: '#F4F8F9', accent: '#E76F51', palette: 'teal-coral' },
  { bg: '#1C2E52', ink: '#FDF8EE', accent: '#D97706', palette: 'indigo-amber' },
  { bg: '#881337', ink: '#FFF5F6', accent: '#FCD34D', palette: 'crimson-ochre' },
  { bg: '#1B4332', ink: '#F4F7F5', accent: '#D4A373', palette: 'emerald-marigold' },
  { bg: '#1E293B', ink: '#F8FAFC', accent: '#3B82F6', palette: 'cobalt-saffron' },
];

const MOTIFS = [
  'labyrinth',
  'waves',
  'horizon',
  'compass',
  'lotus',
  'magnifying',
  'columns',
  'monsoon',
  'arch',
  'orbit',
];

function hashIndex(input: string, mod: number): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h % mod;
}

function mapSubjectsToGenre(subjects: string[] = []): string {
  const joined = subjects.join(' ').toLowerCase();
  if (/poetry|poems|sonnet|verse|essay|letters/.test(joined)) return 'poetry-essays';
  if (/psychology|mind|brain|psycho|science|physics|biology|astronomy|medicine|natural history/.test(joined)) {
    return 'science-psychology';
  }
  if (/econom|wealth|finance|business|money|trade|capital|commerce|politics/.test(joined)) {
    return 'business-finance';
  }
  if (/self|habit|conduct|ethics|success|advice|wisdom|character|education/.test(joined)) {
    return 'self-help';
  }
  if (/history|historical|philosophy|philosoph|biography|autobiography|memoir|war|civilization|ancient/.test(joined)) {
    return 'history-philosophy';
  }
  return 'fiction';
}

function formatAuthorName(raw: string): string {
  const clean = (raw || 'Unknown Author').trim();
  if (clean.includes(',')) {
    const parts = clean.split(',').map((p) => p.trim()).filter(Boolean);
    if (parts.length === 2) {
      return `${parts[1]} ${parts[0]}`;
    }
  }
  return clean;
}

function cleanBookTitle(raw: string): string {
  const t = (raw || 'Untitled').replace(/\s+/g, ' ').trim();
  return t.length > 96 ? `${t.slice(0, 93).trim()}...` : t;
}

export interface RawGutendexBook {
  id: number;
  title: string;
  authors?: Array<{ name: string; birth_year?: number | null; death_year?: number | null }>;
  subjects?: string[];
  bookshelves?: string[];
  languages?: string[];
  formats?: Record<string, string>;
  download_count?: number;
}

export function normalizeGutendexBook(raw: RawGutendexBook) {
  const title = cleanBookTitle(raw.title);
  const authorObj = raw.authors?.[0];
  const author = formatAuthorName(authorObj?.name || 'Classic Author');
  const lang = raw.languages?.includes('bn') ? 'bn' : 'en';
  const genre = mapSubjectsToGenre([...(raw.subjects || []), ...(raw.bookshelves || [])]);
  const coverUrl = raw.formats?.['image/jpeg'];
  const style = COVER_STYLES[hashIndex(`${raw.id}-${title}`, COVER_STYLES.length)];
  const motif = MOTIFS[hashIndex(`${title}-${author}`, MOTIFS.length)];
  const year = authorObj?.death_year
    ? Math.max(0, authorObj.death_year - 12)
    : authorObj?.birth_year
      ? authorObj.birth_year + 35
      : 1900;

  const subjectHint = (raw.subjects || [])[0]
    ? (raw.subjects || [])[0].replace(/--/g, ' · ').slice(0, 90)
    : 'Classic public-domain work from Project Gutenberg.';

  return {
    id: `pg-${raw.id}`,
    gutendexId: raw.id,
    title,
    titleEn: title,
    author,
    authorEn: author,
    language: lang,
    genre,
    year,
    pages: 260,
    rating: raw.download_count ? `${Math.round(raw.download_count / 100) / 10}k` : 'Classic',
    defaultPalette: style.palette,
    tagline: subjectHint,
    coverImage: coverUrl || undefined,
    coverBg: style.bg,
    coverInk: style.ink,
    coverAccent: style.accent,
    coverMotif: motif,
    source: 'gutenberg' as const,
    downloadCount: raw.download_count || 0,
  };
}

export interface RawOpenLibraryDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  subject?: string[];
  language?: string[];
  number_of_pages_median?: number;
}

export function normalizeOpenLibraryDoc(doc: RawOpenLibraryDoc) {
  const title = cleanBookTitle(doc.title || 'Untitled');
  const author = (doc.author_name?.[0] || 'Unknown Author').trim();
  const hasBengaliScript = /[\u0980-\u09FF]/.test(title) || /[\u0980-\u09FF]/.test(author);
  const isBengali = hasBengaliScript || Boolean(doc.language?.includes('ben'));
  const lang = isBengali ? 'bn' : 'en';
  const genre = mapSubjectsToGenre(doc.subject || []);
  const style = COVER_STYLES[hashIndex(`${doc.key}-${title}`, COVER_STYLES.length)];
  const motif = MOTIFS[hashIndex(`${title}-${author}`, MOTIFS.length)];
  const coverUrl =
    !isBengali && doc.cover_i
      ? `https://covers.openlibrary.org/b/id/${doc.cover_i}-M.jpg`
      : undefined;

  return {
    id: `ol-${doc.key.replace(/[^a-z0-9]/gi, '')}`,
    title,
    titleEn: title,
    author,
    authorEn: author,
    language: lang,
    genre,
    year: doc.first_publish_year || 2000,
    pages: doc.number_of_pages_median || 260,
    rating: 'Catalog',
    defaultPalette: style.palette,
    tagline: (doc.subject || [])[0]
      ? String((doc.subject || [])[0]).slice(0, 90)
      : 'Found via Open Library live search.',
    coverImage: coverUrl,
    coverBg: style.bg,
    coverInk: style.ink,
    coverAccent: style.accent,
    coverMotif: motif,
    source: 'openlibrary' as const,
  };
}

export async function fetchJsonWithTimeout(url: string, timeoutMs = 8000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', 'User-Agent': 'Svadhya/1.0' },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} from ${url}`);
    }
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

export async function fetchPublicCatalog() {
  const olFields = 'key,title,author_name,first_publish_year,cover_i,subject,language,number_of_pages_median';
  const [
    gutendexRes,
    olClassicsRes,
    olBengaliRes,
    olSaratRes,
    olPhilosophyRes,
    olPsychologyRes,
    olBusinessRes,
    olPoetryRes,
  ] = await Promise.allSettled([
    fetchJsonWithTimeout('https://gutendex.com/books?sort=popular&page=1', 3500),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=subject:classic+fiction&sort=editions&limit=28&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?author=${encodeURIComponent('Rabindranath Tagore')}&sort=editions&limit=18&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?author=${encodeURIComponent('Sarat Chandra Chattopadhyay')}&sort=editions&limit=10&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=subject:philosophy+history&sort=editions&limit=14&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=subject:psychology+science&sort=editions&limit=14&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=subject:economics+business+wealth&sort=editions&limit=14&fields=${olFields}`,
      9000
    ),
    fetchJsonWithTimeout(
      `https://openlibrary.org/search.json?q=subject:poetry+classics&sort=editions&limit=12&fields=${olFields}`,
      9000
    ),
  ]);

  const seenKeys = new Set<string>();
  const books: Array<ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>> = [];
  let hasGutenberg = false;

  const pushUnique = (item: ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>) => {
    const cleanTitleKey = item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, '');
    const cleanAuthorKey = item.author.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, '');
    if (!cleanTitleKey || cleanTitleKey.length < 2) return;
    const normKey = `${cleanTitleKey}::${cleanAuthorKey}`;
    if (seenKeys.has(normKey)) return;
    seenKeys.add(normKey);
    books.push(item);
  };

  if (gutendexRes.status === 'fulfilled' && Array.isArray(gutendexRes.value?.results)) {
    hasGutenberg = gutendexRes.value.results.length > 0;
    for (const raw of gutendexRes.value.results) {
      if (!raw?.id) continue;
      pushUnique(normalizeGutendexBook(raw));
    }
  }

  const collectOpenLib = (
    settled: PromiseSettledResult<{ docs?: RawOpenLibraryDoc[] }>,
    forcedGenre?: string,
    forcedLang?: 'en' | 'bn',
    requireBengaliScript = false
  ) => {
    if (settled.status !== 'fulfilled' || !Array.isArray(settled.value?.docs)) return;
    for (const doc of settled.value.docs) {
      if (!doc?.title || !doc.author_name?.length) continue;
      if (requireBengaliScript) {
        if (!/[\u0980-\u09FF]/.test(doc.title)) continue;
      } else if (!doc.cover_i) {
        continue;
      }
      const normalized = normalizeOpenLibraryDoc(doc);
      if (forcedGenre) normalized.genre = forcedGenre;
      if (forcedLang) normalized.language = forcedLang;
      if (normalized.language === 'bn') {
        normalized.coverImage = undefined;
      }
      pushUnique(normalized);
    }
  };

  collectOpenLib(olBengaliRes, undefined, 'bn', true);
  collectOpenLib(olSaratRes, 'fiction', 'bn', true);
  collectOpenLib(olClassicsRes, 'fiction', 'en');
  collectOpenLib(olPhilosophyRes, 'history-philosophy', 'en');
  collectOpenLib(olPsychologyRes, 'science-psychology', 'en');
  collectOpenLib(olBusinessRes, 'business-finance', 'en');
  collectOpenLib(olPoetryRes, 'poetry-essays', 'en');

  const sourceLabel = hasGutenberg ? 'gutenberg+openlibrary' : 'openlibrary';
  return { books, source: sourceLabel };
}
