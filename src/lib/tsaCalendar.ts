type Lookup = (date: string) => number | undefined;

export function thanksgiving(year: number) {
  const first = new Date(Date.UTC(year, 10, 1));
  first.setUTCDate(22 + (4 - first.getUTCDay() + 7) % 7);
  return first.toISOString().slice(0, 10);
}

function offset(date: string, days: number) {
  const d = new Date(date + 'T00:00:00Z');
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export function coverage(start: string, days: number, latest: string, get: Lookup) {
  const observations = Array.from({length: days}, (_, i) => {
    const date = offset(start, i);
    const value = date <= latest ? get(date) : undefined;
    const count = value !== undefined && Number.isSafeInteger(value) && value > 0 ? value : undefined;
    const status = count !== undefined ? 'Reported' : date > latest ? 'Beyond snapshot' : 'Missing';
    return {date, count, status};
  });
  const reported = observations.filter(o => o.count !== undefined).length;
  const missing = observations.filter(o => o.status === 'Missing').length;
  const complete = reported === days;
  const total = complete ? observations.reduce((sum,o) => sum + o.count!, 0) : undefined;
  return {observations, reported, missing, pending: days - reported - missing, total};
}

export function thanksgivingWeek(year: number, latest: string, get: Lookup) {
  const holiday = thanksgiving(year);
  const week = coverage(offset(holiday, -2), 7, latest, get);
  const rows = week.observations.map((observation, index) => {
    // Skip the immediately preceding week so the comparison excludes the holiday lead-up.
    const reference = [5,4,3,2].map(n => coverage(offset(observation.date, -7*n), 1, latest, get).observations[0]);
    const measured = reference.filter(r => r.count !== undefined).length;
    const average = measured === 4 ? reference.reduce((sum,r) => sum + r.count!,0) / 4 : undefined;
    const change = average && observation.count !== undefined ? (observation.count / average - 1) * 100 : undefined;
    return {...observation, relative: index - 2, reference, measured, average, change};
  });
  const peak = week.total === undefined ? undefined : Math.max(...rows.map(r => r.count!));
  return {...week, rows, year, holiday, peaks: rows.filter(r => peak !== undefined && r.count === peak)};
}

// Validate dates before calendar arithmetic. A gap is valid, an ambiguous count is not.
export function dailyRows(input: Record<string, unknown[][]>) {
  const result: Record<string, [string, number][]> = {};
  for (const [year, rows] of Object.entries(input)) {
    if (!/^\d{4}$/.test(year) || !rows.length) throw new Error('Invalid TSA year '+year);
    let previous = '';
    result[year] = rows.map(row => {
      const [date, count] = row;
      if (row.length !== 2 || typeof date !== 'string' || !date.startsWith(year+'-') ||
          !/^\d{4}-\d{2}-\d{2}$/.test(date) || !Number.isFinite(Date.parse(date)) ||
          offset(date,0) !== date || date <= previous ||
          typeof count !== 'number' || !Number.isSafeInteger(count) || count <= 0) {
        throw new Error('Invalid or out-of-order TSA record for '+year+' after '+previous);
      }
      previous = date;
      return [date,count];
    });
  }
  return result;
}
