"""Reconcile local, page-numbered DOT Table 4 text extracts to the hourly table."""
import argparse
import calendar
import re
from pathlib import Path

if __package__:
    from .route_hours import BANDS, load_reference
else:
    from route_hours import BANDS, load_reference


def verify_panel(text, month, expected):
    year, number = month.split('-')
    period = calendar.month_name[int(number)].upper() + ' ' + year
    lines = [line.upper().split() for line in text.splitlines() if line.strip()]
    titles = [' '.join(line) for line in lines]
    if (period not in titles or sum(line.startswith('TABLE 4.') for line in titles) != 1
            or 'SCHEDULED DEPARTURE TIME' not in ' '.join(titles)):
        raise ValueError(f'{month} check table, month and clock basis')
    codes = list(expected)
    headers = [row for row in lines if row[:len(codes)] == codes]
    if len(headers) != 1 or headers[0][len(codes):] not in ([], ['TOTAL']):
        raise ValueError(f'{month} check airport columns')
    keys = [f'{h:02}00-{h:02}59' for h in range(6, 23)] + ['2300-0559', 'TOTAL']
    data = [row for row in lines if re.fullmatch(r'\d{4}-\d{4}|TOTAL', row[0])]
    if [row[0] for row in data] != keys:
        raise ValueError(f'{month} check time bands')
    for band, row in zip((*BANDS, 'total'), data):
        if len(row) != 1 + len(headers[0]):
            raise ValueError(f'{month} {band} check value count')
        for code, actual in zip(codes, row[1:]):
            if actual != f'{expected[code][band]/10:.1f}':
                raise ValueError(f'{month} {code} {band} differs from DOT')
    return len(codes)


def verify_folder(directory):
    count = 0
    for month, rows in load_reference().items():
        panels = {}
        for code, (url, values) in rows.items():
            page = url.split('#page=')[1]
            panels.setdefault(page, {})[code] = values
        if sorted(map(len, panels.values())) != [14, 16]:
            raise ValueError(f'{month} check airport panels')
        for page, expected in panels.items():
            text = (directory / f'{month}-{page}.txt').read_text()
            count += verify_panel(text, month, expected)
    print(f'{count} all-day rates and {count*len(BANDS)} local time-band rates matched.')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('directory', type=Path)
    verify_folder(parser.parse_args().directory)
