/**
 * Evergreen deep content (pipeline/evergreen/EVERGREEN.md). A thin page listed in THIN_PAGES is rendered
 * `noindex, follow` and left out of the sitemap until a rewrite exists at
 * src/data/<section>-deep/<slug>.json; adding that file re-indexes the page automatically.
 */
export interface DeepSection {
  h: string;
  paras: string[];
  table?: { caption?: string; headers: string[]; rows: string[][] };
}
export interface DeepContent {
  slug: string;
  updated: string; // YYYY-MM-DD, shown as "Last reviewed"
  title?: string;
  metaDescription?: string;
  sections: DeepSection[];
  faqs?: { q: string; a: string }[];
  sources: { title: string; url: string; publisher?: string }[];
}

const airlineDeep = import.meta.glob<DeepContent>('../data/airline-deep/*.json', { eager: true, import: 'default' });

const DEEP: Record<string, Record<string, DeepContent>> = {
  airlines: Object.fromEntries(Object.values(airlineDeep).map((d) => [d.slug, d])),
};

/** Measured with pipeline/evergreen/dupe_check.py -v on 2026-12-13: under 250 words unique to the page. */
export const THIN_PAGES: Record<string, string[]> = {
  airlines: ['hlt', 'bkng', 'mar', 'abnb', 'ccl', 'rcl', 'aal'],
};

export function getDeep(section: string, slug: string): DeepContent | undefined {
  return DEEP[section]?.[slug];
}

export function isNoindex(section: string, slug: string): boolean {
  return (THIN_PAGES[section] ?? []).includes(slug) && !getDeep(section, slug);
}
