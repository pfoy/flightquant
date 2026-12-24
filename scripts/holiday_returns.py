"""Summarize an aggregate year-end comparison report. No visitor-level input."""
import argparse
from datetime import date, datetime, timedelta, timezone
import json
from pathlib import Path


def summarize(report, *, as_of=None):
    fields = {'startLocal', 'endLocal', 'testTrafficExcluded', 'activeDayCounts'}
    if not isinstance(report, dict) or set(report) != fields:
        raise ValueError('Expected only the year-end aggregate fields')
    if not all(isinstance(report[k], str) for k in ('startLocal', 'endLocal')):
        raise ValueError('Expected calendar dates')
    start = date.fromisoformat(report['startLocal'])
    end = date.fromisoformat(report['endLocal'])
    if (start.isoformat() != report['startLocal'] or end.isoformat() != report['endLocal']
            or (start.month, start.day) != (12, 18) or (end.month, end.day) != (1, 4)
            or end.year != start.year+1):
        raise ValueError('Expected December 18 through January 4 inclusive')
    # Browser-local dates have no single reporting zone. The aggregate
    # contains no location data, so wait for the last possible local day.
    now = datetime.now(timezone.utc) if as_of is None else as_of
    if now.utcoffset() is None:
        raise ValueError('Expected a timezone-aware review time')
    if now.astimezone(timezone(-timedelta(hours=12))).date() <= end:
        raise ValueError('The local holiday observation window is still open or in the future')
    if report['testTrafficExcluded'] is not True:
        raise ValueError('Exclude test traffic before computing repeat use')
    buckets = report['activeDayCounts']
    if not isinstance(buckets, list) or len(buckets) != (end-start).days+1:
        raise ValueError('Supply one count for each possible number of active days')
    if any(type(n) is not int or n < 0 for n in buckets):
        raise ValueError('Invalid aggregate count')
    total, repeat = sum(buckets), sum(buckets[1:])
    return dict(startLocal=start.isoformat(), endLocal=end.isoformat(), observed=total,
                returned=repeat, repeatPct=100*repeat/total if total else None)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('aggregate', type=Path)
    print(json.dumps(summarize(json.loads(parser.parse_args().aggregate.read_text())), indent=2))
