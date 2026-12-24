export type Feed = 'faa' | 'metar';
export type Stamp = { feed: Feed; observed: number; fetched: number; failed: boolean };
export type Event = {
  airport: string; type: string; reason: string; kind: 'delay' | 'closure' | 'restriction' | 'scheduled';
  minDelay?: string; maxDelay?: string; trend?: string;
};
type RecordData = Record<string, unknown>;
const record = (v: unknown): v is RecordData => !!v && typeof v === 'object' && !Array.isArray(v);

export function utc(value: unknown): number {
  if (typeof value !== 'string') return NaN;
  // FAA's GMT field is not an ISO string. Normalize before parsing across JS engines.
  const normalized = value.replace(/^(\w{3}) (\w{3}) +(\d{1,2}) (\d{2}:\d{2}:\d{2}) (\d{4}) GMT$/, '$1, $3 $2 $5 $4 GMT');
  const n = Date.parse(normalized);
  if (!Number.isFinite(n)) return NaN;
  const d = new Date(n);
  const iso = d.toISOString();
  const [day, date, month, year, time] = d.toUTCString().split(' ');
  const faa = `${day.slice(0,3)} ${month} ${date} ${time} ${year} GMT`;
  return [iso, iso.replace('.000Z','Z'), faa, faa.replace(/ 0(\d) /,' $1 ')].includes(value) ? n : NaN;
}

export const formatUTC = (n: number) => new Date(n).toISOString().slice(0,19).replace('T',' ') + ' UTC';
export const windows = { faa: 5, metar: 90 };

export function freshness(s: Stamp, now: number) {
  if (![now,s.observed,s.fetched].every(Number.isFinite) || s.observed > s.fetched || s.fetched > now)
    return 'unavailable';
  if (s.failed) return 'failed';
  return now - s.observed >= windows[s.feed] * 60000 ? 'expired' : 'recent';
}

export function label(s: Stamp, now: number, dynamic = false) {
  const state = freshness(s,now);
  if (state === 'unavailable') return 'Status unavailable';
  const prefix = state === 'failed' ? 'Last verified report' : state === 'expired' ? 'Expired'
    : dynamic ? 'Recent report' : 'Snapshot';
  return prefix + ' · ' + formatUTC(s.observed);
}

function validEvent(e: unknown): e is Event {
  if (!record(e) || typeof e.airport !== 'string' || !/^[A-Z0-9]{3,4}$/.test(e.airport)
    || typeof e.reason !== 'string' || !e.reason.trim() || typeof e.type !== 'string'
    || ![e.minDelay,e.maxDelay,e.trend].every(v => v == null || typeof v === 'string')) return false;
  return e.kind === 'delay' ? /^(Ground Stop|Ground Delay|Arrival Delay|Departure Delay|Arrival\/Departure Delay)$/.test(e.type)
    : e.type === 'Airport Closure' && ['restriction','scheduled','closure'].includes(String(e.kind));
}

export function faaStatus(input: unknown, now: number, airport?: string) {
  const data = record(input) ? input : {};
  const rows = data.events;
  // A legacy row supports its own notice, never a negative result for another hub.
  const covered = !airport || (Array.isArray(data.coverage) ? data.coverage.includes(airport)
    : Array.isArray(rows) && rows.some(e => e?.airport === airport));
  const healthy = (!('observedAt' in data) || utc(data.observedAt) === utc(data.faaUpdateTime))
    && (data.parseOk === true || data.parseOk === undefined) && Array.isArray(rows) && rows.every(validEvent)
    && data.activeCount === rows.length && (rows.length > 0 || (data.parseOk === true && Array.isArray(data.coverage) && data.coverage.length > 0));
  const stamp: Stamp = { feed:'faa', observed: healthy && covered ? utc(data.faaUpdateTime) : NaN,
    fetched:utc(data.fetchedAt), failed:!!data.failedAt };
  const available = freshness(stamp,now) !== 'unavailable';
  const events: Event[] = available && healthy ? rows.filter(e => !airport || e.airport === airport) : [];
  const summary = (count:number, noun:string) => count + ' ' + noun + (count === 1 ? '' : 's');
  const result = { stamp, available, disruptions:events.filter(e => e.kind === 'delay' || e.kind === 'closure'),
    notices:events.filter(e => e.kind === 'restriction' || e.kind === 'scheduled') };
  return { ...result, counts: available ? summary(result.disruptions.length,'disruption') + ' · '
    + summary(result.notices.length,'notice') : '' };
}

// Older exports stored the rounded report hour. Resolve DDHHMMZ against nearby UTC dates.
function observation(row: RecordData, station: string) {
  if (typeof row.rawMetar !== 'string') return NaN;
  const tokens = row.rawMetar.trim().split(/\s+/);
  const i = tokens.indexOf(station);
  if (i < 0 || i > 2 || !/^(?:0[1-9]|[12]\d|3[01])(?:[01]\d|2[0-3])[0-5]\dZ$/.test(tokens[i+1])) return NaN;
  const group = tokens[i+1];
  const explicit = 'observedAt' in row;
  const anchor = utc(explicit ? row.observedAt : row.reportTime);
  if (!Number.isFinite(anchor)) return NaN;
  for (const offset of [0,-1,1]) {
    const d = new Date(anchor + offset * 86400000);
    d.setUTCHours(+group.slice(2,4), +group.slice(4,6), 0, 0);
    if (d.getUTCDate() === +group.slice(0,2) && Math.abs(+d-anchor) <= (explicit ? 0 : 3600000)) return +d;
  }
  return NaN;
}

const numeric = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null;
export function weather(input: unknown, hub: {iata:string; icao:string; shortName:string; state:string}, now:number) {
  const data = record(input) ? input : {};
  const matches = Array.isArray(data.hubs) ? data.hubs.filter(r => record(r) && r.iata === hub.iata) : [];
  const row: RecordData = matches.length === 1 && matches[0].icao === hub.icao ? matches[0] : {};
  const stamp: Stamp = { feed:'metar', fetched:utc(row.fetchedAt ?? data.fetchedAt),
    observed:data.parseOk === false ? NaN : observation(row,hub.icao), failed:!!data.failedAt || !!row.failedAt };
  const ok = freshness(stamp,now) !== 'unavailable';
  const field = (key:string) => ok ? numeric(row[key]) : null;
  const category = ok && typeof row.flightCategory === 'string' && /^(VFR|MVFR|IFR|LIFR)$/.test(row.flightCategory)
    ? row.flightCategory : 'Unavailable';
  return { iata:hub.iata, icao:hub.icao, name:hub.shortName, state:hub.state, stamp,
    flightCategory:category, rawMetar:ok ? String(row.rawMetar) : '',
    tempF:field('tempF'), tempC:field('tempC'), windKt:field('windKt'), gustKt:field('gustKt'),
    windDir:ok && row.windDir === 'VRB' ? 'Variable' : field('windDir'),
    visibilitySm:ok && typeof row.visibilitySm === 'string' ? row.visibilitySm : null,
    altimeterHpa:field('altimeterHpa') };
}
