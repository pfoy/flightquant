type Lookup = (date: string) => number | undefined;
const day = 86_400_000;

// Compare identical numbers of consecutive weekdays. Never impute an archive gap.
export function screeningSpan(end: string, days: number, get: Lookup, weeksBack = 0) {
  const last = Date.parse(end + 'T00:00:00Z') - weeksBack * 7 * day;
  const date = (i: number) => new Date(last - day * i).toISOString().slice(0, 10);
  let reported = 0;
  let sum = 0;
  for (let i = 0; i < days; i++) {
    const n = get(date(i));
    if (n !== undefined && Number.isSafeInteger(n) && n > 0) {
      reported++;
      sum += n;
    }
  }
  return {start: date(days - 1), end: date(0), reported, total: reported === days ? sum : undefined};
}

export function throughDate(end: string, get: Lookup) {
  const days = 1 + (Date.parse(end) - Date.parse(end.slice(0,4) + '-01-01')) / day;
  const current = screeningSpan(end, days, get);
  const previous = screeningSpan(end, days, get, 52);
  const total = current.total;
  const prior = previous.total;
  const yoy = total && prior ? (total / prior - 1) * 100 : undefined;
  return {days, current, previous, total, prior, yoy};
}
