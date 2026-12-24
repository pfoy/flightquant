"""Monthly BTS nonstop cells. Count each scheduled row exactly once."""
from collections import Counter, defaultdict
from dataclasses import dataclass, field
import re


def scheduled_hour(value):
    """Keep the BTS service date, including its midnight endpoint."""
    if value == '':
        return None
    if not re.fullmatch(r'\d{1,4}', value):
        raise ValueError(f'Bad CRSDepTime {value!r}')
    hour, minute = divmod(int(value), 100)
    if (hour, minute) == (24, 0):
        return 0
    if hour > 23 or minute > 59:
        raise ValueError(f'Bad CRSDepTime {value!r}')
    return hour


def percentile(histogram, p):
    """Nearest rank on signed minutes, including early flights."""
    if not 0 < p <= 100:
        raise ValueError('Percentile must be in (0,100]')
    rank = (sum(histogram.values()) * p + 99) // 100
    for minutes, n in sorted(histogram.items()):
        rank -= n
        if rank <= 0:
            return minutes
    return None


@dataclass
class Cell:
    sched: int = 0
    canc: int = 0
    div: int = 0
    ontime: int = 0
    late: int = 0
    unknown: int = 0
    minutes: Counter = field(default_factory=Counter)

    def add(self, row):
        self.sched += 1
        if row['Cancelled'].startswith('1'):
            self.canc += 1
            return
        if row['Diverted'].startswith('1'):
            self.div += 1
            return
        flag = row['ArrDel15']
        if not flag:
            self.unknown += 1
        elif flag.startswith('1'):
            self.late += 1
        else:
            self.ontime += 1
        raw = row['ArrDelay']
        if not raw:
            return
        if not re.fullmatch(r'-?\d+(?:\.0+)?', raw):
            raise ValueError(f'Invalid signed ArrDelay {raw!r}')
        delay = int(raw.split('.')[0])
        if flag and (delay >= 15) != flag.startswith('1'):
            raise ValueError('ArrDelay conflicts with ArrDel15')
        if row['ArrDelayMinutes'] and max(0, delay) != float(row['ArrDelayMinutes']):
            raise ValueError('ArrDelay conflicts with ArrDelayMinutes')
        self.minutes[delay] += 1

    def summary(self):
        done = self.sched - self.canc - self.div
        timed = sum(self.minutes.values())
        if self.ontime + self.late + self.unknown != done or timed > done:
            raise ValueError('Arrival accounting failed')
        return dict(sched=self.sched, canc=self.canc, div=self.div, done=done,
                    ontime=self.ontime, late=self.late, unknown=self.unknown,
                    timed=timed, missingMinutes=done-timed,
                    late60=sum(n for t,n in self.minutes.items() if t >= 60),
                    p50=percentile(self.minutes, 50), p90=percentile(self.minutes, 90),
                    p95=percentile(self.minutes, 95))


class Identities:
    """Hold code or ID changes for review, including across monthly partitions."""

    def __init__(self):
        self.by_code = {}
        self.by_id = {}

    def check(self, kind, code, ident):
        if not re.fullmatch('[1-9][0-9]*', ident) or not code or code != code.strip():
            raise ValueError(f'Invalid {kind} identity')
        if (self.by_code.setdefault((kind, code), ident) != ident or
                self.by_id.setdefault((kind, ident), code) != code):
            raise ValueError(f'Review changed DOT identity for {kind} {code} / {ident}')


class Partition:
    """Consumes the checked_rows stream in tandem with aggregate_rows."""
    required = {'OriginAirportID','DestAirportID','Dest','CRSDepTime',
                'DOT_ID_Reporting_Airline','ArrDelay','Flight_Number_Reporting_Airline'}

    def __init__(self, identities=None):
        self.identities = identities or Identities()
        self.unique_operations = 0
        self.cells = defaultdict(Cell)
        self.clock = Counter()
        self.on_time_departures = Counter()

    def observe(self, rows):
        # Input is one checked month. Keep only the keys until the stream ends.
        operations = set()
        for line, r in enumerate(rows, 2):
            if not self.cells and self.required - r.keys():
                raise ValueError(f'Missing route columns: {sorted(self.required-r.keys())}')
            if not re.fullmatch('[A-Z]{3}', r['Dest']) or r['Origin']==r['Dest']:
                raise ValueError('Invalid nonstop destination')
            ids = [r[k] for k in ('OriginAirportID','DestAirportID','DOT_ID_Reporting_Airline')]
            if ids[0]==ids[1]:
                raise ValueError('Invalid DOT identifiers')
            for field, ident in zip(('Origin','Dest','Reporting_Airline'), ids):
                self.identities.check('carrier' if field == 'Reporting_Airline' else 'airport', r[field], ident)
            number = r['Flight_Number_Reporting_Airline'].strip()
            if not re.fullmatch('[0-9]+', number) or not int(number):
                raise ValueError(f'Check reporting flight number at row {line}')
            # Changing a time, outcome or aircraft cannot establish another operation.
            key = (int(r['DayofMonth']), int(number), *(int(v) for v in ids))
            if key in operations:
                raise ValueError(f'Review repeated operation at row {line}, day/flight/origin/dest/carrier IDs {key}')
            operations.add(key)
            self.unique_operations += 1
            hour = scheduled_hour(r['CRSDepTime'])
            if hour is None:
                self.clock['missing'] += 1
            elif r['CRSDepTime']=='2400':
                self.clock['midnight2400'] += 1
            key = (r['Origin'],r['Dest'],r['Reporting_Airline'],*ids, -1 if hour is None else hour)
            if r['Cancelled'].startswith('0') and r['DepDel15'].startswith('0'):
                self.on_time_departures[key] += 1
            self.cells[key].add(r)
            yield r

    def export(self, airlines, airports, total):
        by_carrier, by_origin = defaultdict(Counter), defaultdict(Counter)
        for key, cell in sorted(self.cells.items()):
            o,d,carrier,oid,did,dot,hour = key
            summary = cell.summary()
            for k in ('sched','canc','div','done','ontime','late'):
                by_carrier[carrier][k] += summary[k]
            for k in ('sched','canc'):
                by_origin[o][k] += summary[k]
            by_origin[o]['ontime'] += self.on_time_departures[key]
            yield dict(onTimeDepartures=self.on_time_departures[key],origin=o,dest=d,reporting=carrier,originId=oid,destId=did,
                       reportingId=dot,hour=None if hour==-1 else hour,
                       **summary, delayCounts=sorted(cell.minutes.items()))
        for actual, expected in ((by_carrier,airlines),(by_origin,airports)):
            if actual.keys()!=expected.keys():
                raise ValueError('Route partition membership mismatch')
            for code, counts in actual.items():
                for k,v in counts.items():
                    if v!=expected[code][k]:
                        raise ValueError(f'Route partition mismatch {code} {k}')
        if sum(c.sched for c in self.cells.values())!=total['sched']:
            raise ValueError('Route partition schedule mismatch')
