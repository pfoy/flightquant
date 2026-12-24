"""Read-only directional market coverage audit for B0 route partitions."""
import argparse
import hashlib
import json
import re
from collections import Counter, defaultdict
from pathlib import Path

if __package__:
    from . import route_overlap, route_operators, route_hours
    from . import review_directions as checks
    from .route_cells import Cell, Identities
    from .stage_bts import require, window
else:
    import route_overlap, route_operators, route_hours
    import review_directions as checks
    from route_cells import Cell, Identities
    from stage_bts import require, window

PAIRS = [('ORD','LGA'), ('SFO','LAX'), ('JFK','LAX')]
ROUTES = [route for a,b in PAIRS for route in ((a,b),(b,a))]
COUNTS = checks.COUNTS


def merge(cell, row):
    for k in COUNTS:
        setattr(cell,k,getattr(cell,k)+row[k])
    cell.minutes.update(dict(row['delayCounts']))


def summary(cell):
    if not cell.sched:
        return None
    r = cell.summary()
    for label, top, base in [('cancelPct','canc','sched'),('onTimePct','ontime','done'),
                             ('late60Pct','late60','timed')]:
        r[label] = 100*r[top]/r[base] if r[base] else None
    return r


def review(directory, *, audit=None, fixture=False):
    require(not (audit and fixture), "Fixture cannot be an archive review")
    raw = (directory/'manifest.json').read_bytes()
    manifest = json.loads(raw)
    require(manifest.get('schema')==3, 'Unexpected route schema')
    months = sorted(manifest['months'])
    require(0<len(months)<=13 and months==window(months[-1],len(months)), 'Nonconsecutive months')
    candidate = checks.audit_inputs(audit,manifest) if audit else None
    monthly = defaultdict(Cell)
    route_month_carriers = defaultdict(Cell)
    route_month_windows = defaultdict(Cell)
    totals, network, carriers, hours = (defaultdict(Cell) for _ in range(4))
    registry = Identities()
    identities = registry.by_code
    references = route_hours.load_reference() if candidate else {}
    departure_evidence = {}
    missing = []
    for month in months:
        meta = manifest['months'][month]
        require('Flight_Number_Reporting_Airline' in meta['columns'] and
                meta.get('uniqueOperations') == meta['rows'], month + ' operation evidence mismatch')
        airlines, origins = defaultdict(Counter), defaultdict(Counter)
        fingerprint = hashlib.sha256()
        if not meta.get('retrievedUTC'):
            missing.append(month)
        path = directory/(month+'.jsonl')
        departures = route_hours.DepartureReview()
        national = Counter()
        missing_hour = 0
        seen = set()
        with path.open('rb') as stream:
            for line in stream:
                fingerprint.update(line)
                row = json.loads(line)
                route = row['origin'],row['dest']
                carrier = row['reporting']
                hour = row['hour']
                require(route[0]!=route[1] and row['originId']!=row['destId'] and carrier.strip()
                        and all(re.fullmatch('[A-Z]{3}', code) for code in route), 'Invalid route')
                for code, ident in [('origin','originId'),('dest','destId'),('reporting','reportingId')]:
                    registry.check('carrier' if code=='reporting' else 'airport',row[code],row[ident])
                key = route, carrier, hour
                require(key not in seen,'Duplicate monthly cell')
                seen.add(key)
                checks.validate_cell(row)
                departures.add(row)
                if hour is None:
                    missing_hour += row['sched']
                for k in checks.RECONCILE:
                    national[k] += row[k]
                    if candidate:
                        airlines[carrier][k] += row[k]
                if candidate:
                    origins[route[0]]['ontime'] += row['onTimeDepartures']
                    for k in ('sched','canc'):
                        origins[route[0]][k] += row[k]
                merge(network[carrier],row)
                if route in ROUTES:
                    merge(monthly[route,month],row)
                    merge(route_month_carriers[route,month,carrier],row)
                    merge(route_month_windows[route,month,carrier,route_overlap.window_label(hour)],row)
                    merge(totals[route],row)
                    merge(carriers[route,carrier],row)
                    merge(hours[route,hour],row)
        require(fingerprint.hexdigest()==meta['outputSHA256'], 'Partition hash mismatch')
        require(len(seen)==meta['cells'] and national['sched']==meta['rows']>0, 'Incomplete partition')
        require(all(national[k]==meta['national'][k] for k in checks.RECONCILE),
                'National reconciliation failed')
        require(missing_hour == meta['clock'].get('missing', 0), 'Missing scheduled hour mismatch')
        if candidate:
            checks.reconcile(candidate,month,airlines,origins)
            departure_evidence[month] = departures.compare(month,references)
    markets = {}
    for route in ROUTES:
        observed = {m:summary(monthly[route,m]) for m in months}
        by_carrier = {c:dict(market=summary(cell),network=summary(network[c]),
                             months={m:summary(route_month_carriers.get((route,m,c),Cell())) for m in months})
                      for (r,c),cell in carriers.items() if r==route}
        by_hour = {('unknown' if h is None else f'{h:02d}'):summary(cell)
                   for (r,h),cell in hours.items() if r==route}
        markets['-'.join(route)] = dict(monthsWithRecords=sum(v is not None for v in observed.values()),
            aggregate=summary(totals[route]),months=observed,reportingCarriers=by_carrier,localHours=by_hour)
    scope = 'synthetic fixture' if fixture else ('archive totals reconciled' if audit else 'unverified input')
    ids = {code:v for (kind,code),v in identities.items() if kind=='carrier'}
    operators = route_operators.check_operators(months,candidate,ids) if candidate else None
    return dict(operatorEvidence=operators, departureEvidence=departure_evidence if candidate else None, status='review only',scope=scope,publishable=False,months=months,
                uniqueOperations={m:manifest['months'][m]['uniqueOperations'] for m in months},
                manifestSHA256=hashlib.sha256(raw).hexdigest(),
                missingReceipts=missing,markets=markets,
                airportIds={code:v for (kind,code),v in identities.items() if kind=='airport'},
                reportingIds=ids,
                pairedReview=route_overlap.annual_review(months,route_month_carriers,route_month_windows),
                mixChecks=list(checks.mix_comparisons(route_month_carriers)))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument('--audit', type=Path, help='Completed BTS staging directory with report and candidate')
    mode.add_argument('--fixture', action='store_true', help='Label inputs as synthetic')
    args = parser.parse_args()
    print(json.dumps(review(args.directory,audit=args.audit,fixture=args.fixture),indent=2,allow_nan=False))
