"""Cross-check the reporting table against the BTS airline lookup and DOT Table 7A."""
import json
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'src/data'
# DOT certificate identifier and name as printed in the consumer report.
OPERATORS = {
    'WN': ('19393', 'Southwest Airlines'), 'HA': ('19690', 'Hawaiian Airlines'),
    'DL': ('19790', 'Delta Air Lines'), 'AA': ('19805', 'American Airlines'),
    'AS': ('19930', 'Alaska Airlines'), 'UA': ('19977', 'United Airlines'),
    'OO': ('20304', 'SkyWest Airlines'), 'G4': ('20368', 'Allegiant Air'),
    'OH': ('20397', 'PSA Airlines'), 'MQ': ('20398', 'Envoy Air'),
    'B6': ('20409', 'JetBlue Airways'), 'NK': ('20416', 'Spirit Airlines'),
    'F9': ('20436', 'Frontier Airlines'), 'YX': ('20452', 'Republic Airways'),
}
PROFILE = 'https://transtats.bts.gov/TableInfo.asp?QO_fu146_anzr=b0-gvzr&V0s1_b0yB=D&gnoyr_VQ=FGJ'


def check_operators(months, candidate, ids):
    """Call only after reconciling all partition counts to the staged candidate."""
    issues = {r['month']:r for r in json.loads((DATA/'carrierChecks.json').read_text())['months']}
    reports = {r['month']:r for r in json.loads((DATA/'operatorReports.json').read_text())['months']}
    evidence = dict(profile=PROFILE, operators={}, reports={}, uncovered=[], differences=[])
    for month in months:
        if month not in issues:
            evidence['uncovered'].append(month)
            continue
        rows = candidate[month]['airlines']
        expected = issues[month]['carriers']
        if set(rows) - OPERATORS.keys() or {OPERATORS[k][1].upper() for k in rows} != expected.keys():
            raise ValueError(f'{month} Table 7A operator membership mismatch')
        report = reports[month]
        evidence['reports'][month] = report['source'] + '#page=' + str(report['page'])
        for code, row in rows.items():
            ident, name = OPERATORS[code]
            ref = expected[name.upper()]
            if ids.get(code) != ident:
                raise ValueError(f'{month} {code} operator ID mismatch')
            if any(row[k] != ref[field] for k,field in (
                    ('sched','scheduled'), ('canc','cancelled'), ('div','diverted'))):
                raise ValueError(f'{month} {code} Table 7A counts mismatch')
            if row['ontime'] != ref['onTime']:
                if (month,code,row['ontime'],ref['onTime'],row['done']-row['ontime']-row['late']) != (
                        '2025-09','YX',23185,23186,1):
                    raise ValueError(f'{month} {code} Table 7A arrival mismatch')
                evidence['differences'].append(dict(month=month, code=code, local=row['ontime'],
                                                    reported=ref['onTime']))
            evidence['operators'][code] = dict(name=name, dotId=ident)
    return evidence
