"""Build synthetic airport pages in isolation. Run from the repository root."""
import json
import re
import shutil
import subprocess
import tempfile
import sys
from datetime import datetime
from unittest.mock import patch
from pathlib import Path


sys.path.insert(0, str(Path.cwd()))
from scripts import fetch_data as feed


def build(root, faa, weather):
    for name, data in [('faa_status', faa), ('metars', weather)]:
        (root / f'src/data/{name}.json').write_text(json.dumps(data))
    subprocess.run(['npm', 'run', 'build'], cwd=root, stdout=subprocess.DEVNULL, check=True)
    return {hub: re.sub(r'<script\b[^>]*>.*?</script>', '',
                        (root / f'dist/airports/{hub}/index.html').read_text(), flags=re.S)
            for hub in ['', 'atl', 'mco', 'sea']}


with tempfile.TemporaryDirectory() as directory:
    root = Path(directory)
    shutil.copytree('src', root / 'src')
    (root / 'docs/flagships').mkdir(parents=True)
    shutil.copy('docs/flagships/departure-hours.csv', root / 'docs/flagships')
    for file in ['package.json', 'astro.config.mjs', 'tsconfig.json']:
        shutil.copy(file, root)
    (root / 'node_modules').symlink_to(Path('node_modules').resolve(), target_is_directory=True)
    stamp = '2026-01-01T10:01:00Z'
    events = [
        dict(airport='MCO', kind='delay', type='Ground Delay', reason='thunderstorms'),
        dict(airport='MCO', kind='restriction', type='Airport Closure', reason='CLSD TO TRANSIENT ACFT')
    ]
    faa = dict(fetchedAt=stamp, faaUpdateTime='Thu Jan 01 10:00:00 2026 GMT',
               coverage=['ATL','MCO'], events=events, activeCount=2, parseOk=True)
    weather = dict(fetchedAt=stamp, hubs=[dict(iata='ATL', icao='KATL', flightCategory='IFR',
                   rawMetar='METAR KATL 010952Z', observedAt='2026-01-01T09:52:00Z')])
    pages = build(root, faa, weather)
    def detail(code):
        return pages[''].split(f'data-detail="{code}"', 1)[1].split('</article>', 1)[0]

    assert 'Coverage unavailable' in detail('SEA')
    assert 'Status unavailable' in detail('MCO')
    assert 'Ground Delay' in detail('MCO') and 'Restricted access' in detail('MCO')
    assert 'None in dated report' in detail('ATL')

    def marker(code):
        return pages[''].split(f'data-hub="{code}"')[1].split('</a>')[0]

    assert '0 FAA listings' in marker('ATL') and 'IFR' in marker('ATL')
    assert '2 FAA listings' in marker('MCO') and 'No data' in marker('MCO')
    assert 'FAA unavailable or prior report' in marker('SEA')
    assert 'No FAA delay program listed at 2026-01-01 10:00:00 UTC' in pages['atl']
    assert 'Expired · 2026-01-01 09:52:00 UTC' in pages['atl']
    assert 'Restricted access' in pages['mco'] and 'Ground Delay' in pages['mco']
    assert 'Airport Closure' not in pages['mco']
    assert 'Status unavailable' in pages['sea'] and 'No FAA delay program' not in pages['sea']
    pages = build(root, {**faa, 'failedAt':stamp}, {**weather, 'failedAt':stamp})
    assert 'FAA unavailable or prior report' in marker('MCO') and '2?' in marker('MCO')
    assert 'Last verified report' in pages['atl'] and 'Restricted access' in pages['mco']
    assert 'No FAA delay program' not in pages['atl']
    assert 'Last verified report' in detail('ATL')
    assert 'Ground Delay' in detail('MCO')
    pages = build(root, {}, {})
    for code in ('ATL', 'SEA', 'MCO'):
        assert 'Coverage unavailable' in detail(code)
        assert 'Status unavailable' in detail(code)
    assert pages[''].count('FAA unavailable or prior report') == 15
    assert all('Status unavailable' in page and 'No FAA delay program' not in page for page in pages.values())
    print('Passed isolated ATL, MCO and SEA builds with expired, failed and missing feeds')

    # Feed the production collector preserved XML and retrieval times, offline.
    samples = json.loads(Path('src/data/faa_history.json').read_text())['samples']
    def replay(row, broken=False):
        name = row['observedAt'].replace(':', '') + '.xml'
        xml = (Path('docs/flagships/faa-samples') / name).read_text()
        with patch.object(feed, 'DATA_DIR', str(root / 'src/data')), \
             patch.object(feed, 'fetch_text', return_value=xml[:35] if broken else xml), \
             patch.object(feed, 'datetime', wraps=datetime) as clock:
            clock.now.return_value = datetime.fromisoformat(row['fetchedAt'].replace('Z','+00:00'))
            return feed.pull_faa_nas()

    first = replay(samples[5])
    assert first['events'] == samples[5]['events']
    pages = build(root, first, weather)
    assert 'id="faa-MCO-d0"' in pages[''] and 'href="#faa-MCO-d0"' in pages['']
    assert 'FlightQuant freshness cutoff 2026-12-14 15:50:14 UTC' in pages['']
    interrupted = replay(samples[6], broken=True)
    assert interrupted == {**first, 'failedAt':samples[6]['fetchedAt']}
    pages = build(root, interrupted, weather)
    assert 'Last verified report' in pages[''] and 'id="faa-MCO-d0"' in pages['']
    recovered = replay(samples[6])
    assert 'failedAt' not in recovered and recovered['events'] == samples[6]['events']
    pages = build(root, recovered, weather)
    assert 'href="#faa-MIA-d0"' in pages[''] and 'Last verified report' not in pages['']
    assert 'FlightQuant freshness cutoff 2026-12-14 15:51:08 UTC' in pages['']
    print('Passed validated FAA refresh, interrupted XML, retained report and recovery')
