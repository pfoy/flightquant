"""Audit the local BTS extract or stage a validated candidate without publishing it."""
import argparse
import calendar
import csv
import hashlib
import http.client
import io
import json
import re
import shutil
import tempfile
import urllib.request
import zipfile
import zlib
from collections import Counter
from datetime import date, datetime, timezone
from pathlib import Path

if __package__:
    from . import bts_ontime as bts
else:
    import bts_ontime as bts

BASE = Path(bts.OUT).resolve()
COUNTS = ('sched', 'canc', 'div', 'done', 'ontime', 'late', 'lateMin')
REQUIRED = {'Year', 'Month', 'DayofMonth', 'Reporting_Airline', 'Origin', 'OriginCityName',
            'Cancelled', 'Diverted', 'CancellationCode', 'ArrDel15', 'DepDel15',
            'ArrDelayMinutes', 'DepDelayMinutes', *bts.CAUSES}


def require(ok, message):
    if not ok:
        raise ValueError(message)


def window(end, count):
    d = date.fromisoformat(end + '-01')
    start = d.year * 12 + d.month - count
    return [f'{i // 12:04}-{i % 12 + 1:02}' for i in range(start, start + count)]


def digest(path):
    with path.open('rb') as f:
        return hashlib.file_digest(f, 'sha256').hexdigest()


def totals(rows):
    rows = list(rows)
    return {k: sum(row[k] for row in rows) for k in COUNTS}


def validate_record(r, location, departures=False):
    require(all(type(r.get(k)) is int and r[k] >= 0 for k in COUNTS), location + ' invalid count')
    require(r['lateMin'] >= 15 * r['late'] and (r['late'] or not r['lateMin']), location + ' late minutes')
    if departures:
        require(r['done'] == r['ontime'] + r['late'] and r['done'] + r['canc'] <= r['sched'],
                location + ' departure totals')
        return r['sched'] - r['done'] - r['canc']
    require(r['sched'] == r['done'] + r['canc'] + r['div'], location + ' scheduled totals')
    require(sum(r.get('cancCodes', {}).values()) == r['canc'], location + ' cancellation codes')
    require(r['done'] >= r['ontime'] + r['late'], location + ' arrival totals')
    return r['done'] - r['ontime'] - r['late']


def audit(months):
    labels = [m['month'] for m in months]
    require(labels and labels == window(labels[-1], len(labels)), 'Missing or duplicate month')
    unknown = {}
    for m in months:
        key, total, airlines = m['month'], m['total'], m['airlines']
        validate_record(total, key)
        require(totals(airlines.values()) == {k: total[k] for k in COUNTS}, key + ' carrier mismatch')
        for field in ('causes', 'cancCodes'):
            def parts(row):
                return Counter(dict(enumerate(row.get(field, []))) if field == 'causes' else row.get(field, {}))
            require(sum((parts(r) for r in airlines.values()), Counter()) == parts(total), key + ' ' + field)
        for group in ('airlines', 'airports'):
            for code, row in m[group].items():
                label = f'{key}/{group}/{code}'
                count = validate_record(row, label, group == 'airports')
                if count:
                    unknown[label] = count
        for field in ('sched', 'canc'):
            require(sum(r[field] for r in m['airports'].values()) <= total[field], key + ' airport subset')
    return {'months': labels, 'national': totals(m['total'] for m in months),
            'Chicago': {c: totals(m['airports'][c] for m in months)
                        for c in ('ORD', 'MDW') if all(c in m['airports'] for m in months)},
            'unclassified': unknown,
            'lateMinutesLessReportedCauses': sum(m['total']['lateMin'] - sum(m['total'].get('causes', []))
                                                  for m in months)}


def checked_rows(reader, month, stats):
    header = reader.fieldnames or []
    require(len(header) == len(set(header)) and REQUIRED.issubset(header),
            f'{month} duplicate or missing columns {sorted(REQUIRED.difference(header))}')
    stats['columns'] = header
    year, number = map(int, month.split('-'))
    days = Counter()
    for line, r in enumerate(reader, 2):
        where = f'{month} row {line}'
        require(None not in r and None not in r.values(), where + ' malformed CSV')
        require((int(r['Year']), int(r['Month'])) == (year, number), where + ' wrong month')
        day = int(r['DayofMonth'])
        if 'FlightDate' in r:
            expected = date(year, number, day)
            require(r['FlightDate'] in (expected.isoformat(), expected.strftime('%Y%m%d'),
                                        expected.strftime('%m/%d/%Y'), f'{number}/{day}/{year}'),
                    where + ' inconsistent FlightDate')
        days[day] += 1
        require(re.fullmatch('[A-Z]{3}', r['Origin']) and r['Reporting_Airline'].strip(), where + ' identity')
        for field in ('Cancelled', 'Diverted', 'ArrDel15', 'DepDel15'):
            if field in ('ArrDel15', 'DepDel15') and not r[field]:
                continue
            require(re.fullmatch(r'[01](?:\.0+)?', r[field]), where + ' ' + field)
        if r['Cancelled'].startswith('1'):
            require(r['Diverted'].startswith('0'), where + ' cancelled and diverted')
        for field in bts.CAUSES:
            if r[field]:
                require(re.fullmatch(r'\d+(?:\.0+)?', r[field]), where + ' invalid ' + field)
        if r['Cancelled'].startswith('0'):
            for side in ('Dep', 'Arr'):
                if side == 'Arr' and r['Diverted'].startswith('1'):
                    continue
                flag, minutes = r[side + 'Del15'], r[side + 'DelayMinutes']
                if not flag:
                    stats['unknownRows'].append({k: r.get(k) for k in (
                        'FlightDate', 'Reporting_Airline', 'Flight_Number_Reporting_Airline',
                        'Origin', 'Dest', side + 'Delay', side + 'DelayMinutes', side + 'Del15')} | {'line': line})
                else:
                    delay = float(minutes)
                    require(delay.is_integer() and delay >= 0 and (delay >= 15) == flag.startswith('1'),
                            where + ' inconsistent ' + side + ' delay')
        yield r
    require(set(days) == set(range(1, calendar.monthrange(year, number)[1]+1)), month + ' incomplete dates')
    stats['rows'] = sum(days.values())


def read_month(path, month, stats, *, partition=None):
    stats['unknownRows'] = []
    with zipfile.ZipFile(path) as archive:
        files = [f for f in archive.infolist() if f.filename.lower().endswith('.csv')]
        require(len(files) == 1, month + ' expected one CSV')
        for item in archive.infolist():
            if item != files[0]:
                with archive.open(item) as extra:
                    while extra.read(1024 * 1024):
                        pass
        # Reading through EOF verifies the ZIP entry CRC without extracting the CSV.
        with archive.open(files[0]) as data:
            reader = csv.DictReader(io.TextIOWrapper(data, encoding='latin-1', newline=''), strict=True)
            airlines, airports, names, total = bts.aggregate_rows(checked_rows(reader, month, stats), partition=partition)
    for field in ('sched', 'canc'):
        require(sum(r[field] for r in airports.values()) == total[field], month + ' origin totals')
    require(stats['rows'] == total['sched'], month + ' raw count mismatch')
    row = {'month': month, 'total': bts.slim(total),
           'airlines': {k: bts.slim(r) for k, r in sorted(airlines.items())},
           'airports': {k: bts.slim(r) for k, r in airports.items()}}
    audit([row])
    return row, names


def changes(before, after, key=''):
    if isinstance(before, dict) and isinstance(after, dict):
        for k in sorted(before.keys() | after.keys()):
            yield from changes(before.get(k), after.get(k), f'{key}/{k}')
    elif before != after:
        yield {'field': key, 'previous': before, 'candidate': after}


def validate_receipt(month, meta, expected):
    """Check a claimed retrieval against the archive and the finished flight month."""
    require(isinstance(meta, dict) and all(meta.get(k) == expected[k] for k in ('url', 'sha256'))
            and isinstance(meta.get('sha256'), str) and re.fullmatch('[0-9a-f]{64}', meta['sha256']),
            month + ' receipt mismatch')
    return validate_retrieval(month, meta.get('retrievedUTC'))


def validate_retrieval(month, stamp):
    error = month + ' invalid receipt retrieval time'
    require(isinstance(stamp, str) and re.fullmatch(
        r'[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}:[0-9]{2}(?:\.[0-9]{1,6})?(?:Z|\+00:00)', stamp), error)
    try:
        retrieved = datetime.fromisoformat(stamp)
    except ValueError as exc:
        raise ValueError(error) from exc
    require(stamp[:7] > month and retrieved <= datetime.now(timezone.utc), error)
    return stamp


def cached_source(path, month):
    year, number = map(int, month.split('-'))
    source = dict(url=bts.URL.format(y=year, m=number), sha256=digest(path), retrievedUTC=None)
    receipt = path.with_suffix('.receipt.json')
    if receipt.exists():
        source['retrievedUTC'] = validate_receipt(month, json.loads(receipt.read_text()), source)
    return source


def acquire(directory, month, fetch, stats):
    year, number = map(int, month.split('-'))
    path = directory / f'{year}_{number}.zip'
    stats.update(url=bts.URL.format(y=year, m=number), retrievedUTC=None)
    receipt = path.with_suffix('.receipt.json')
    if fetch and not path.exists():
        req = urllib.request.Request(stats['url'], headers={'User-Agent': 'FlightQuant data refresh'})
        with tempfile.TemporaryDirectory(dir=directory) as tmp:
            part = Path(tmp) / 'download'
            with urllib.request.urlopen(req, timeout=180) as response, part.open('wb') as out:
                shutil.copyfileobj(response, out)
            stats.update(retrievedUTC=datetime.now(timezone.utc).isoformat(), sha256=digest(part))
            validate_retrieval(month, stats['retrievedUTC'])
            result = read_month(part, month, stats)
            path.hardlink_to(part)
            receipt.write_text(json.dumps({k: stats[k] for k in ('url','retrievedUTC','sha256')}))
            return result
    stats.update(cached_source(path, month))
    result = read_month(path, month, stats)
    require(digest(path) == stats['sha256'], month + ' input changed during aggregation')
    return result


def stage(directory, end, fetch):
    directory = directory.resolve()
    require(not directory.is_relative_to(BASE.parents[2]), 'Use a staging directory outside the repository')
    directory.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix='audit-', dir=directory))
    print(run, flush=True)
    previous = BASE.read_bytes()
    base = json.loads(previous)
    months = base['months']
    expected = window(end or months[-1]['month'], 13 if end else len(months))
    require(expected[-1] >= months[-1]['month'], 'Cannot replace the baseline with an older window')
    require(len(expected) >= 12, 'Need at least twelve consecutive months')
    report = {'startedUTC': datetime.now(timezone.utc).isoformat(), 'baseline': audit(months),
              'baselineSHA256': hashlib.sha256(previous).hexdigest(),
              'codeSHA256': {p.name: digest(p) for p in (Path(__file__), Path(bts.__file__))},
              'archives': {}, 'errors': {}, 'status': 'incomplete'}
    (run / 'previous.json').write_bytes(previous)
    rows, cities = [], {}
    old = {m['month']: m for m in months}
    try:
        for month in expected:
            stats = report['archives'][month] = {}
            try:
                row, names = acquire(directory, month, fetch, stats)
                if month in old:
                    base_month = old[month]
                    comparable = {**row, 'airports': {k: row['airports'].get(k) for k in base_month['airports']}}
                    stats['revisions'] = list(changes(base_month, comparable, month))
                rows.append(row)
                cities.update(names)
            except (OSError, ValueError, zipfile.BadZipFile, csv.Error, EOFError, http.client.HTTPException,
                    zlib.error, KeyError) as error:
                report['errors'][month] = str(error)
                if getattr(error, 'code', None) == 403:
                    break
        report['verifiedMonths'] = [row['month'] for row in rows]
        report['missingReceipts'] = [m for m in report['verifiedMonths']
                                     if not report['archives'][m]['retrievedUTC']]
        if report['errors']:
            print(f"Validated {len(rows)} of {len(expected)} archives. See report.json for errors.")
            return False
        report['raw'] = audit(rows)
        new = {m['month']: m for m in rows}
        report['added'] = sorted(new.keys() - old.keys())
        report['removed'] = sorted(old.keys() - new.keys())
        require(len(old.keys() & new.keys()) >= 12, 'Insufficient overlap for annual reconciliation')
        revisions = [change for stats in report['archives'].values()
                     for change in stats.pop('revisions', [])]
        report['overlap'] = audit([new[k] for k in sorted(old.keys() & new.keys())])
        report['revisions'] = revisions
        latest = rows[-1]['airports']
        keep = sorted(latest, key=lambda k: -latest[k]['sched'])[:bts.TOP_AIRPORTS]
        require(len(keep) == bts.TOP_AIRPORTS, 'Incomplete origin coverage')
        report['entered'] = sorted(set(keep) - base['airportCities'].keys())
        report['exited'] = sorted(base['airportCities'].keys() - set(keep))
        for row in rows:
            row['airports'] = {k: row['airports'][k] for k in keep if k in row['airports']}
        require(BASE.read_bytes() == previous, 'Baseline changed during validation')
        candidate = {**base, 'months': rows, 'airportCities': {k: cities[k] for k in keep},
                     'updated': datetime.now(timezone.utc).date().isoformat()}
        path = run / 'candidate.json'
        part = run / 'candidate.tmp'
        part.write_text(json.dumps(candidate, separators=(',', ':'), allow_nan=False))
        part.replace(path)
        report['candidateSHA256'] = digest(path)
        report['status'] = 'review revisions' if revisions else 'overlap matches'
        print(report['status'], flush=True)
        return True
    except Exception as error:
        report['errors']['validation'] = str(error)
        raise
    finally:
        (run / 'report.json').write_text(json.dumps(report, indent=2, allow_nan=False))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='External cache containing YYYY_M.zip archives')
    parser.add_argument('--end', help='Stage 13 months ending YYYY-MM. Default replays the baseline.')
    parser.add_argument('--fetch', action='store_true', help='Download missing months from BTS')
    args = parser.parse_args()
    raise SystemExit(0 if stage(args.directory, args.end, args.fetch) else 1)
