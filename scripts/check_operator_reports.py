"""Reconcile local DOT Table 7A page extracts and overlapping BTS flight totals."""
import argparse
import json
import subprocess
from datetime import date
from decimal import Decimal
from pathlib import Path

DATA = Path(__file__).resolve().parents[1] / 'src' / 'data'
CODES = {'AMERICAN AIRLINES': 'AA', 'DELTA AIR LINES': 'DL',
         'UNITED AIRLINES': 'UA', 'SOUTHWEST AIRLINES': 'WN'}
FIELDS = ('scheduled', 'onTime', 'onTimePct', 'cancelled', 'cancelPct', 'diverted', 'divertPct')
BTS = {'scheduled': 'sched', 'onTime': 'ontime', 'cancelled': 'canc', 'diverted': 'div'}


def verify_page(report, text):
    month = report['month']
    period = date.fromisoformat(month + '-01').strftime('%B %Y').upper()
    lines = [' '.join(line.split()) for line in text.upper().splitlines()]
    if sum('TABLE 7A' in line and 'REPORTING OPERATING CARRIER' in line for line in lines) != 1 or period not in lines:
        raise ValueError(f'{month} expected operating carrier Table 7A for {period}')
    for name in CODES:
        rows = [line[len(name):].split() for line in lines if line.startswith(name + ' ')]
        if len(rows) != 1 or len(rows[0]) < len(FIELDS):
            raise ValueError(f'{month} missing or ambiguous {name}')
        for field, printed in zip(FIELDS, rows[0]):
            value = report['carriers'][name][field]
            if Decimal(printed.replace(',', '')) != Decimal(str(value)):
                raise ValueError(f'{month} {name} {field} DOT {printed} snapshot {value}')


def reconcile(reports, months):
    by_month = {row['month']: row['airlines'] for row in months}
    if len(by_month) != len(months):
        raise ValueError('Duplicate BTS month')
    matches = 0
    for report in reports:
        month = report['month']
        if month not in by_month:
            continue
        for name, code in CODES.items():
            carrier = by_month[month][code]
            for field, key in BTS.items():
                if carrier[key] != report['carriers'][name][field]:
                    raise ValueError(f'{month} {code} BTS and DOT differ for {field}')
            matches += 1
    return matches


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path, help='DOT reports saved by flight month as YYYY-MM.pdf')
    parser.add_argument('--text', action='store_true', help='Read YYYY-MM.txt page extracts instead')
    args = parser.parse_args()
    reports = json.loads((DATA / 'operatorReports.json').read_text())['months']
    for report in reports:
        base = args.directory / report['month']
        page = str(report['page'])
        content = base.with_suffix('.txt').read_text() if args.text else subprocess.check_output(
            ['pdftotext', '-layout', '-f', page, '-l', page, str(base.with_suffix('.pdf')), '-'], text=True)
        verify_page(report, content)
    matches = reconcile(reports, json.loads((DATA / 'ontime.json').read_text())['months'])
    print(f'{len(reports)*len(CODES)} DOT carrier-months verified. {matches} overlapping BTS rows matched.')
