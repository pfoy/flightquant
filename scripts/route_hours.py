"""Review local scheduled departure distributions against DOT Table 4."""
import csv
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
REFERENCE = ROOT / 'docs/flagships/departure-hours.csv'
BANDS = tuple(f'{h:02}' for h in range(6,23)) + ('23-05',)


def load_reference():
    reports = {r['month']:r['source'] for r in
               json.loads((ROOT/'src/data/operatorReports.json').read_text())['months']}
    result = defaultdict(dict)
    with REFERENCE.open(newline='') as stream:
        reader = csv.reader(stream)
        if next(reader) != ['month','page','airport',*BANDS,'total']:
            raise ValueError('Check Table 4 columns')
        for month, page, code, *values in reader:
            if (month not in reports or not re.fullmatch('[A-Z]{3}', code) or
                    code in result[month] or not page.isdigit() or int(page)<1 or
                    len(values)!=19 or not all(re.fullmatch(r'(?:[0-9]{1,2}\.[0-9]|100\.0)', x)
                                               for x in values)):
                raise ValueError(f'Check Table 4 row {month} {code}')
            result[month][code] = (reports[month]+'#page='+page,
                                   dict(zip((*BANDS,'total'), [int(x.replace('.','')) for x in values])))
    if not result or any(len(v)!=30 for v in result.values()):
        raise ValueError('Incomplete Table 4 coverage')
    return dict(result)


def band(hour):
    if hour is None:
        return None
    if type(hour) is not int or not 0 <= hour <= 23:
        raise ValueError('Invalid scheduled hour')
    return f'{hour:02}' if 6 <= hour <= 22 else '23-05'


class DepartureReview:
    def __init__(self):
        self.scheduled = Counter()
        self.ontime = Counter()

    def add(self, row):
        code = row['origin']
        n = row.get('onTimeDepartures')
        if type(n) is not int or not 0 <= n <= row['sched']-row['canc']:
            raise ValueError('Invalid departure count')
        for key in (band(row['hour']), 'total'):
            self.scheduled[code,key] += row['sched']
            self.ontime[code,key] += n

    def compare(self, month, reference):
        if month not in reference:
            return dict(status='uncovered')
        matched, empty, missing = 0, [], {}
        pages = set()
        for code,(url,rates) in reference[month].items():
            pages.add(url)
            if self.scheduled[code,None]:
                missing[code] = self.scheduled[code,None]
            for key, tenths in rates.items():
                schedules = self.scheduled[code,key]
                ontime = self.ontime[code,key]
                # Without a scheduled hour the all-day rate is still testable.
                if code in missing and key!='total':
                    continue
                if not schedules and key!='total' and tenths==0:
                    empty.append([code,key])
                    continue
                # One-decimal percentage, allowing either rounding of an exact half.
                if not schedules or 2*abs(1000*ontime - tenths*schedules) > schedules:
                    raise ValueError(f'{month} {code} Table 4 {key}: {ontime}/{schedules} vs {tenths/10:.1f}%')
                if key!='total':
                    matched += 1
        return dict(status='incomplete' if missing or empty else 'matched', pages=sorted(pages),
                    airportTotals=len(reference[month]), matchedBands=matched,
                    missingHours=missing, emptyBands=empty)
