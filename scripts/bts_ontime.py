"""Aggregate BTS Reporting Carrier On-Time Performance monthly files into src/data/ontime.json.

Source: https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_YYYY_M.zip
Usage: python3 scripts/bts_ontime.py <dir with YYYY_M.zip files>   (or --fetch <dir> to download missing months)

Definitions (BTS): a flight is on time if it arrives (or departs, for airport rankings) less than 15 minutes
after schedule. On-time % here = on-time arrivals / completed flights (not cancelled, not diverted).
Cancel % = cancelled / scheduled. Delay-cause minutes are BTS's five causes for flights 15+ minutes late.
"""
import csv, io, json, os, sys, zipfile, urllib.request
from collections import defaultdict
from datetime import date

URL = 'https://transtats.bts.gov/PREZIP/On_Time_Reporting_Carrier_On_Time_Performance_1987_present_{y}_{m}.zip'
OUT = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'ontime.json')
MONTHS = 13
CAUSES = ['CarrierDelay', 'WeatherDelay', 'NASDelay', 'SecurityDelay', 'LateAircraftDelay']
TOP_AIRPORTS = 30


def months_back(n):
    t = date.today()
    y, m = t.year, t.month
    out = []
    for _ in range(n + 6):
        m -= 1
        if m == 0:
            y, m = y - 1, 12
        out.append((y, m))
    return out


def fetch(d):
    os.makedirs(d, exist_ok=True)
    got = 0
    for y, m in months_back(MONTHS):
        p = os.path.join(d, f'{y}_{m}.zip')
        if os.path.exists(p) and os.path.getsize(p) > 1_000_000:
            got += 1
        else:
            try:
                req = urllib.request.Request(URL.format(y=y, m=m), headers={'User-Agent': 'FlightQuant data refresh'})
                with urllib.request.urlopen(req, timeout=300) as r, open(p, 'wb') as f:
                    f.write(r.read())
                got += 1
            except Exception as e:  # noqa: BLE001  (month not published yet)
                print('skip', y, m, e)
        if got >= MONTHS:
            break


def blank():
    return {'sched': 0, 'canc': 0, 'div': 0, 'done': 0, 'ontime': 0, 'lateMin': 0.0, 'late': 0,
            'causes': [0.0] * 5, 'cancCodes': {}}


def agg_month(path):
    air, apt, names, tot = defaultdict(blank), defaultdict(blank), {}, blank()
    with zipfile.ZipFile(path) as z:
        name = [n for n in z.namelist() if n.endswith('.csv')][0]
        with z.open(name) as fh:
            for r in csv.DictReader(io.TextIOWrapper(fh, encoding='latin-1')):
                al, o = r['Reporting_Airline'], r['Origin']
                names.setdefault(o, f"{r['OriginCityName']}")
                canc = r['Cancelled'].startswith('1')
                div = r['Diverted'].startswith('1')
                for rec in (air[al], tot):
                    rec['sched'] += 1
                    if canc:
                        rec['canc'] += 1
                        c = r['CancellationCode'] or '?'
                        rec['cancCodes'][c] = rec['cancCodes'].get(c, 0) + 1
                    elif div:
                        rec['div'] += 1
                    else:
                        rec['done'] += 1
                        if r['ArrDel15'].startswith('0'):
                            rec['ontime'] += 1
                        elif r['ArrDel15'].startswith('1'):
                            rec['late'] += 1
                            rec['lateMin'] += float(r['ArrDelayMinutes'] or 0)
                            for i, k in enumerate(CAUSES):
                                rec['causes'][i] += float(r[k] or 0)
                a = apt[o]
                a['sched'] += 1
                if canc:
                    a['canc'] += 1
                elif r['DepDel15'].startswith('0'):
                    a['done'] += 1
                    a['ontime'] += 1
                elif r['DepDel15'].startswith('1'):
                    a['done'] += 1
                    a['late'] += 1
                    a['lateMin'] += float(r['DepDelayMinutes'] or 0)
    return air, apt, names, tot


def slim(rec):
    out = {k: rec[k] for k in ('sched', 'canc', 'div', 'done', 'ontime', 'late')}
    out['lateMin'] = round(rec['lateMin'])
    if any(rec['causes']):
        out['causes'] = [round(x) for x in rec['causes']]
    if rec['cancCodes']:
        out['cancCodes'] = rec['cancCodes']
    return out


def main():
    args = sys.argv[1:]
    if args and args[0] == '--fetch':
        fetch(args[1])
        args = args[1:]
    d = args[0]
    files = sorted((tuple(map(int, f[:-4].split('_'))), f) for f in os.listdir(d) if f.endswith('.zip'))
    files = files[-MONTHS:]
    months = []
    cities = {}
    for (y, m), f in files:
        print('aggregating', y, m, flush=True)
        air, apt, names, tot = agg_month(os.path.join(d, f))
        cities.update(names)
        months.append({'month': f'{y}-{m:02d}', 'total': slim(tot),
                       'airlines': {k: slim(v) for k, v in sorted(air.items())},
                       'airports': {k: slim(v) for k, v in apt.items()}})
    # keep the busiest airports (by latest-month departures) to bound file size
    latest = months[-1]['airports']
    keep = sorted(latest, key=lambda k: -latest[k]['sched'])[:TOP_AIRPORTS]
    for mo in months:
        mo['airports'] = {k: mo['airports'][k] for k in keep if k in mo['airports']}
    out = {'source': 'US DOT Bureau of Transportation Statistics, Reporting Carrier On-Time Performance (1987-present)',
           'sourceUrl': 'https://www.transtats.bts.gov/Tables.asp?QO_VQ=EFD',
           'fileUrl': URL.format(y='YYYY', m='M'),
           'updated': date.today().isoformat(),
           'causes': ['Air carrier', 'Weather', 'National Aviation System', 'Security', 'Late-arriving aircraft'],
           'airportCities': {k: cities.get(k, k) for k in keep},
           'months': months}
    with open(OUT, 'w') as f:
        json.dump(out, f, separators=(',', ':'))
    print('wrote', OUT, os.path.getsize(OUT), 'bytes')


if __name__ == '__main__':
    main()
