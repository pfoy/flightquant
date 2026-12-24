"""Build an offline departure explorer from fictional cells or a reconciled review."""
import argparse
import hashlib
from collections import Counter, defaultdict
from html import escape
import json
from pathlib import Path

if __package__:
    from . import review_markets as markets, route_overlap as rule, route_tables
    from .route_cells import Cell
else:
    import route_tables
    import review_markets as markets, route_overlap as rule
    from route_cells import Cell

ROOT = Path(__file__).resolve().parents[1]
ASSETS = ROOT / 'docs/flagships'


def demonstration():
    calendar = rule.window('2025-12', 12)
    windows = {}
    carriers = defaultdict(Cell)
    for i, route in enumerate(markets.ROUTES):
        for j, month in enumerate(calendar):
            for carrier in ['X1', 'X2']:
                for hour in (6, 12, 18):
                    if carrier == 'X2' and hour == 18 and j >= 2:
                        continue
                    cancelled = int(hour == 6) + int(i == 1 and j == 2)
                    diverted = int(j == 3)
                    late = (hour // 6 + i + j % 3 + int(carrier == 'X2')) % 7 + 1
                    unknown = int(j == 4 and hour == 12 and carrier == 'X2')
                    early = 20 - cancelled - diverted - late - unknown
                    cell = Cell(20, cancelled, diverted, early, late, unknown,
                                Counter({-3: early, 24: late-1, 60: 1}))
                    windows[route,month,carrier,rule.window_label(hour)] = cell
                    markets.merge(carriers[route,month,carrier],
                                  dict(cell.summary(), delayCounts=list(cell.minutes.items())))
    return dict(months=calendar, pairedReview=rule.annual_review(calendar, carriers, windows))


def operator_notes(evidence):
    if not evidence:
        return '<p>Training codes are fictional.</p>'
    if evidence['uncovered']:
        return '<p>Operator review incomplete for '+escape(', '.join(evidence['uncovered']))+'. Use reporting codes only.</p>'
    items = ''.join(f"<li>{escape(code)} · {escape(op['name'])} · DOT {op['dotId']}</li>"
                    for code, op in sorted(evidence['operators'].items()))
    links = ' · '.join(f'<a href="{escape(url)}">{escape(month)}</a>'
                       for month, url in evidence['reports'].items())
    notes = ''.join(f"<p>{d['month']} · {d['code']} has one unclassified arrival. "
                    f"Local on time {d['local']:,}. DOT on time {d['reported']:,}.</p>"
                    for d in evidence['differences'])
    return ('<h2>Operating airlines in the archive</h2><p>The '
            f'<a href="{escape(evidence["profile"])}">BTS reporting table</a> covers operator records. '
            'The ticket may show a different brand. A cancelled schedule records no actual flight.</p>'
            f'<ul>{items}</ul><p>DOT Table 7A checks national operator totals only. {links}</p>{notes}')


def departure_notes(evidence):
    if not evidence:
        return ''
    rows = []
    for month, review in evidence.items():
        links = ' · '.join(f'<a href="{escape(url)}">PDF page {url.split("=")[-1]}</a>'
                           for url in review.get('pages', []))
        note = 'No Table 4 reference'
        if links:
            note = (f"{review['airportTotals']} airport totals and {review['matchedBands']} time bands matched. "
                    f"{sum(review['missingHours'].values())} schedules missing a local hour. "
                    f"{len(review['emptyBands'])} empty bands.")
        rows.append(f'<li>{escape(month)} · {escape(review["status"])} · {note} {links}</li>')
    return ('<h2>Scheduled departure checks</h2><p>DOT Table 4 groups 11 p.m. through 5:59 a.m. together. '
            'These airport checks cannot establish route arrival performance.</p><ul>'+''.join(rows)+'</ul>')


def build(directory=None, audit=None):
    if (directory is None) != (audit is None):
        raise ValueError('Provide both partitions and a staging audit')
    demo = directory is None
    data = demonstration() if demo else markets.review(directory, audit=audit)
    if not demo and (data['scope'] != 'archive totals reconciled' or data['missingReceipts']):
        raise ValueError('Archive provenance incomplete')
    report = data['pairedReview']
    if not report['pairs']:
        raise ValueError('No annual comparisons available')
    months = data['months']
    label = 'Fictional schedules · Training example' if demo else 'Internal archive review · Source approval required'
    payload = dict(manifestSHA256=data.get('manifestSHA256'), period=months[0]+' to '+months[-1], label=label, pairs=report['pairs'],
                   excluded=report['excludedFromWindows'], version=hashlib.sha256(json.dumps(
                       [data.get('manifestSHA256'), months, report, data.get('operatorEvidence'), data.get('departureEvidence')], sort_keys=True).encode()).hexdigest())
    template = (ASSETS/'route-template.html').read_text()
    return (template.replace('@@TABLES@@', route_tables.directory(payload))
            .replace('@@OPERATORS@@', operator_notes(data.get('operatorEvidence')) + departure_notes(data.get('departureEvidence')))
            .replace('@@LABEL@@', escape(label))
            .replace('@@LOGIC@@', (ASSETS/'route-view.js').read_text())
            .replace('@@REPORT@@', json.dumps(payload,allow_nan=False,separators=(',',':')).replace('<',r'\u003c')))


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('output', type=Path)
    parser.add_argument('--partitions', type=Path)
    parser.add_argument('--audit', type=Path)
    args = parser.parse_args()
    output = args.output.resolve()
    if output.is_relative_to(ROOT) or output.suffix != '.html':
        parser.error('Choose a new .html file outside the repository')
    html = build(args.partitions, args.audit)
    with output.open('x') as out:
        out.write(html)
