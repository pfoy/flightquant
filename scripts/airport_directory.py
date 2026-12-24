"""Generate the searchable FAA airport subset from the December NASR release."""
import csv
import hashlib
import io
import json
from pathlib import Path
import sys
import zipfile


def airports(path):
    raw = Path(path).read_bytes()
    if hashlib.sha256(raw).hexdigest() != '9acfd0b70ccf8759cf0a03a38d9b1fcc665c948683a67b16e16f07788d196e5b':
        raise ValueError('Review the FAA release before changing the directory')
    rows = []
    with zipfile.ZipFile(io.BytesIO(raw)) as archive:
        source = io.TextIOWrapper(archive.open('APT_BASE.csv'), encoding='latin1')
        for r in csv.DictReader(source):
            if r['EFF_DATE'] != '2026/12/24':
                raise ValueError('Unexpected effective date')
            if (r['COUNTRY_CODE'], r['SITE_TYPE_CODE'], r['FACILITY_USE_CODE'],
                r['ARPT_STATUS'], r['FAR_139_CARRIER_SER_CODE']) != ('US', 'A', 'PU', 'O', 'S'):
                continue
            rows.append(dict(faa=r['ARPT_ID'], icao=r['ICAO_ID'], name=r['ARPT_NAME'],
                             city=r['CITY'], state=r['STATE_CODE'], region=r['STATE_NAME']))
    if len(rows) != 435 or len({r['faa'] for r in rows}) != len(rows):
        raise ValueError('Directory coverage changed')
    return sorted(rows, key=lambda r: (r['city'], r['state'], r['faa']))


if __name__ == '__main__':
    print(json.dumps(airports(sys.argv[1]), indent=2, ensure_ascii=False))
