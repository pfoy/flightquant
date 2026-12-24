"""Offline recovery drill. Only disposable copies receive synthetic observations."""
import argparse
from datetime import date
import json
from pathlib import Path
import shutil
import tempfile
from time import perf_counter

from scripts.check_weekly import compile_week
from scripts.fetch_data import _tsa_table
from scripts.refresh_archive import capture, current, edition, inventory, require, restore, verify
from scripts.rehearse_weekly import build, digest

WEEK = Path('src/data/weeklyCounts.json')
PAGE = Path('dist/weekly/index.html')


def check_sources(folder, weekly):
    evidence = json.loads(Path('docs/flagships/tsa-calendar-check.json').read_text())
    rows, hashes = {}, {}
    for year, source in weekly['sources'].items():
        file = folder / f'fq-c0-tsa{year}.html'
        hashes[year] = digest(file)
        require(source['htmlSHA256'] == evidence['years'][year]['htmlSHA256'], 'Review record mismatch')
        values = _tsa_table(file.read_text())
        require(all(str(d.year) == year for d in values), 'Out-of-year TSA observation')
        rows.update({day.isoformat(): n for day, n in values.items()})
    changed = [y for y, h in hashes.items() if h != weekly['sources'][y]['htmlSHA256']]
    try:
        replay = compile_week(folder, evidence, date.fromisoformat(weekly['start']))
    except ValueError as exc:
        require(changed and str(exc).startswith('Source file changed'), 'Unexpected rejection')
    else:
        require(not changed and replay == weekly, 'Source check failed')
    require(all(rows.get(day) == n for day, n in weekly['counts'].items()), 'Review corrected TSA days')
    print('Changed source hashes held for review', changed, hashes, 'matched days', len(weekly['counts']))


def drill(folder):
    start = perf_counter()
    before = inventory(Path.cwd())
    key = edition(before)
    weekly = json.loads(WEEK.read_bytes())
    check_sources(folder, weekly)
    require(weekly['start'] == '2026-12-07', 'Update the correction fixture for this edition')
    with tempfile.TemporaryDirectory(prefix='fq-replay-') as name:
        scratch = Path(name)
        store, work = scratch / 'archive', scratch / 'candidate'
        token = capture(Path.cwd(), store, key, 'empty')
        require(capture(Path.cwd(), store, key, token) == token, 'Duplicate advanced the edition')
        print('Baseline', key, len(before), 'files', sum(v[1] for v in before.values()), 'bytes')
        for tree in ['src', 'public']:
            shutil.copytree(tree, work / tree)
        for file in ['package.json', 'astro.config.mjs', 'tsconfig.json', 'docs/flagships/departure-hours.csv']:
            (work / file).parent.mkdir(parents=True, exist_ok=True)
            shutil.copyfile(file, work / file)
        (work / 'node_modules').symlink_to(Path('node_modules').resolve(), target_is_directory=True)
        require(digest(work / WEEK) == before[WEEK.as_posix()][0], 'Edition changed during copy')
        require('15,522,189' in PAGE.read_text() and '453,579' in PAGE.read_text(), 'Unexpected baseline')
        weekly['counts']['2026-12-08'] += 1000
        (work / WEEK).write_text(json.dumps(weekly))
        page = build(work)
        require('15,523,189' in page and '452,579' in page and '15,522,189' not in page, 'Correction not rendered')
        candidate = inventory(work)
        changes = sorted(k for k in before.keys() | candidate.keys() if before.get(k) != candidate.get(k))
        require(changes == sorted([WEEK.as_posix(), PAGE.as_posix()]), 'Unexpected changes '+str(changes[:10]))
        print('Synthetic correction changed only', changes)
        # Keep the reviewed edition selected throughout. Never accept the synthetic candidate.
        require(current(store) == token and verify(store, key) == before, 'Reviewed edition changed')
        restore_start = perf_counter()
        recovered = restore(store, key)
        require(inventory(recovered) == before and inventory(Path.cwd()) == before, 'Rollback mismatch')
        size = sum(p.stat().st_size for p in scratch.rglob('*') if p.is_file())
        print('Restored', sum(k.endswith('.html') for k in before), 'HTML files and all inputs and assets')
        print('Verified restore seconds', round(perf_counter()-restore_start, 2),
              'total seconds', round(perf_counter()-start, 2), 'scratch file bytes', size)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    drill(parser.parse_args().folder)
