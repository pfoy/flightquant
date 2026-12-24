"""Shared-month checks for pairs of options on the same directional route."""
from collections import defaultdict
from itertools import combinations, product

if __package__:
    from .stage_bts import require, window
else:
    from stage_bts import require, window

DEFAULT = (100, 3)
TRIALS = tuple(product((50, 100, 200), (1, 3, 6)))
FIELDS = ('sched', 'canc', 'div', 'done', 'ontime', 'late', 'unknown',
          'timed', 'missingMinutes', 'late60')
# Metric, numerator, denominator, missing outcome count.
METRICS = (
    ('cancellation', 'canc', 'sched', None),
    ('onTimeArrival', 'ontime', 'done', 'unknown'),
    ('arrival60Plus', 'late60', 'timed', 'missingMinutes'),
)


def validate(r):
    require(all(type(r[k]) is int and r[k] >= 0 for k in FIELDS), 'Invalid monthly count')
    require(r['sched'] > 0 and r['sched'] == r['canc'] + r['div'] + r['done']
            and r['done'] == r['ontime'] + r['late'] + r['unknown']
            and r['done'] == r['timed'] + r['missingMinutes']
            and r['late60'] <= min(r['timed'], r['late'] + r['unknown']),
            'Monthly counts do not reconcile')


def pool(series, months):
    return {k: sum(series[m][k] for m in months) for k in FIELDS}


def rate(row, top, base):
    return 100 * row[top] / row[base] if row[base] else None


def bounds(row, top, base, missing):
    """Extreme assignments of every missing outcome, not confidence intervals."""
    denominator = row['done'] if missing else row[base]
    if not denominator:
        return None
    gap = row[missing] if missing else 0
    upper = row[top] + gap
    if top == 'late60':
        upper = min(upper, row['late'] + row['unknown'])
    return [100 * n / denominator for n in (row[top], upper)]


def assess(series, months, totals, top, base, missing):
    min_n, min_months = DEFAULT
    reasons = []
    if len(months) < min_months:
        reasons.append('too few shared months')
    if min(r['sched'] for r in totals) < min_n:
        reasons.append('too few shared schedules')
    if base != 'sched':
        # A large schedule can have very few measured outcomes.
        if min(r[base] for r in totals) < min_n:
            reasons.append('too few measured outcomes')
        if sum(all(s[m][base] for s in series) for m in months) < min_months:
            reasons.append('too few shared outcome months')
    if missing and any(r[missing] for r in totals):
        reasons.append('missing outcomes')
    result = dict(eligible=not reasons, reasons=reasons,
                  denominators=[r[base] for r in totals],
                  possiblePct=None, ratesPct=None, differencePoints=None, omitOneMonthRange=None,
                  sensitiveMonths=None, equalMonthPoints=None, sensitiveWeights=None)
    if reasons == ['missing outcomes']:
        result['possiblePct'] = [bounds(r, top, base, missing) for r in totals]
    if reasons:
        return result
    rates = [rate(r, top, base) for r in totals]
    result.update(ratesPct=rates, differencePoints=rates[0]-rates[1])
    # Diagnostic only. Reduced samples do not requalify as annual comparisons.
    differences = []
    for m in months:
        revised = [100 * (r[top]-s[m][top]) / (r[base]-s[m][base])
                   for s, r in zip(series, totals)]
        differences.append(revised[0] - revised[1])
    result['omitOneMonthRange'] = [min(differences), max(differences)]
    def sign(value):
        return (value > 1e-10) - (value < -1e-10)
    # Give each shared month one vote. Never silently drop a zero denominator.
    if all(s[m][base] for m in months for s in series):
        gaps = [rate(series[0][m], top, base) - rate(series[1][m], top, base) for m in months]
        result['equalMonthPoints'] = sum(gaps) / len(gaps)
        result['sensitiveWeights'] = sign(result['equalMonthPoints']) != sign(result['differencePoints'])
    result['sensitiveMonths'] = [m for m, delta in zip(months, differences)
                                 if sign(delta) != sign(result['differencePoints'])]
    return result


def compare(left, right, calendar):
    require(len(calendar) == 12 and calendar == window(calendar[-1], 12),
            'Annual comparisons require twelve consecutive partitions')
    series = (left, right)
    for s in series:
        require(set(s) <= set(calendar), 'Unexpected month')
        for r in s.values():
            if r is not None:
                validate(r)
    shared = [m for m in calendar if all(s.get(m) is not None for s in series)]
    matched = [pool(s, shared) for s in series]
    observed = [[m for m in calendar if s.get(m) is not None] for s in series]
    return dict(sharedMonths=shared, observedMonths=observed,
                fullSchedules=[sum(s[m]['sched'] for m in seen) for s, seen in zip(series, observed)],
                matchedCounts=matched if shared else None,
                metrics={key: assess(series, shared, matched, top, base, missing)
                         for key, top, base, missing in METRICS})


def review_groups(calendar, groups):
    """Input is one mapping of option to month to summary per like-for-like group."""
    if len(calendar) != 12:
        return dict(status='requires 12 months', pairs=[], sensitivity=[])
    require(calendar == window(calendar[-1], 12), 'Invalid comparison calendar')
    pairs = []
    for group, options in sorted(groups.items()):
        for a,b in combinations(sorted(options), 2):
            result = compare(options[a], options[b], calendar)
            pairs.append(dict(group=group, options=[a,b], **result))
    sensitivity = []
    for schedules, months in TRIALS:
        eligible = sum(len(p['sharedMonths']) >= months and
                       all(r['sched'] >= schedules for r in p['matchedCounts']) for p in pairs)
        sensitivity.append(dict(minSchedules=schedules, minSharedMonths=months,
                                passingSchedulePairs=eligible, totalPairs=len(pairs)))
    return dict(status='review only', minSchedules=DEFAULT[0], minSharedMonths=DEFAULT[1],
                pairs=pairs, sensitivity=sensitivity)


def annual_review(months, monthly_carriers, monthly_windows):
    """Match carriers within one direction and windows within one reporting carrier."""
    groups = defaultdict(lambda: defaultdict(dict))
    for (route, month, carrier), cell in monthly_carriers.items():
        groups['-'.join(route) + '/carriers'][carrier][month] = cell.summary()
    for (route, month, carrier, band), cell in monthly_windows.items():
        if band is not None:
            groups['-'.join(route) + '/windows/' + carrier][band][month] = cell.summary()
            groups['-'.join(route) + '/carriers/' + band][carrier][month] = cell.summary()
    result = review_groups(months, groups)
    result['excludedFromWindows'] = [
        dict(direction='-'.join(route), month=month, reporting=carrier, schedules=cell.sched)
        for (route, month, carrier, band), cell in monthly_windows.items() if band is None]
    return result


def window_label(hour):
    if hour is None:
        return None
    start = hour // 6 * 6
    return f'{start:02d}:00-{start+5:02d}:59'
