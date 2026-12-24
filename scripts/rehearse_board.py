"""One-off FAA and NOAA refresh exercise. No site data writes or scheduling."""
import hashlib
import json
from pathlib import Path
import tempfile
from unittest.mock import patch

if __package__:
    from . import fetch_data as feed
else:
    import fetch_data as feed


def require(condition, message):
    if not condition:
        raise ValueError(message)


def rehearse(directory):
    directory = Path(directory).resolve()
    require(not directory.is_relative_to(Path(feed.ROOT).resolve()), 'Use a directory outside the site')
    directory.mkdir(parents=True, exist_ok=True)
    run = Path(tempfile.mkdtemp(prefix='board-', dir=directory))
    print(run, flush=True)
    original = feed.fetch_text
    receipts = []

    def capture(url, timeout=15):
        body = original(url, timeout)
        path = run / f'response-{len(receipts)+1}.txt'
        path.write_bytes(body.encode())
        receipts.append(dict(url=url, file=path.name, decodedSHA256=hashlib.sha256(path.read_bytes()).hexdigest()))
        return body

    def snapshot(stage):
        result = {}
        for name in ['faa_status', 'metars']:
            data = json.loads((run / (name+'.json')).read_text())
            result[name] = data
            if stage != 'interrupted':
                require(data.get('parseOk') and not data.get('failedAt'), name+' failed '+stage)
        (run / (stage+'.json')).write_text(json.dumps(result, indent=2))
        return result

    with patch.object(feed, 'DATA_DIR', str(run)), patch.object(feed, 'fetch_text', capture):
        feed.pull_faa_nas()
        feed.pull_awc_metars()
        first = snapshot('initial')
        with patch.object(feed, 'fetch_text', side_effect=TimeoutError('simulated outage')):
            feed.pull_faa_nas()
            require(json.loads((run/'metars.json').read_text()) == first['metars'], 'FAA failure affected NOAA')
            feed.pull_awc_metars()
        failed = snapshot('interrupted')
        for name, row in failed.items():
            require(row.get('failedAt') and row == dict(first[name], failedAt=row['failedAt']),
                    name+' lost last good data')
        feed.pull_faa_nas()
        require(json.loads((run/'metars.json').read_text()) == failed['metars'], 'NOAA failure cleared early')
        feed.pull_awc_metars()
        last = snapshot('recovered')
    require(len(receipts)==4, 'Incomplete retrieval record')
    for stage in (first,last):
        hubs = stage['metars']['hubs']
        require(sorted(r['icao'] for r in hubs)==sorted(h[0] for h in feed.HUBS)
                and all(not r.get('failedAt') for r in hubs), 'Incomplete station coverage')
    (run/'receipts.json').write_text(json.dumps(receipts,indent=2))
    print('Both sources recovered. Repeated source times do not establish cadence.')
    return run


if __name__ == '__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory',type=Path)
    rehearse(parser.parse_args().directory)
