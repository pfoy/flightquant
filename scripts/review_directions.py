"""Validation and route-mix diagnostics used by review_markets."""
import hashlib
import json
from collections import Counter, defaultdict
from itertools import combinations

if __package__:
    from . import route_cells as routes, stage_bts as stage
else:
    import route_cells as routes
    import stage_bts as stage

COUNTS = ('sched', 'canc', 'div', 'ontime', 'late', 'unknown')
RECONCILE = ('sched', 'canc', 'div', 'done', 'ontime', 'late')
require = stage.require


def validate_cell(row):
    """Check totals and histogram before pooling. Null scheduled hour is a separate bin."""
    hour = row['hour']
    require(hour is None or (type(hour) is int and 0 <= hour < 24), 'Invalid scheduled hour')
    counts = {k: row[k] for k in COUNTS}
    require(all(type(v) is int and v >= 0 for v in counts.values()) and counts['sched'], 'Invalid count')
    histogram = Counter()
    for minute, n in row['delayCounts']:
        require(type(minute) is int and type(n) is int and n > 0 and minute not in histogram,
                'Invalid signed delay histogram')
        histogram[minute] = n
    cell = routes.Cell(**counts, minutes=histogram)
    for k, v in cell.summary().items():
        require(type(row[k]) is type(v) and row[k] == v, f'Invalid cell {k}')
    timed_late = sum(n for minute, n in histogram.items() if minute >= 15)
    timed_early = row['timed'] - timed_late
    require(max(0, timed_late - cell.late) + max(0, timed_early - cell.ontime) <= cell.unknown,
            'Signed delays conflict with classifications')


def pct(n, d):
    return 100 * n / d if d else None


def audit_inputs(folder, manifest):
    """Link the partition manifest to a successful staging run and its unchanged candidate."""
    report = json.loads((folder/'report.json').read_text())
    require(report['status'] == 'overlap matches' and not report['errors'] and not report['revisions'],
            'Resolve archive errors and revisions first')
    raw = (folder/'candidate.json').read_bytes()
    require(hashlib.sha256(raw).hexdigest() == report['candidateSHA256'], 'Candidate changed')
    candidate = {r['month']: r for r in json.loads(raw)['months']}
    for month, info in manifest['months'].items():
        year, number = map(int, month.split('-'))
        require(info['url'] == stage.bts.URL.format(y=year, m=number), 'Unexpected BTS source URL')
        src = report['archives'][month]
        require(month in report['verifiedMonths'] and src.get('retrievedUTC') and
                all(src[k] == info[k] for k in ('retrievedUTC', 'rows', 'columns')),
                f'{month} archive provenance mismatch')
        stage.validate_receipt(month, src, info)
        require(info['national'] == candidate[month]['total'], f'{month} national mismatch')
    return candidate


def reconcile(candidate, month, airlines, origins):
    expected = candidate[month]
    require(airlines.keys() == expected['airlines'].keys(), f'{month} carrier membership')
    for group, actual in (('airlines', airlines), ('airports', origins)):
        for code, ref in expected[group].items():
            require(code in actual and all(ref[k] == n for k,n in actual[code].items()),
                    f'{month} {code} reconciliation')


def mix_comparisons(monthly):
    """Compare the same route-months twice, changing only the direction weights."""
    usable = defaultdict(dict)
    for (direction, month, carrier), cell in monthly.items():
        row = cell.summary()
        if row['done'] and not row['unknown']:
            usable[carrier][direction,month] = row
    for a, b in combinations(sorted(usable), 2):
        overlap = sorted(usable[a].keys() & usable[b].keys())
        shared = defaultdict(list)
        for route, month in overlap:
            shared[route].append(month)
        if len(shared) < 2:
            continue
        results = {}
        for carrier in (a, b):
            counts = {}
            for route, months in shared.items():
                rows = [usable[carrier][route,m] for m in months]
                counts['-'.join(route)] = {k:sum(r[k] for r in rows) for k in ('sched','done','ontime')}
            done = sum(r['done'] for r in counts.values())
            ontime = sum(r['ontime'] for r in counts.values())
            rates = [pct(r['ontime'], r['done']) for r in counts.values()]
            results[carrier] = dict(byDirection=counts, done=done, ontime=ontime,
                                    pooledPct=pct(ontime,done), equalDirectionPct=sum(rates)/len(rates))
        yield dict(sharedMonths={'-'.join(k):v for k,v in shared.items()}, reportingCarriers=results)
