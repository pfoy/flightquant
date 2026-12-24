"""Rehearse a weekly refresh, correction and rollback without writing to the live site."""
import hashlib
import json
from datetime import date
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile

from scripts.check_weekly import compile_week


def digest(path):
    return hashlib.sha256(path.read_bytes()).hexdigest()


def require(test, message):
    if not test:
        raise ValueError(message)


def build(root):
    result = subprocess.run(['npm', 'run', 'build'], cwd=root, capture_output=True, text=True)
    require(result.returncode == 0, (result.stdout + result.stderr)[-1800:])
    return (root / 'dist/weekly/index.html').read_text()


def drill(folder):
    production = Path('src/data/weeklyCounts.json')
    protected = [production, Path('src/data/news.json'), Path('src/data/tsa_daily.json')]
    before = [digest(f) for f in protected]
    manifest = json.loads(Path('docs/flagships/tsa-calendar-check.json').read_text())
    released = json.loads(production.read_text())
    candidate = compile_week(folder, manifest, date.fromisoformat(released['start']))
    require(candidate == released, 'TSA refresh differs from reviewed counts. Investigate before continuing.')
    with tempfile.TemporaryDirectory(prefix='fq-weekly-') as name:
        root = Path(name)
        shutil.copytree('src', root / 'src')
        for filename in ['package.json', 'astro.config.mjs', 'tsconfig.json']:
            shutil.copy(filename, root)
        (root / 'node_modules').symlink_to(Path('node_modules').resolve(), target_is_directory=True)
        target = root / production
        prior = target.read_bytes()
        require(hashlib.sha256(prior).hexdigest() == before[0], 'Edition changed during copy')
        target.write_text(json.dumps(candidate, indent=2, sort_keys=True)+'\n')
        original = build(root)
        require('15,522,189' in original and '453,579' in original, 'Baseline mismatch')
        print('TSA refresh matched 21 observations and the reviewed weekly total', flush=True)
        candidate['counts']['2026-12-08'] += 1000  # Synthetic change only in the temporary copy.
        target.write_text(json.dumps(candidate))
        changed = build(root)
        require('15,523,189' in changed and '452,579' in changed and '15,522,189' not in changed, 'Correction failed')
        print('Synthetic +1,000 correction propagated into total and prior-week difference', flush=True)
        target.write_bytes(prior)
        restored = build(root)
        require(digest(target) == before[0] and restored == original, 'Rollback mismatch')
        require([digest(f) for f in protected] == before, 'Working data changed. Recheck concurrent edits.')
        print('Rollback restored exact input and rendered HTML. Working snapshot, news and TSA files unchanged.')


if __name__ == '__main__':
    drill(Path(sys.argv[1]))
