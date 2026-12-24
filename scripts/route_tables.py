"""Script-free route tables generated from the same matched samples as the controls."""
import hashlib
from html import escape

METRICS = (
    ('onTimeArrival', 'On time', 'ontime', 'completed'),
    ('arrival60Plus', '60+ min late', 'late60', 'timed'),
    ('cancellation', 'Cancelled', 'canc', 'scheduled'),
)


def comparison(pair, excluded, badge):
    direction, mode, *context = pair['group'].split('/')
    name = ('Departure windows · ' if mode=='windows' else 'Reporting carriers · ') + (context or ['All day'])[0]
    options = pair['options']
    identifier = anchor(pair)
    carriers = context if mode == 'windows' else options
    skipped = sum(row['schedules'] for row in excluded
                  if row['direction']==direction and row['reporting'] in carriers)
    matched = pair['matchedCounts']
    months = pair['sharedMonths']
    def row(label, values):
        return '<tr><th scope="row">'+label+'</th>'+''.join('<td>'+s+'</td>' for s in values)+'</tr>'
    body = row('Full year schedules', [f'{n:,}' for n in pair['fullSchedules']])
    if matched:
        for field,label in [('sched','Shared schedules'),('done','Completed'),('div','Diverted')]:
            body += row(label, [f'{r[field]:,}' for r in matched])
    notes = []
    for metric,label,key,denominator in METRICS:
        result = pair['metrics'][metric]
        if not matched:
            break
        rates = result['ratesPct']
        values = []
        for i,r in enumerate(matched):
            text = f'{r[key]:,} / {result["denominators"][i]:,}'
            if rates is not None:
                text = f'<b>{rates[i]:.1f}%</b><small>{text}</small>'
            values.append(text)
        body += row(f'{label}<small>of {denominator}</small>',values)
        if result['reasons']:
            notes.append(f'{label} counts only. '+', '.join(result['reasons']).capitalize()+'.')
        if result['sensitiveMonths']:
            notes.append(f'{label} order changes when omitting one of these months. '+', '.join(result['sensitiveMonths'])+'.')
        if result['sensitiveWeights']:
            notes.append(f'{label} order changes when each month counts equally.')
    if matched:
        for field,label in [('unknown','Unknown punctuality'),('missingMinutes','Missing delay minutes')]:
            if any(r[field] for r in matched):
                body += row(label,[str(r[field]) for r in matched])
    else:
        notes.append('No shared months. Annual counts cannot be compared directly.')
    if skipped:
        notes.append(f'{skipped:,} schedules for these carriers in this direction lack a local departure hour. Only all-day totals include them.')
    headers = ''.join(f'<th scope="col">{escape(option)}</th>' for option in options)
    coverage = ', '.join(months) or 'None'
    return f'''<article id="p-{identifier}">
<div class="tag">{escape(badge)}</div><h2>{escape(direction.replace('-', ' → '))}</h2>
<p class="scope">{escape(name)}</p><table><caption>{len(months)} shared months · origin local time</caption>
<thead><tr><th scope="col">Measure</th>{headers}</tr></thead><tbody>{body}</tbody></table>
<p class="dates">Shared months · {coverage}</p>
{''.join('<p class="note">'+escape(note)+'</p>' for note in notes)}
<a href="#sample-index">All comparisons ↑</a></article>'''


def anchor(pair):
    return hashlib.sha256(repr((pair['group'],pair['options'])).encode()).hexdigest()[:16]


def directory(payload):
    headings = {}
    tables = []
    badge = payload['label'] + ' · ' + payload['period']
    for pair in payload['pairs']:
        direction, mode, *context = pair['group'].split('/')
        title = ' vs '.join(pair['options'])
        if context:
            title += ' · ' + context[0]
        elif mode == 'carriers':
            title += ' · All day'
        headings.setdefault(direction,[]).append(
            f'<li><a href="#p-{anchor(pair)}">{escape(title)}</a></li>')
        tables.append(comparison(pair,payload['excluded'],badge))
    index = ['<h2 id="sample-index">All comparisons</h2>',
             '<p>Choose a direction and a pair below. Interactive filters and shortlists require JavaScript.</p>']
    for direction, links in headings.items():
        name = escape(direction.replace('-', ' → '))
        index.append(f'<details><summary>{name} · {len(links)} comparisons</summary><ul>{"".join(links)}</ul></details>')
    return ''.join(index+tables)
