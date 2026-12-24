// BTS Reporting Carrier On-Time Performance, aggregated by scripts/bts_ontime.py into src/data/ontime.json.
import data from '../data/ontime.json';

export type Rec = {
  sched: number; canc: number; div: number; done: number; ontime: number; late: number; lateMin: number;
  causes?: number[]; cancCodes?: Record<string, number>;
};
type Month = { month: string; total: Rec; airlines: Record<string, Rec>; airports: Record<string, Rec> };

export const source = data as unknown as {
  source: string; sourceUrl: string; fileUrl: string; updated: string; causes: string[];
  airportCities: Record<string, string>; months: Month[];
};
export const btsOverview='https://www.bts.gov/explore-topics-and-geography/topics/airline-time-performance-and-causes-flight-delays';
export const months = source.months;
export const latest = months[months.length - 1];
export const yearAgo = months.find((m) => m.month === shiftMonth(latest.month, -12));
export const last12 = months.filter((m) => m.month > shiftMonth(latest.month, -12));

export const AIRLINES: Record<string, string> = {
  AA: 'American Airlines', AS: 'Alaska Airlines', B6: 'JetBlue', DL: 'Delta Air Lines', F9: 'Frontier Airlines',
  G4: 'Allegiant Air', HA: 'Hawaiian Airlines', MQ: 'Envoy Air', NK: 'Spirit Airlines', OH: 'PSA Airlines',
  OO: 'SkyWest Airlines', UA: 'United Airlines', WN: 'Southwest Airlines', YX: 'Republic Airways',
  '9E': 'Endeavor Air', QX: 'Horizon Air', ZW: 'Air Wisconsin', C5: 'CommuteAir', G7: 'GoJet', PT: 'Piedmont Airlines',
};
// Regional carriers fly under a mainline brand.
export const BRAND: Record<string, string> = {
  MQ: 'American Eagle', OH: 'American Eagle', YX: 'American Eagle, Delta Connection and United Express',
  OO: 'Delta Connection, United Express, American Eagle and Alaska', '9E': 'Delta Connection', QX: 'Alaska',
  ZW: 'United Express', C5: 'United Express', G7: 'United Express', PT: 'American Eagle',
};
export const TICKER: Record<string, string> = { AA: 'aal', DL: 'dal', UA: 'ual', WN: 'luv', AS: 'alk', B6: 'jblu' };
export const CANC_CODES: Record<string, string> = { A: 'Airline', B: 'Weather', C: 'National Aviation System', D: 'Security' };

export function shiftMonth(ym: string, n: number) {
  const [y, m] = ym.split('-').map(Number);
  const d = new Date(Date.UTC(y, m - 1 + n, 1));
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`;
}
export const monthName = (ym: string, short = false) =>
  new Date(ym + '-01T00:00:00Z').toLocaleDateString('en-US', { timeZone: 'UTC', month: short ? 'short' : 'long', year: 'numeric' });

export const onTimePct = (r?: Rec) => (r && r.done ? (100 * r.ontime) / r.done : undefined);
export const cancPct = (r?: Rec) => (r && r.sched ? (100 * r.canc) / r.sched : undefined);
export const avgLate = (r?: Rec) => (r && r.late ? r.lateMin / r.late : undefined);

export function sumRecs(recs: (Rec | undefined)[]): Rec {
  const out: Rec = { sched: 0, canc: 0, div: 0, done: 0, ontime: 0, late: 0, lateMin: 0, causes: [0, 0, 0, 0, 0], cancCodes: {} };
  for (const r of recs) {
    if (!r) continue;
    for (const k of ['sched', 'canc', 'div', 'done', 'ontime', 'late', 'lateMin'] as const) out[k] += r[k];
    r.causes?.forEach((v, i) => (out.causes![i] += v));
    for (const [c, n] of Object.entries(r.cancCodes ?? {})) out.cancCodes![c] = (out.cancCodes![c] ?? 0) + n;
  }
  return out;
}

export type Row = { code: string; name: string; r: Rec; ot: number; prior?: number; canc: number; late?: number };
function rank(minFlights: number, prior?: (code: string) => number | undefined) {
  return (m: Record<string, Rec>, names: (c: string) => string): Row[] =>
    Object.entries(m)
      .filter(([, r]) => r.sched >= minFlights)
      .map(([code, r]) => ({ code, name: names(code), r, ot: onTimePct(r)!, prior: prior?.(code), canc: cancPct(r)!, late: avgLate(r) }))
      .sort((a, b) => b.ot - a.ot);
}

export const airlineName = (c: string) => AIRLINES[c] ?? c;
export const airportName = (c: string) => source.airportCities[c] ?? c;

export const airlineLatest = rank(1000, (c) => onTimePct(yearAgo?.airlines[c]))(latest.airlines, airlineName);
export const airline12: Row[] = (() => {
  const codes = new Set(last12.flatMap((m) => Object.keys(m.airlines)));
  const m: Record<string, Rec> = {};
  for (const c of codes) m[c] = sumRecs(last12.map((x) => x.airlines[c]));
  return rank(10000)(m, airlineName);
})();
export const airportLatest = rank(1000, (c) => onTimePct(yearAgo?.airports[c]))(latest.airports, airportName);
export const total12 = sumRecs(last12.map((m) => m.total));

export const fmtP = (p?: number, dp = 1) => (p === undefined || !Number.isFinite(p) ? 'n/a' : `${p.toFixed(dp)}%`);
export const fmtPP = (p?: number) => (p === undefined || !Number.isFinite(p) ? 'n/a' : `${p >= 0 ? '+' : ''}${p.toFixed(1)} pts`);
export const fmtN = (n?: number) => (n === undefined ? 'n/a' : Math.round(n).toLocaleString('en-US'));
