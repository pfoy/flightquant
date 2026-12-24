"""Generate fictional teaching examples only. No inputs from public flight records."""
import json

if __package__:
    from . import route_overlap as rule
else:
    import route_overlap as rule


def option(volumes, ontime, missing=(0, 0, 0), start=1):
    return {f'2025-{i:02}': dict(sched=n, done=n, canc=0, div=0, ontime=k, late=n-k-u,
                                 unknown=u, timed=n-u, missingMinutes=u, late60=0)
            for i, (n, k, u) in enumerate(zip(volumes, ontime, missing, strict=True), start)}


def examples():
    volumes = [40]*3
    standard = option(volumes, [32]*3)
    cases = {
        'outlier': (option(volumes, [40,30,30]), standard),
        'season': (standard, option(volumes, [34]*3, start=3)),
        'missing': (option(volumes, [31]*3, [2]*3), standard),
        'weights': (option([100,10,10], [90,5,5]), option([20,50,50], [19,30,30])),
    }
    calendar = rule.window('2025-12', 12)
    output = {}
    for key, (a, b) in cases.items():
        review = rule.compare(a, b, calendar)
        metric = review['metrics']['onTimeArrival']
        def display(row):
            if not row:
                return 'No records'
            suffix = f" ({row['unknown']} unknown)" if row['unknown'] else ''
            return f"{row['ontime']} / {row['done']}{suffix}"
        output[key] = dict(rows=[[month, display(a.get(month)), display(b.get(month))]
                                 for month in sorted(a.keys() | b.keys())],
                           sharedMonths=len(review['sharedMonths']),
                           shared=[display(r) for r in review['matchedCounts']],
                           schedules=[r['sched'] for r in review['matchedCounts']],
                           possible=metric['possiblePct'], pooled=metric['differencePoints'],
                           equal=metric['equalMonthPoints'])
    return dict(synthetic=True, minimum=list(rule.DEFAULT), cases=output)


if __name__ == '__main__':
    print(json.dumps(examples(), indent=2))
