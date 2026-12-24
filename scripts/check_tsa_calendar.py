"""Reconcile local daily counts to separately downloaded TSA passenger volume pages."""
import hashlib
import json
from pathlib import Path
import sys
from datetime import datetime, timezone

if __package__:
    from .fetch_data import _tsa_table
else:
    from fetch_data import _tsa_table


def verify(folder):
    source = Path('src/data/tsa_daily.json').read_bytes()
    dataset = json.loads(source)
    result = dict(checkedUTC=datetime.now(timezone.utc).isoformat(),
                  snapshotSHA256=hashlib.sha256(source).hexdigest(),
                  fetchedAt=dataset['fetchedAt'],years={})
    for year, rows in dataset['years'].items():
        raw = (folder/f'fq-c0-tsa{year}.html').read_bytes()
        official = {d.isoformat():v for d,v in _tsa_table(raw.decode()).items()}
        local = dict(rows)
        if not rows or len(rows)!=len(local) or any(not date.startswith(year+'-') for date in local):
            raise ValueError(f'Check local dates for {year}')
        differences = [date for date,n in rows if official.get(date)!=n]
        if differences:
            raise ValueError(f'Check TSA revisions for {differences}')
        url = 'https://www.tsa.gov/travel/passenger-volumes'
        result['years'][year] = dict(url=url if year==max(dataset['years']) else url+'/'+year,
            htmlSHA256=hashlib.sha256(raw).hexdigest(), matched=len(rows),
            officialOnly=sorted(official.keys()-local.keys()), latestMatched=max(local))
    return result


if __name__ == '__main__':
    print(json.dumps(verify(Path(sys.argv[1])),indent=2))
