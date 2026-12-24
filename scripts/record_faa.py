"""Append one validated FAA sample to a local history, independently of newsroom refreshes."""
import argparse
import hashlib
import tempfile
from datetime import datetime, timezone
from pathlib import Path
from urllib.request import urlopen

if __package__:
    from .fetch_data import parse_faa, refresh
else:
    from fetch_data import parse_faa, refresh

URL = 'https://nasstatus.faa.gov/api/airport-status-information'


def append(history, raw, retrieved):
    rows = history.get('samples', [])
    last = rows[-1] if rows else {}
    parsed = parse_faa(raw, retrieved, last)
    if last and parsed['fetchedAt'] < last['fetchedAt']:
        raise ValueError('Out of order retrieval')
    # A repeated source timestamp cannot fill a missed observation.
    missed = history.get('failedAt') or history.get('gapSince')
    if parsed['observedAt'] == last.get('observedAt'):
        if parsed['events'] != last['events']:
            raise ValueError('Conflicting FAA observations at the same time')
        return {'samples': rows, **({'gapSince': missed} if missed else {})}
    if missed:
        parsed['gapBefore'] = missed
    parsed['sha256'] = hashlib.sha256(raw).hexdigest()
    parsed['url'] = URL
    return {'samples': rows + [parsed]}


SAMPLES = Path(__file__).resolve().parents[1] / 'docs' / 'flagships' / 'faa-samples'


def retain(directory, row, raw):
    """Keep immutable source bytes before making the history row visible."""
    if hashlib.sha256(raw).hexdigest() != row['sha256']:
        raise ValueError('FAA sample digest mismatch')
    directory.mkdir(parents=True, exist_ok=True)
    name = datetime.strptime(row['observedAt'], '%Y-%m-%dT%H:%M:%SZ').strftime('%Y-%m-%dT%H%M%SZ.xml')
    path = directory / name
    with tempfile.NamedTemporaryFile(dir=directory) as tmp:
        tmp.write(raw)
        tmp.flush()
        try:
            path.hardlink_to(tmp.name)
        except FileExistsError:
            if path.read_bytes() != raw:
                raise ValueError('Different FAA source already retained at ' + name)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--xml', type=Path, help='Original local XML with download timestamp preserved')
    args = parser.parse_args()

    def collect(history):
        if args.xml:
            raw = args.xml.read_bytes()
            retrieved = datetime.fromtimestamp(args.xml.stat().st_mtime, timezone.utc)
        else:
            with urlopen(URL, timeout=30) as response:
                raw = response.read()
            retrieved = datetime.now(timezone.utc)
        result = append(history, raw, retrieved)
        if len(result['samples']) > len(history.get('samples', [])):
            retain(SAMPLES, result['samples'][-1], raw)
        return result

    result = refresh('faa_history.json', collect)
    if not result or result.get('failedAt'):
        raise SystemExit('FAA history unchanged. Check the source before retrying.')
    print(len(result['samples']), 'observations through', result['samples'][-1]['observedAt'])


if __name__ == '__main__':
    main()
