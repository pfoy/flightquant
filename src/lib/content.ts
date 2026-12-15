import newsItems from '../data/news.json';
import type { ChartSpec } from '../components/ChartFigure.astro';
import guideItems from '../data/guides.json';

/** Cover photo credit (Wikimedia Commons or a US government source). */
export interface ImageCredit {
  author: string;
  license: string;
  licenseUrl?: string;
  sourceUrl: string;
  /** AI-generated cover (Gemini); rendered as an illustration credit, not a photo credit */
  ai?: boolean;
}

/** One in-article visual, rendered after body paragraph `after` (0-indexed). See pipeline/WRITER_BRIEF.md. */
export interface StoryVisual {
  after: number;
  figure?: { src: string; alt?: string; caption?: string; source?: string; sourceUrl?: string };
  embed?: { type: 'x' | 'youtube'; url: string; caption?: string };
  quote?: { text: string; attribution?: string; role?: string };
  chart?: ChartSpec;
  table?: { caption?: string; headers: string[]; rows: string[][] };
}

export interface NewsArticle {
  slug: string;
  title: string;
  category: string;
  publishedAt: string;
  readTime: string;
  author: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  keyTakeaways: string[];
  body: string[];
  sources: { label: string; url: string }[];
  imageCredit?: ImageCredit;
  visuals?: StoryVisual[];
  updates?: { date: string; text: string }[];
}

export interface GuideArticle {
  slug: string;
  title: string;
  category: string;
  updatedAt: string;
  readTime: string;
  image: string;
  imageAlt: string;
  excerpt: string;
  keyFacts: { label: string; value: string }[];
  sections: { heading: string; paragraphs: string[]; bullets?: string[] }[];
  table?: {
    caption: string;
    headers: string[];
    rows: string[][];
  };
  faqs?: { question: string; answer: string }[];
  sources?: { label: string; citation: string; url: string }[];
  relatedLinks?: { label: string; href: string }[];
  imageCredit?: ImageCredit;
}

/**
 * The six fixed news desks. Every story's `category` must be one of these names (pipeline/news_qa.py
 * enforces it; pipeline/WRITER_BRIEF.md lists them for writers). The homepage (FlightDesks.astro) and
 * /news/ render one section per desk.
 */
export const DESKS = [
  { id: 'airlines-routes', code: 'NET', name: 'Airlines & Routes' },
  { id: 'airports-operations', code: 'OPS', name: 'Airports & Operations' },
  { id: 'fleet-orders', code: 'FLT', name: 'Fleet & Orders' },
  { id: 'tsa-demand', code: 'TSA', name: 'TSA & Demand' },
  { id: 'airline-finance', code: 'FIN', name: 'Airline Finance' },
  { id: 'passenger-rights-loyalty', code: 'PAX', name: 'Passenger Rights & Loyalty' },
] as const;

export function deskId(category: string): string {
  return DESKS.find((d) => d.name === category)?.id ?? category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
}

export function getAllNews(): NewsArticle[] {
  return [...(newsItems as unknown as NewsArticle[])].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt)
  );
}

export function getAllGuides(): GuideArticle[] {
  return [...(guideItems as unknown as GuideArticle[])];
}

export function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
