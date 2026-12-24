"""Reproduce the local weekly edition from the reviewed TSA source files."""
import hashlib
import json
import sys
from datetime import date, timedelta
from pathlib import Path

from scripts.fetch_data import _tsa_table


def compile_week(folder, evidence, start):
    if start.weekday() != 0:
        raise ValueError('Week must begin on Monday')
    rows, sources = {}, {}
    for offset in (0, 7, 364):
        for i in range(7):
            day = start + timedelta(days=i - offset)
            year = str(day.year)
            if year not in sources:
                info = evidence['years'][year]
                raw = (folder / f'fq-c0-tsa{year}.html').read_bytes()
                if hashlib.sha256(raw).hexdigest() != info['htmlSHA256']:
                    raise ValueError('Source file changed for ' + year)
                sources[year] = _tsa_table(raw.decode())
            rows[day.isoformat()] = sources[year][day]
    return dict(start=start.isoformat(), reviewed=evidence['checkedUTC'][:10],
                sources={y: {k: evidence['years'][y][k] for k in ('url', 'htmlSHA256')} for y in sources},
                counts=rows)


if __name__ == '__main__':
    manifest = json.loads(Path('docs/flagships/tsa-calendar-check.json').read_text())
    result = compile_week(Path(sys.argv[1]), manifest, date.fromisoformat(sys.argv[2]))
    print(json.dumps(result, indent=2, sort_keys=True))
