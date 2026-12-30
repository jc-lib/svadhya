import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

dotenv.config({ path: path.resolve(__dirname, '.env.local') });
dotenv.config({ path: path.resolve(__dirname, '.env') });

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

const GROQ_MODELS = [
  'llama-3.3-70b-versatile',
  'openai/gpt-oss-120b',
  'meta-llama/llama-4-scout-17b-16e-instruct',
  'llama-3.1-8b-instant',
];
const GEMINI_MODEL = 'gemini-3.8-flash';

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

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

interface RawGutendexBook {
  id: number;
  title: string;
  authors?: Array<{ name: string; birth_year?: number | null; death_year?: number | null }>;
  subjects?: string[];
  bookshelves?: string[];
  languages?: string[];
  formats?: Record<string, string>;
  download_count?: number;
}

function normalizeGutendexBook(raw: RawGutendexBook) {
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

interface RawOpenLibraryDoc {
  key: string;
  title?: string;
  author_name?: string[];
  first_publish_year?: number;
  cover_i?: number;
  subject?: string[];
  language?: string[];
  number_of_pages_median?: number;
}

function normalizeOpenLibraryDoc(doc: RawOpenLibraryDoc) {
  const title = cleanBookTitle(doc.title || 'Untitled');
  const author = (doc.author_name?.[0] || 'Unknown Author').trim();
  const hasBengaliScript =
    /[\u0980-\u09FF]/.test(title) || /[\u0980-\u09FF]/.test(author);
  const isBengali = hasBengaliScript || Boolean(doc.language?.includes('ben'));
  const lang = isBengali ? 'bn' : 'en';
  const genre = mapSubjectsToGenre(doc.subject || []);
  const style = COVER_STYLES[hashIndex(`${doc.key}-${title}`, COVER_STYLES.length)];
  const motif = MOTIFS[hashIndex(`${title}-${author}`, MOTIFS.length)];
  // Avoid Open Library's mismatched Hindi/English translation edition covers on Bengali books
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

// In-memory cache for public catalog (60+ real English & Bengali titles)
let catalogCache: {
  books: Array<ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>>;
  sourceLabel: string;
  fetchedAt: number;
} | null = null;

const CATALOG_TTL_MS = 6 * 60 * 60 * 1000;

async function fetchJsonWithTimeout(url: string, timeoutMs = 8000) {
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

async function getGutenbergCatalog(force = false) {
  const now = Date.now();
  if (!force && catalogCache && catalogCache.books.length >= 50 && now - catalogCache.fetchedAt < CATALOG_TTL_MS) {
    return { books: catalogCache.books, source: catalogCache.sourceLabel };
  }

  // Fast parallel fetch: short-timeout Gutendex + reliable Open Library English classics & authentic Bengali-script titles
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
        // Strictly keep pure Bengali-script titles and use bespoke Bengali hardcover jackets (no Hindi/English translation covers!)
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

  if (books.length > 0) {
    catalogCache = { books, sourceLabel, fetchedAt: now };
  }

  return { books, source: sourceLabel };
}

const summaryDeckSchema = {
  type: 'object',
  properties: {
    readingTime: {
      type: 'string',
      description: 'Short estimated reading time, e.g., "6 min read" or "৬ মিনিটে পড়ুন".',
    },
    coreThesis: {
      type: 'string',
      description: 'A single crisp, memorable sentence summarizing the book core idea.',
    },
    editorialNote: {
      type: 'string',
      description: 'Brief 1-sentence note clarifying this is an original visual synthesis of ideas and themes.',
    },
    pages: {
      type: 'array',
      description: 'Array of summary magazine pages strictly matching the requested pageCount.',
      items: {
        type: 'object',
        properties: {
          pageNumber: { type: 'integer' },
          layout: {
            type: 'string',
            enum: ['overview', 'framework', 'journey', 'deep-dive', 'playbook'],
          },
          kicker: { type: 'string', description: 'Short 2-3 word section label without symbols or caps shouting.' },
          headline: { type: 'string', description: 'Editorial display headline for this page.' },
          lead: { type: 'string', description: '2 concise sentences setting up this page.' },
          stats: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                value: { type: 'string' },
                label: { type: 'string' },
                detail: { type: 'string' },
              },
              required: ['value', 'label', 'detail'],
            },
          },
          pillars: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                number: { type: 'string' },
                title: { type: 'string' },
                summary: { type: 'string' },
              },
              required: ['number', 'title', 'summary'],
            },
          },
          flowTitle: { type: 'string' },
          flowSteps: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                step: { type: 'string' },
                title: { type: 'string' },
                description: { type: 'string' },
              },
              required: ['step', 'title', 'description'],
            },
          },
          chartTitle: { type: 'string' },
          chartSubtitle: { type: 'string' },
          barData: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'number' },
                unit: { type: 'string' },
                note: { type: 'string' },
              },
              required: ['label', 'value', 'unit', 'note'],
            },
          },
          timelineTitle: { type: 'string' },
          timeline: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                marker: { type: 'string' },
                heading: { type: 'string' },
                insight: { type: 'string' },
              },
              required: ['marker', 'heading', 'insight'],
            },
          },
          shiftTitle: { type: 'string' },
          shifts: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                to: { type: 'string' },
                why: { type: 'string' },
              },
              required: ['from', 'to', 'why'],
            },
          },
          pullQuote: {
            type: 'string',
            description: 'A short original paraphrased essence sentence capturing the spirit of the book (never verbatim copyrighted text).',
          },
          pullQuoteContext: { type: 'string' },
          donutTitle: { type: 'string' },
          donutSubtitle: { type: 'string' },
          donutData: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                percent: { type: 'number' },
                note: { type: 'string' },
              },
              required: ['label', 'percent', 'note'],
            },
          },
          glossaryTitle: { type: 'string' },
          glossary: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                term: { type: 'string' },
                meaning: { type: 'string' },
              },
              required: ['term', 'meaning'],
            },
          },
          checklistTitle: { type: 'string' },
          actions: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                timeframe: { type: 'string' },
                description: { type: 'string' },
              },
              required: ['title', 'timeframe', 'description'],
            },
          },
          audienceTitle: { type: 'string' },
          audiences: {
            type: 'array',
            items: { type: 'string' },
          },
          cheatSheet: {
            type: 'array',
            items: { type: 'string' },
          },
        },
        required: ['pageNumber', 'layout', 'kicker', 'headline', 'lead'],
      },
    },
  },
  required: ['readingTime', 'coreThesis', 'editorialNote', 'pages'],
};

async function generateDeckWithGemini(
  params: {
    title: string;
    author: string;
    genre: string;
    bookLanguage: 'en' | 'bn';
    outputLanguage: 'en' | 'bn';
    pageCount: 3 | 4 | 5;
    year?: number;
    synopsis?: string;
  },
  apiKey: string
) {
  const { title, author, genre, bookLanguage, outputLanguage, pageCount, year, synopsis } = params;

  const layoutPlan =
    pageCount === 3
      ? ['overview', 'framework', 'journey']
      : pageCount === 4
        ? ['overview', 'framework', 'journey', 'deep-dive']
        : ['overview', 'framework', 'journey', 'deep-dive', 'playbook'];

  const targetLangName =
    outputLanguage === 'bn'
      ? 'Bengali (বাংলা, natural literary & modern standard Bengali script)'
      : 'English';
  const bookLangName = bookLanguage === 'bn' ? 'Bengali' : 'English';

  const systemInstruction = [
    'You are an editorial director and visual infographic designer creating crisp, original, magazine-grade book summary decks.',
    'Never reproduce verbatim passages from copyrighted books. Always synthesize ideas, themes, structures, historical context, and takeaways in your own words.',
    'Write every single visible text field (kickers, headlines, leads, labels, chart notes, glossary, actions, cheatSheet, editorialNote) strictly in the requested output language.',
    'Keep barData values meaningful relative thematic emphasis weights from 25 to 95 (conceptual weight, framed as thematic prominence/emphasis). Make donutData percentages sum cleanly to 100.',
    'Use crisp, scannable, vivid prose. Never write walls of text. Keep each description strictly to 1 short sentence (under 22 words) so the full JSON completes cleanly.',
  ].join(' ');

  const prompt = [
    `Prepare a colorful, deeply insightful ${pageCount}-page visual summary & infographic deck for the ${bookLangName} book:`,
    `Title: "${title}"`,
    `Author: "${author}"`,
    `Genre: "${genre}"`,
    year ? `Published: ${year}` : '',
    synopsis ? `Reader context: ${synopsis}` : '',
    '',
    `Output language: ${targetLangName}.`,
    `Generate EXACTLY ${pageCount} pages in this exact layout sequence: ${layoutPlan.join(', ')}.`,
    '',
    'Per-layout content requirements:',
    '- Page 1 ("overview"): Include 4 concise "stats" and 3 "pillars" (numbered "01", "02", "03").',
    '- Page 2 ("framework"): Include "flowTitle" + 4 sequential "flowSteps" (step "01".."04") AND "chartTitle" + "chartSubtitle" + 4 "barData" items (values 35..95, unit "%") with crisp notes.',
    '- Page 3 ("journey"): Include "timelineTitle" + 4 "timeline" nodes, "shiftTitle" + 3 "shifts" (from -> to -> why), and a short original paraphrased "pullQuote" + "pullQuoteContext".',
    pageCount >= 4
      ? '- Page 4 ("deep-dive"): Include "donutTitle" + "donutSubtitle" + 4 "donutData" slices whose "percent" values sum to exactly 100, AND "glossaryTitle" + 4 "glossary" key concepts/characters/ideas.'
      : '',
    pageCount === 5
      ? '- Page 5 ("playbook"): Include "checklistTitle" + 5 concrete reflective or practical "actions" (title, timeframe, description), "audienceTitle" + 4 "audiences" reader profiles, and 4 crisp "cheatSheet" final takeaway lines.'
      : '',
    '',
    'Return valid JSON matching the schema.',
  ]
    .filter(Boolean)
    .join('\n');

  const ai = createGeminiClient(apiKey);
  const interaction = await Promise.race([
    ai.interactions.create({
      model: GEMINI_MODEL,
      input: prompt,
      system_instruction: systemInstruction,
      store: false,
      generation_config: {
        thinking_level: 'low',
      },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: summaryDeckSchema,
      },
    }),
    new Promise<never>((_, reject) =>
      setTimeout(() => reject(new Error('Summary generation timed out. Please try again.')), 55000)
    ),
  ]);

  const rawText = interaction.output_text?.trim();
  if (!rawText) {
    throw new Error(`Received an empty ${outputLanguage.toUpperCase()} response while preparing the summary deck.`);
  }

  let parsed: Record<string, unknown>;
  try {
    parsed = JSON.parse(rawText);
  } catch {
    const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
    parsed = JSON.parse(cleaned);
  }

  if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
    throw new Error(`Generated ${outputLanguage.toUpperCase()} summary format was incomplete.`);
  }

  return {
    readingTime: String(parsed.readingTime || (outputLanguage === 'bn' ? '৫ মিনিটে পড়ুন' : '5 min read')),
    coreThesis: String(parsed.coreThesis || ''),
    editorialNote: String(
      parsed.editorialNote ||
        (outputLanguage === 'bn'
          ? 'মূল ভাবনা ও কাঠামোর মৌলিক দৃশ্যমান সংক্ষেপ।'
          : 'Original visual synthesis of core ideas and themes.')
    ),
    pages: parsed.pages.slice(0, pageCount),
  };
}

async function fetchAvailableGroqModels(apiKey: string): Promise<string[]> {
  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      headers: { Authorization: `Bearer ${apiKey}` },
    });
    if (!res.ok) return [];
    const data = (await res.json().catch(() => ({}))) as { data?: Array<{ id?: string; active?: boolean }> };
    if (!Array.isArray(data.data)) return [];
    return data.data
      .filter((m) => m?.id && m.active !== false && !/whisper|tts|guard|safeguard|prompt-guard|orpheus/i.test(m.id))
      .map((m) => m.id as string);
  } catch {
    return [];
  }
}

async function generateDeckWithGroq(
  params: {
    title: string;
    author: string;
    genre: string;
    bookLanguage: 'en' | 'bn';
    outputLanguage: 'en' | 'bn';
    pageCount: 3 | 4 | 5;
    year?: number;
    synopsis?: string;
  },
  apiKey: string
) {
  const { title, author, genre, bookLanguage, outputLanguage, pageCount, year, synopsis } = params;

  const layoutPlan =
    pageCount === 3
      ? ['overview', 'framework', 'journey']
      : pageCount === 4
        ? ['overview', 'framework', 'journey', 'deep-dive']
        : ['overview', 'framework', 'journey', 'deep-dive', 'playbook'];

  const targetLangName =
    outputLanguage === 'bn'
      ? 'Bengali (বাংলা, natural literary & modern standard Bengali script)'
      : 'English';
  const bookLangName = bookLanguage === 'bn' ? 'Bengali' : 'English';

  const systemInstruction = [
    'You are an editorial director and visual infographic designer creating crisp, original, magazine-grade book summary decks.',
    'Never reproduce verbatim passages from copyrighted books. Always synthesize ideas, themes, structures, historical context, and takeaways in your own words.',
    'Write every single visible text field (kickers, headlines, leads, labels, chart notes, glossary, actions, cheatSheet, editorialNote) strictly in the requested output language.',
    'Keep barData values meaningful relative thematic emphasis weights from 25 to 95. Make donutData percentages sum cleanly to 100.',
    'Use crisp, scannable, vivid prose. Keep each description strictly to 1 short sentence (under 22 words).',
    'Respond ONLY with a valid JSON object matching the exact structure requested.',
  ].join(' ');

  const prompt = [
    `Prepare a colorful, deeply insightful ${pageCount}-page visual summary & infographic deck for the ${bookLangName} book:`,
    `Title: "${title}"`,
    `Author: "${author}"`,
    `Genre: "${genre}"`,
    year ? `Published: ${year}` : '',
    synopsis ? `Reader context: ${synopsis}` : '',
    '',
    `Output language: ${targetLangName}.`,
    `Generate EXACTLY ${pageCount} pages in this exact layout sequence: ${layoutPlan.join(', ')}.`,
    '',
    'Top-level JSON keys required: "readingTime" (string), "coreThesis" (string), "editorialNote" (string), "pages" (array of page objects).',
    'Every page object requires: "pageNumber" (integer 1..N), "layout" (string), "kicker" (2-3 words), "headline" (string), "lead" (2 concise sentences).',
    'Per-layout content requirements:',
    '- Page 1 ("overview"): "stats" (4 objects with {value, label, detail}) and "pillars" (3 objects with {number: "01".."03", title, summary}).',
    '- Page 2 ("framework"): "flowTitle" (string), "flowSteps" (4 objects with {step: "01".."04", title, description}), "chartTitle" (string), "chartSubtitle" (string), "barData" (4 objects with {label, value (number 35..95), unit: "%", note}).',
    '- Page 3 ("journey"): "timelineTitle" (string), "timeline" (4 objects with {marker, heading, insight}), "shiftTitle" (string), "shifts" (3 objects with {from, to, why}), "pullQuote" (original paraphrased sentence), "pullQuoteContext" (string).',
    pageCount >= 4
      ? '- Page 4 ("deep-dive"): "donutTitle" (string), "donutSubtitle" (string), "donutData" (4 objects with {label, percent (numbers summing to 100), note}), "glossaryTitle" (string), "glossary" (4 objects with {term, meaning}).'
      : '',
    pageCount === 5
      ? '- Page 5 ("playbook"): "checklistTitle" (string), "actions" (5 objects with {title, timeframe, description}), "audienceTitle" (string), "audiences" (4 strings), "cheatSheet" (4 strings).'
      : '',
  ]
    .filter(Boolean)
    .join('\n');

  const tried = new Set<string>();
  const candidates = [...GROQ_MODELS];
  let discovered = false;
  let lastError: Error | null = null;

  while (candidates.length > 0) {
    const model = candidates.shift()!;
    if (tried.has(model)) continue;
    tried.add(model);

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 55000);

    try {
      const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature: 0.4,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemInstruction },
            { role: 'user', content: prompt },
          ],
        }),
      });

      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const errMsg = data?.error?.message || `Groq API error (${res.status})`;
        const err = new Error(`Groq (${res.status}): ${errMsg}`);
        if (res.status === 404 || /does not exist|not found|decommissioned|not have access/i.test(errMsg)) {
          lastError = err;
          if (candidates.length === 0 && !discovered) {
            discovered = true;
            const liveModels = await fetchAvailableGroqModels(apiKey);
            for (const m of liveModels) {
              if (!tried.has(m)) candidates.push(m);
            }
          }
          continue;
        }
        throw err;
      }

      const rawText = data?.choices?.[0]?.message?.content?.trim();
      if (!rawText) {
        throw new Error(`Received an empty ${outputLanguage.toUpperCase()} response from Groq.`);
      }

      let parsed: Record<string, unknown>;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        const cleaned = rawText.replace(/^```json\s*/i, '').replace(/```\s*$/, '').trim();
        parsed = JSON.parse(cleaned);
      }

      if (!Array.isArray(parsed.pages) || parsed.pages.length === 0) {
        throw new Error(`Generated ${outputLanguage.toUpperCase()} summary format was incomplete.`);
      }

      return {
        readingTime: String(parsed.readingTime || (outputLanguage === 'bn' ? '৫ মিনিটে পড়ুন' : '5 min read')),
        coreThesis: String(parsed.coreThesis || ''),
        editorialNote: String(
          parsed.editorialNote ||
            (outputLanguage === 'bn'
              ? 'মূল ভাবনা ও কাঠামোর মৌলিক দৃশ্যমান সংক্ষেপ।'
              : 'Original visual synthesis of core ideas and themes.')
        ),
        pages: parsed.pages.slice(0, pageCount),
      };
    } finally {
      clearTimeout(timer);
    }
  }

  throw lastError || new Error('No accessible Groq chat model found for this API key.');
}

const app = express();
app.use(express.json({ limit: '1mb' }));

const STORED_PDFS_DIR = path.resolve(__dirname, 'public', 'pdfs');
const SAFE_PDF_FILENAME_RE = /^[a-z0-9-]+(?:-en|-bn)?\.pdf$/i;

function resolveSafePdfPath(filename: string): string | null {
  if (!SAFE_PDF_FILENAME_RE.test(filename)) return null;
  const resolved = path.resolve(STORED_PDFS_DIR, filename);
  if (!resolved.startsWith(`${STORED_PDFS_DIR}${path.sep}`)) return null;
  return resolved;
}

// Pre-stored PDF summaries manifest — zero API tokens needed for visitors
app.get('/api/stored-pdfs', (_req, res) => {
  try {
    if (!fs.existsSync(STORED_PDFS_DIR)) {
      res.json({ files: [], byBookId: {} });
      return;
    }
    const entries = fs
      .readdirSync(STORED_PDFS_DIR, { withFileTypes: true })
      .filter((entry) => entry.isFile() && SAFE_PDF_FILENAME_RE.test(entry.name))
      .map((entry) => entry.name);

    const byBookId: Record<string, { default?: string; en?: string; bn?: string }> = {};
    for (const file of entries) {
      const base = file.slice(0, -4);
      if (base.endsWith('-en')) {
        const id = base.slice(0, -3);
        byBookId[id] = { ...(byBookId[id] || {}), en: `/api/pdfs/${encodeURIComponent(file)}` };
      } else if (base.endsWith('-bn')) {
        const id = base.slice(0, -3);
        byBookId[id] = { ...(byBookId[id] || {}), bn: `/api/pdfs/${encodeURIComponent(file)}` };
      } else {
        byBookId[base] = { ...(byBookId[base] || {}), default: `/api/pdfs/${encodeURIComponent(file)}` };
      }
    }

    res.json({ files: entries, byBookId });
  } catch {
    res.json({ files: [], byBookId: {} });
  }
});

// Stream a validated pre-stored PDF summary file
app.get('/api/pdfs/:filename', (req, res) => {
  const filename = String(req.params.filename || '');
  const fullPath = resolveSafePdfPath(filename);
  if (!fullPath || !fs.existsSync(fullPath)) {
    res.status(404).json({ error: 'PDF summary not found.' });
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `inline; filename="${path.basename(fullPath)}"`);
  res.sendFile(fullPath);
});

// Live public catalog endpoint (60+ popular English & Bengali titles via Gutenberg + Open Library)
app.get('/api/catalog', async (req, res) => {
  try {
    const force = req.query.refresh === '1';
    const { books, source } = await getGutenbergCatalog(force);
    res.json({
      source,
      count: books.length,
      books,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unable to reach public book catalogs.';
    res.status(502).json({
      source: 'unavailable',
      count: 0,
      books: [],
      error: message,
    });
  }
});

// Live search across Open Library and Gutendex (Project Gutenberg)
app.get('/api/search-books', async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 120) : '';
  if (!q || q.length < 2) {
    res.json({ query: q, results: [] });
    return;
  }

  try {
    const encoded = encodeURIComponent(q);
    const [openLibRes, gutenbergRes] = await Promise.allSettled([
      fetchJsonWithTimeout(
        `https://openlibrary.org/search.json?q=${encoded}&limit=14&fields=key,title,author_name,first_publish_year,cover_i,subject,language,number_of_pages_median`,
        7000
      ),
      fetchJsonWithTimeout(`https://gutendex.com/books?search=${encoded}`, 3500),
    ]);

    const seen = new Set<string>();
    const results: Array<ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>> = [];

    const pushUnique = (item: ReturnType<typeof normalizeGutendexBook> | ReturnType<typeof normalizeOpenLibraryDoc>) => {
      const normKey = `${item.title.toLowerCase().replace(/[^a-z0-9\u0980-\u09ff]/gi, '')}::${item.author
        .toLowerCase()
        .replace(/[^a-z0-9\u0980-\u09ff]/gi, '')}`;
      if (!item.title || seen.has(normKey)) return;
      seen.add(normKey);
      results.push(item);
    };

    if (gutenbergRes.status === 'fulfilled' && Array.isArray(gutenbergRes.value?.results)) {
      for (const raw of gutenbergRes.value.results.slice(0, 10)) {
        pushUnique(normalizeGutendexBook(raw));
      }
    }

    if (openLibRes.status === 'fulfilled' && Array.isArray(openLibRes.value?.docs)) {
      for (const doc of openLibRes.value.docs.slice(0, 12)) {
        if (!doc?.title) continue;
        pushUnique(normalizeOpenLibraryDoc(doc));
      }
    }

    res.json({
      query: q,
      results: results.slice(0, 18),
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Live search failed.';
    res.status(502).json({ query: q, results: [], error: message });
  }
});

// Single-language summary generator — generates ONLY the requested language (mother language by default)
app.post('/api/generate-summary', async (req, res) => {
  try {
    const body = req.body || {};
    const title = typeof body.title === 'string' ? body.title.trim().slice(0, 160) : '';
    const author = typeof body.author === 'string' ? body.author.trim().slice(0, 140) : '';
    const genre = typeof body.genre === 'string' ? body.genre.trim().slice(0, 60) : 'general';
    const bookLanguage: 'en' | 'bn' = body.bookLanguage === 'bn' ? 'bn' : 'en';
    const outputLanguage: 'en' | 'bn' =
      body.outputLanguage === 'bn' || body.outputLanguage === 'en'
        ? body.outputLanguage
        : bookLanguage;
    const rawPageCount = Number(body.pageCount);
    const pageCount: 3 | 4 | 5 =
      rawPageCount === 3 || rawPageCount === 4 || rawPageCount === 5 ? rawPageCount : 4;
    const year = Number.isFinite(Number(body.year)) ? Number(body.year) : undefined;
    const synopsis = typeof body.synopsis === 'string' ? body.synopsis.trim().slice(0, 500) : '';

    const groqApiKey =
      typeof body.groqApiKey === 'string' && body.groqApiKey.trim()
        ? body.groqApiKey.trim()
        : process.env.GROQ_API_KEY?.trim() || '';
    const geminiApiKey =
      typeof body.geminiApiKey === 'string' && body.geminiApiKey.trim()
        ? body.geminiApiKey.trim()
        : process.env.GEMINI_API_KEY?.trim() || '';

    if (!title || !author) {
      res.status(400).json({ error: 'Book title and author are required.' });
      return;
    }

    if (!groqApiKey && !geminiApiKey) {
      res.status(503).json({
        error: 'No API key is configured yet. Please paste your Groq or Gemini API key using the AI Keys button in the top bar.',
      });
      return;
    }

    const deckParams = {
      title,
      author,
      genre,
      bookLanguage,
      outputLanguage,
      pageCount,
      year,
      synopsis,
    };

    let groqError: unknown = null;
    if (groqApiKey) {
      try {
        const deck = await generateDeckWithGroq(deckParams, groqApiKey);
        res.json({ language: outputLanguage, provider: 'groq', deck });
        return;
      } catch (err) {
        groqError = err;
        if (!geminiApiKey) {
          throw err;
        }
        console.warn('Groq generation failed, failing over to Gemini:', err instanceof Error ? err.message : err);
      }
    }

    if (geminiApiKey) {
      const deck = await generateDeckWithGemini(deckParams, geminiApiKey);
      res.json({
        language: outputLanguage,
        provider: 'gemini',
        failoverFrom: groqError ? 'groq' : undefined,
        deck,
      });
      return;
    }
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Unexpected server error while generating summary.';
    const statusMatch = message.match(/\b(400|401|403|404|429|500|503)\b/);
    const status = statusMatch ? Number(statusMatch[1]) : 500;

    if (status === 401 || status === 403 || /API_KEY_INVALID|invalid_api_key|permission|unauthorized/i.test(message)) {
      res.status(status === 401 ? 401 : 403).json({
        error: `${message} — Please check your key in AI Keys.`,
      });
      return;
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota|rate limit/i.test(message)) {
      res.status(429).json({
        error: 'Rate limit or quota reached. Please wait a moment, or add a backup Gemini/Groq key in AI Keys.',
      });
      return;
    }

    res.status(500).json({ error: message });
  }
});

app.get('/api/ai-status', (_req, res) => {
  res.json({
    hasServerGroq: Boolean(process.env.GROQ_API_KEY?.trim()),
    hasServerGemini: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

function isPortAvailable(port: number): Promise<boolean> {
  return new Promise((resolve) => {
    const tester = net.createServer();
    tester.once('error', () => resolve(false));
    tester.once('listening', () => {
      tester.close(() => resolve(true));
    });
    tester.listen(port, '0.0.0.0');
  });
}

async function findAvailablePort(startPort: number, maxAttempts = 50): Promise<number> {
  for (let offset = 0; offset < maxAttempts; offset++) {
    const candidate = startPort + offset;
    if (await isPortAvailable(candidate)) {
      return candidate;
    }
  }
  throw new Error(`No available port found in range ${startPort}-${startPort + maxAttempts - 1}.`);
}

async function startServer() {
  const preferredPort = Number.isFinite(PORT) && PORT > 0 ? PORT : 3000;
  const activePort = await findAvailablePort(preferredPort);
  if (activePort !== preferredPort) {
    console.warn(`Port ${preferredPort} is in use; assigning available port ${activePort}.`);
  }

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(activePort, '0.0.0.0', () => {
    console.log(`Svādhyā server running on http://localhost:${activePort}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
