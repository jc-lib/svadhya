export type BookLanguage = 'en' | 'bn';

export type GenreId =
  | 'self-help'
  | 'fiction'
  | 'history-philosophy'
  | 'business-finance'
  | 'science-psychology'
  | 'poetry-essays';

export type DeckPaletteId =
  | 'svadhya-royal'
  | 'cobalt-saffron'
  | 'emerald-marigold'
  | 'crimson-ochre'
  | 'teal-coral'
  | 'indigo-amber';

export interface DeckPalette {
  id: DeckPaletteId;
  name: string;
  nameBn: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  secondarySoft: string;
  accent: string;
  accentSoft: string;
  surfaceTint: string;
  ink: string;
  mutedInk: string;
  chartSeries: string[];
}

export type CoverMotif =
  | 'labyrinth'
  | 'waves'
  | 'horizon'
  | 'grid-nodes'
  | 'compass'
  | 'lotus'
  | 'magnifying'
  | 'columns'
  | 'lantern'
  | 'monsoon'
  | 'orbit'
  | 'arch';

export type BookSource = 'curated' | 'gutenberg' | 'openlibrary' | 'custom';

export interface BookItem {
  id: string;
  title: string;
  titleEn: string;
  author: string;
  authorEn: string;
  language: BookLanguage;
  genre: GenreId;
  year: number;
  pages: number;
  rating: string;
  defaultPalette: DeckPaletteId;
  tagline: string;
  coverImage?: string;
  coverBg: string;
  coverInk: string;
  coverAccent: string;
  coverMotif: CoverMotif;
  isCustom?: boolean;
  source?: BookSource;
  gutendexId?: number;
  downloadCount?: number;
}

export interface StatMetric {
  value: string;
  label: string;
  detail: string;
}

export interface PillarCard {
  number: string;
  title: string;
  summary: string;
}

export interface FlowStep {
  step: string;
  title: string;
  description: string;
}

export interface BarDatum {
  label: string;
  value: number;
  unit: string;
  note: string;
}

export interface TimelineNode {
  marker: string;
  heading: string;
  insight: string;
}

export interface ShiftRow {
  from: string;
  to: string;
  why: string;
}

export interface DonutDatum {
  label: string;
  percent: number;
  note: string;
}

export interface GlossaryItem {
  term: string;
  meaning: string;
}

export interface ActionItem {
  title: string;
  timeframe: string;
  description: string;
}

export interface SummaryPage {
  pageNumber: number;
  layout: 'overview' | 'framework' | 'journey' | 'deep-dive' | 'playbook';
  kicker: string;
  headline: string;
  lead: string;
  stats?: StatMetric[];
  pillars?: PillarCard[];
  flowTitle?: string;
  flowSteps?: FlowStep[];
  chartTitle?: string;
  chartSubtitle?: string;
  barData?: BarDatum[];
  timelineTitle?: string;
  timeline?: TimelineNode[];
  shiftTitle?: string;
  shifts?: ShiftRow[];
  pullQuote?: string;
  pullQuoteContext?: string;
  donutTitle?: string;
  donutSubtitle?: string;
  donutData?: DonutDatum[];
  glossaryTitle?: string;
  glossary?: GlossaryItem[];
  checklistTitle?: string;
  actions?: ActionItem[];
  audienceTitle?: string;
  audiences?: string[];
  cheatSheet?: string[];
}

export interface GeneratedSummaryDeck {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookLanguage: BookLanguage;
  outputLanguage: BookLanguage;
  genre: GenreId;
  pageCount: 3 | 4 | 5;
  paletteId: DeckPaletteId;
  readingTime: string;
  coreThesis: string;
  editorialNote: string;
  generatedAt: string;
  pages: SummaryPage[];
}

export type SummaryViewLanguage = 'en' | 'bn' | 'both';

export interface BilingualSummaryDeck {
  id: string;
  bookId: string;
  bookTitle: string;
  bookAuthor: string;
  bookLanguage: BookLanguage;
  genre: GenreId;
  pageCount: 3 | 4 | 5;
  paletteId: DeckPaletteId;
  generatedAt: string;
  en: GeneratedSummaryDeck;
  bn: GeneratedSummaryDeck;
}

