/**
 * TSA checkpoint tracker math. Source: src/data/tsa_daily.json (written by scripts/fetch_data.py from
 * tsa.gov/travel/passenger-volumes and its /<year> archive pages).
 * Year-over-year compares the same weekday 364 days earlier (TSA's own convention).
 * The 2019 baseline compares the same weekday 365 weeks (2,555 days) earlier.
 */
import daily from '../data/tsa_daily.json';

const DAY = 86_400_000;
const series = new Map<string, number>();
for (const rows of Object.values(daily.years as Record<string, [string, number][]>)) {
  for (const [d, n] of rows) series.set(d, n);
}

export const parse = (iso: string) => new Date(iso + 'T00:00:00Z');
export const iso = (d: Date) => d.toISOString().slice(0, 10);
export const shift = (isoDate: string, days: number) => iso(new Date(parse(isoDate).getTime() + days * DAY));
export const get = (isoDate: string) => series.get(isoDate);
const pct = (a: number, b: number) => ((a - b) / b) * 100;

export const years = Object.keys(daily.years).sort().reverse(); // ['2026','2025','2024','2019']
export const curYear = years[0];
export const priorYear = String(Number(curYear) - 1);
export const fetchedAt = daily.fetchedAt;
const curRows = (daily.years as Record<string, [string, number][]>)[curYear];
export const latestDate = curRows[curRows.length - 1][0];

function sumRange(endIso: string, n: number, offset = 0): number | undefined {
  let s = 0;
  for (let i = 0; i < n; i++) {
    const v = get(shift(endIso, -i - offset));
    if (v === undefined) return undefined;
    s += v;
  }
  return s;
}

export interface Window {
  label: string;
  days: number;
  sum: number;
  sumPrior?: number;
  avg: number;
  avgPrior?: number;
  yoy?: number;
  avg2019?: number;
  vs2019?: number;
}
export function rollingWindow(days: number, label: string, end = latestDate): Window {
  const cur = sumRange(end, days)!;
  const prior = sumRange(end, days, 364);
  const base = sumRange(end, days, 2555);
  return {
    label,
    days,
    sum: cur,
    sumPrior: prior,
    avg: Math.round(cur / days),
    avgPrior: prior ? Math.round(prior / days) : undefined,
    yoy: prior ? pct(cur, prior) : undefined,
    avg2019: base ? Math.round(base / days) : undefined,
    vs2019: base ? pct(cur, base) : undefined,
  };
}

export const latest = {
  date: latestDate,
  n: get(latestDate)!,
  priorDate: shift(latestDate, -364),
  prior: get(shift(latestDate, -364)),
  base2019Date: shift(latestDate, -2555),
  base2019: get(shift(latestDate, -2555)),
};

// Year to date: Jan 1 .. latest date, vs the same weekday-aligned span a year earlier.
const ytdDays = curRows.map(([d]) => d);
export const ytd = (() => {
  const total = ytdDays.reduce((s, d) => s + get(d)!, 0);
  const prior = ytdDays.reduce((s, d) => s + (get(shift(d, -364)) ?? 0), 0);
  // Calendar-aligned (Jan 1 .. same month/day) for the older years, to keep the comparison simple.
  const cal = (y: string) =>
    ytdDays.reduce((s, d) => s + (get(`${y}${d.slice(4)}`) ?? 0), 0);
  return { days: ytdDays.length, total, prior, yoy: pct(total, prior), y2024: cal('2024'), y2019: cal('2019') };
})();

// Monthly totals per year
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function monthTotals(y: string) {
  const rows = (daily.years as Record<string, [string, number][]>)[y] ?? [];
  const out: { total: number; days: number }[] = MONTHS.map(() => ({ total: 0, days: 0 }));
  for (const [d, n] of rows) {
    const m = Number(d.slice(5, 7)) - 1;
    out[m].total += n;
    out[m].days += 1;
  }
  return out;
}
export const daysInMonth = (y: number, m: number) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();

// Weekly chart: average daily volume for each week of the year (weeks start Jan 1, Jan 8, ...).
export function weeklyAverages(y: string): number[] {
  const out: number[] = [];
  for (let w = 0; w < 52; w++) {
    const start = shift(`${y}-01-01`, w * 7);
    let s = 0;
    let n = 0;
    for (let i = 0; i < 7; i++) {
      const v = get(shift(start, i));
      if (v !== undefined) {
        s += v;
        n++;
      }
    }
    if (n < 7) break; // stop at the first incomplete week
    out.push(Math.round(s / 7));
  }
  return out;
}

export function topDays(n = 10) {
  return [...series.entries()].sort((a, b) => b[1] - a[1]).slice(0, n);
}
export function topDaysYear(y: string, n = 5) {
  return [...series.entries()].filter(([d]) => d.startsWith(y)).sort((a, b) => b[1] - a[1]).slice(0, n);
}

// Weekday pattern for the current year (Mon..Sun average)
export const WEEKDAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export function weekdayAverages(y: string) {
  const acc = WEEKDAYS.map(() => ({ s: 0, n: 0 }));
  for (const [d, v] of series) {
    if (!d.startsWith(y)) continue;
    const wd = parse(d).getUTCDay();
    acc[wd].s += v;
    acc[wd].n++;
  }
  return acc.map((a, i) => ({ day: WEEKDAYS[i], avg: Math.round(a.s / a.n) }));
}

// Holiday periods, defined the same way every year.
function thanksgiving(y: number) {
  const nov1 = new Date(Date.UTC(y, 10, 1));
  const firstThu = 1 + ((4 - nov1.getUTCDay() + 7) % 7);
  return `${y}-11-${String(firstThu + 21).padStart(2, '0')}`;
}
function lastMonday(y: number, m: number) {
  const last = new Date(Date.UTC(y, m + 1, 0));
  return iso(new Date(last.getTime() - ((last.getUTCDay() + 6) % 7) * DAY));
}
function firstMonday(y: number, m: number) {
  const first = new Date(Date.UTC(y, m, 1));
  return iso(new Date(first.getTime() + ((8 - first.getUTCDay()) % 7) * DAY));
}
export interface Period {
  year: number;
  start: string;
  end: string;
  total?: number;
  days: number;
}
function period(start: string, days: number, year: number): Period {
  let s = 0;
  for (let i = 0; i < days; i++) {
    const v = get(shift(start, i));
    if (v === undefined) return { year, start, end: shift(start, days - 1), days };
    s += v;
  }
  return { year, start, end: shift(start, days - 1), total: s, days };
}
export const HOLIDAYS = [
  {
    name: 'Memorial Day weekend',
    rule: 'Friday through Memorial Day Monday (4 days)',
    get: (y: number) => period(shift(lastMonday(y, 4), -3), 4, y),
  },
  {
    name: 'Labor Day weekend',
    rule: 'Friday through Labor Day Monday (4 days)',
    get: (y: number) => period(shift(firstMonday(y, 8), -3), 4, y),
  },
  {
    name: 'Thanksgiving week',
    rule: 'Tuesday before Thanksgiving through the Monday after (7 days)',
    get: (y: number) => period(shift(thanksgiving(y), -2), 7, y),
  },
  {
    name: 'Year-end holidays',
    rule: 'December 18 through January 4 (18 days), labeled by the December year',
    get: (y: number) => period(`${y}-12-18`, 18, y),
  },
];
export const holidayYears = years.map(Number);

export function fmtDate(isoDate: string, withYear = true) {
  return parse(isoDate).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(withYear ? { year: 'numeric' } : {}),
  });
}
export const fmtPct = (p?: number) => (p === undefined || !Number.isFinite(p) ? 'n/a' : `${p >= 0 ? '+' : ''}${p.toFixed(1)}%`);
export const fmtN = (n?: number) => (n === undefined ? 'n/a' : n.toLocaleString('en-US'));
export const fmtM = (n?: number, dp = 2) => (n === undefined ? 'n/a' : `${(n / 1e6).toFixed(dp)}M`);
