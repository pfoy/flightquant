#!/usr/bin/env python3
"""QA gate for FlightQuant news (src/data/news.json). Modeled on DollarQuant's pipeline/news_qa.py.

    python3 pipeline/news_qa.py                 # every story
    python3 pipeline/news_qa.py <slug> [...]    # only these stories (also prints advisory NOTEs)
    python3 pipeline/news_qa.py --warn-only     # never exit 1

FAIL (exit 1): schema keys, category not one of the six desks (src/lib/content.ts DESKS), title length,
takeaways, publishedAt, em dashes, hype words, raw HTML, cover file missing, bad sources, visuals shape
(figure file/alt/source/https sourceUrl, embed URL, chart series length + footnote, table <= 5 columns),
and statutory passenger-rights figures that contradict src/data/facts.ts.
NOTE (advisory, never fails): a story that obviously calls for a visual and has none, a cover with no
credit, and TSA/10-K figures that do not match the site's own data files.
"""
from __future__ import annotations

import json
import os
import re
import sys
from datetime import datetime, timezone

CHECK_FRESH: set = set()  # slugs named on the command line (new stories); --update skips the freshness check

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, 'src', 'data')
KEYS = ['slug', 'title', 'category', 'publishedAt', 'readTime', 'author', 'image', 'imageAlt', 'excerpt',
        'keyTakeaways', 'body', 'sources']
BANNED = ['massive', 'stunning', 'blockbuster', 'shocking', 'jaw-dropping', 'bombshell', 'skyrocket', 'plummet',
          'game-changer', 'game changer', 'in conclusion', 'delve', 'navigate the', 'landscape',
          'it is important to note', 'buckle up', 'chaos', 'nightmare']


def desks() -> set[str]:
    src = open(os.path.join(ROOT, 'src', 'lib', 'content.ts')).read()
    block = src[src.index('export const DESKS'):]
    block = block[:block.index('] as const')]
    return set(re.findall(r"name: '([^']+)'", block))


DESKS = desks()


def strings(o) -> list[str]:
    if isinstance(o, str):
        return [o]
    if isinstance(o, list):
        return [s for x in o for s in strings(x)]
    if isinstance(o, dict):
        return [s for k, v in o.items() if k not in ('url', 'src', 'sourceUrl', 'image', 'licenseUrl')
                for s in strings(v)]
    return []


def public_file(path: str) -> bool:
    return path.startswith('/') and os.path.exists(os.path.join(ROOT, 'public', path.lstrip('/')))


# Passenger-rights figures that must match src/data/facts.ts (EU261_FACTS, UK261_FACTS, US_DOT_REFUND_FACTS)
EU_OK = {'250', '300', '400', '600'}
UK_OK = {'220', '260', '350', '520'}


def facts_errors(text: str) -> list[str]:
    errs = []
    if re.search(r'EU ?261|261/2004', text):
        for m in re.finditer(r'(?:EUR|€)\s?(\d{3,4})\b|\b(\d{3,4})\s?(?:EUR|euros?)\b', text):
            v = m.group(1) or m.group(2)
            if v not in EU_OK and not re.search(r'fare|ticket|price', text[max(0, m.start() - 60):m.end() + 40], re.I):
                errs.append(f'EU261 amount EUR {v} is not a statutory amount (250/400/600, 300 reduced)')
    for m in re.finditer(r'(?:GBP|£)\s?(\d{3})\b', text):
        if 'UK261' in text and m.group(1) not in UK_OK:
            errs.append(f'UK261 amount GBP {m.group(1)} is not statutory (220/350/520, 260 reduced)')
    if re.search(r'UK ?261(?:(?!EU|261/2004)[^.]){0,140}(?:EUR|€)\s?(250|400|600)', text):
        errs.append('UK261 pays in pounds (GBP 220/350/520), not euros')
    for m in re.finditer(r'(\d{1,2})\s+business days', text):
        if 'refund' in text[max(0, m.start() - 120):m.end() + 60].lower() and m.group(1) != '7':
            errs.append(f'DOT card refunds are due in 7 business days, not {m.group(1)}')
    for m in re.finditer(r'(\d{1,2})\s+calendar days', text):
        ctx = text[max(0, m.start() - 120):m.end() + 60].lower()
        if 'refund' in ctx and 'dot' in ctx and m.group(1) != '20':
            errs.append(f'DOT non-card refunds are due in 20 calendar days, not {m.group(1)}')
    return errs


def visual_errors(a: dict) -> list[str]:
    errs = []
    n = len(a.get('body', []))
    for i, v in enumerate(a.get('visuals') or [], 1):
        if not isinstance(v.get('after'), int) or not 0 <= v['after'] < max(n, 1):
            errs.append(f'visual {i}: "after" must be a body paragraph index 0..{n - 1}')
        kinds = [k for k in ('figure', 'embed', 'quote', 'chart', 'table', 'agenda') if v.get(k)]
        if len(kinds) != 1:
            errs.append(f'visual {i}: needs exactly one of figure|embed|quote|chart|table|agenda (has {kinds})')
        ag = v.get('agenda')
        if ag and not (isinstance(ag.get('items'), list) and ag['items'] and all(it.get('title') for it in ag['items'])):
            errs.append(f'visual {i}: agenda needs items with a title each')
        fg = v.get('figure')
        if fg:
            if fg.get('fetch') and not fg.get('src'):
                errs.append(f'visual {i}: figure not fetched yet (run pipeline/news_figures.py)')
            elif not public_file(fg.get('src', '')):
                errs.append(f"visual {i}: figure file missing {fg.get('src')}")
            if not (fg.get('alt') and fg.get('source') and str(fg.get('sourceUrl', '')).startswith('https://')):
                errs.append(f'visual {i}: figure needs alt, source and an https sourceUrl')
        em = v.get('embed')
        if em:
            ok = (em.get('type') == 'x' and re.match(r'^https://(x|twitter)\.com/[^/]+/status/\d+', em.get('url', ''))) or \
                 (em.get('type') == 'youtube' and re.search(r'(youtu\.be/|v=|embed/|shorts/)[A-Za-z0-9_-]{11}', em.get('url', '')))
            if not ok:
                errs.append(f'visual {i}: embed needs type x|youtube and a status/video URL')
        q = v.get('quote')
        if q and not (q.get('text') and q.get('attribution')):
            errs.append(f'visual {i}: quote needs text and attribution')
        c = v.get('chart')
        if c:
            if c.get('type') not in ('bar', 'line', 'hbar') or not c.get('footnote'):
                errs.append(f'visual {i}: chart needs type bar|line|hbar and a footnote naming the source')
            if not 1 <= len(c.get('series', [])) <= 4:
                errs.append(f'visual {i}: chart needs 1-4 series')
            for ser in c.get('series', []):
                if len(ser.get('data', [])) != len(c.get('categories', [])):
                    errs.append(f"visual {i}: chart series {ser.get('name')!r} length != categories")
        t = v.get('table')
        if t:
            if len(t.get('headers', [])) > 5:
                errs.append(f'visual {i}: table over 5 columns')
            if any(len(r) != len(t.get('headers', [])) for r in t.get('rows', [])):
                errs.append(f'visual {i}: table row width != headers')
    return errs


def check(a: dict, slugs: list[str]) -> list[str]:
    errs = [f'missing key {k}' for k in KEYS if k not in a]
    if errs:
        return errs
    if slugs.count(a['slug']) > 1:
        errs.append('duplicate slug')
    if not re.fullmatch(r'[a-z0-9]+(?:-[a-z0-9]+)*', a['slug']):
        errs.append('slug must be lowercase-hyphenated')
    if a['category'] not in DESKS:
        errs.append(f"category {a['category']!r} is not a desk: {sorted(DESKS)}")
    if not 45 <= len(a['title']) <= 100:
        errs.append(f"title length {len(a['title'])} (aim 55-80)")
    lead = re.match(r'^\$?\d[\d,.]*[BMK%]?\b', a['title'])
    if lead and lead.group(0) not in {'737', '747', '757', '767', '777', '787'}:
        errs.append('headline starts with a bare number (WRITER_BRIEF headline rule: lead with who did what)')
    if re.search(r':\s', a['title']):
        errs.append('headline uses the "Stat: Tag" colon formula (WRITER_BRIEF headline rule)')
    if not 2 <= len(a['keyTakeaways']) <= 5:
        errs.append(f"{len(a['keyTakeaways'])} takeaways (want 3-4)")
    try:
        datetime.fromisoformat(a['publishedAt'].replace('Z', '+00:00'))
    except Exception:  # noqa: BLE001
        errs.append('publishedAt not ISO')
    else:
        # A story named on the command line is being published now: no backdating (owner 2026-12-14).
        age_h = (datetime.now(timezone.utc) - datetime.fromisoformat(a['publishedAt'].replace('Z', '+00:00'))).total_seconds() / 3600
        if CHECK_FRESH and a['slug'] in CHECK_FRESH and age_h > 3:
            errs.append(f'publishedAt is {age_h:.0f}h old: stamp the real publish time, not when the news broke')
        if age_h < -0.25:
            errs.append('publishedAt is in the future')
    if not a['body'] or any(not isinstance(p, str) or not p.strip() for p in a['body']):
        errs.append('empty body paragraph')
    text = ' '.join(strings({k: v for k, v in a.items() if k != 'sources'}))
    if '—' in json.dumps(a, ensure_ascii=False):
        errs.append('em dash present')
    if re.search(r'<(?!\s)[a-zA-Z/][^>]*>', text):
        errs.append('raw HTML in text')
    low = text.lower()
    errs += [f'banned phrase "{w}"' for w in BANNED if re.search(r'\b' + re.escape(w) + r'\b', low)]
    if not public_file(a['image']):
        errs.append(f"cover image file missing {a['image']}")
    if not a['sources']:
        errs.append('no sources')
    for i, s in enumerate(a['sources'], 1):
        u = s.get('url', '')
        if not s.get('label') or not u.startswith('https://'):
            errs.append(f'source {i} needs a label and an https url')
        elif 'news.google.com' in u:
            errs.append(f'source {i} is a Google News redirect: cite the publisher URL')
    cr = a.get('imageCredit')
    if cr and not (cr.get('author') and cr.get('license') and str(cr.get('sourceUrl', '')).startswith('https://')):
        errs.append('imageCredit needs author, license and an https sourceUrl')
    errs += visual_errors(a)
    # corrections quote the old wrong figure on purpose, so `updates` is not fact-checked
    errs += facts_errors(' '.join(strings({k: v for k, v in a.items() if k not in ('sources', 'updates')})))
    return errs


def tsa_numbers() -> set[int]:
    try:
        d = json.load(open(os.path.join(DATA, 'tsa_daily.json')))
        t = json.load(open(os.path.join(DATA, 'tsa_volumes.json')))
    except OSError:
        return set()
    vals = {n for rows in d['years'].values() for _, n in rows}
    vals |= {t.get('avg7Day') or 0, t.get('avg7DayPriorYear') or 0, t.get('ytdTotal') or 0}
    return vals


def notes(a: dict) -> list[str]:
    out = []
    vis = a.get('visuals') or []
    kinds = {k for v in vis for k in ('figure', 'embed', 'chart', 'table', 'quote', 'agenda') if v.get(k)}
    blob = (json.dumps(a.get('sources', [])) + ' ' + a['title'] + ' ' + ' '.join(a['body'])).lower()
    if re.search(r'(x|twitter)\.com/[^/]+/status/', blob) and 'embed' not in kinds:
        out.append('visual: cites an X post but has no embed')
    # MLQ-style enrichment (owner 2026-12-17): a table does not stand in for the document itself.
    if re.search(r'airworthiness directive|emergency ad\b|ntsb preliminary|preliminary report|final rule|federal register|'
                 r'roll call|inspector general|consent order|8-k|\.pdf', blob) and 'figure' not in kinds:
        out.append('visual: cites an official document: show its key page as a figure (news_figures.py --pdf)')
    if a['category'] in ('Fleet & Orders', 'Airlines & Routes') and re.search(
            r'deliver|\border|cabin|seat|first flight|debut|launch|retire|fleet', blob) and 'figure' not in kinds:
        out.append('visual: aircraft/cabin story with no in-article photo (news_figures.py --commons, actual type + livery)')
    if not vis and len(a['body']) >= 5:
        out.append('visual: none at all on a full story: add the one that fits (figure, embed, chart, table, quote) or say why not')
    if a['category'] == 'TSA & Demand' and not kinds & {'chart', 'table'}:
        out.append('visual: TSA story with no chart (build one from src/data/tsa_daily.json)')
    if a['category'] == 'Airline Finance' and re.search(r'10-k|revenue|net income', blob) and not kinds & {'chart', 'table'}:
        out.append('visual: 10-K figures with no chart/table (src/data/companies.json)')
    if not a.get('imageCredit'):
        out.append('cover: no imageCredit (use a credited Commons or US-government photo: news_figures.py --cover)')
    # Numbers vs the site's own data
    if a['category'] == 'TSA & Demand':
        known = tsa_numbers()
        for m in re.findall(r'\b([1-3],\d{3},\d{3})\b', ' '.join(a['body'] + a['keyTakeaways'])):
            n = int(m.replace(',', ''))
            if known and n not in known:
                out.append(f'data: TSA figure {m} is not in src/data/tsa_daily.json (typo or other source?)')
    try:
        comp = {c['name'].split()[0].lower(): c for c in json.load(open(os.path.join(DATA, 'companies.json')))['companies']}
    except OSError:
        comp = {}
    for para in a['body']:
        for name, c in comp.items():
            m = re.search(rf'\b{name}\b[^.]{{0,80}}?\$(\d+\.\d\d) billion in (?:annual )?revenue', para, re.I)
            if m and abs(float(m.group(1)) - c['revenueB']) > 0.05:
                out.append(f"data: {c['ticker']} revenue ${m.group(1)}B vs companies.json ${c['revenueB']}B")
    return out


def main() -> int:
    args = [x for x in sys.argv[1:] if not x.startswith('--')]
    if '--update' not in sys.argv:
        CHECK_FRESH.update(args)
    stories = json.load(open(os.path.join(DATA, 'news.json')))
    slugs = [a.get('slug') for a in stories]
    pick = [a for a in stories if not args or a.get('slug') in args]
    missing = set(args) - set(slugs)
    if missing:
        print('FAIL unknown slug(s):', ', '.join(sorted(missing)))
    bad = len(missing)
    for a in pick:
        e = check(a, slugs)
        if e:
            bad += 1
            print('FAIL', a.get('slug'), '; '.join(e))
        if args or '--notes' in sys.argv:
            for n in notes(a):
                print('NOTE', a['slug'], n)
    print(f'{len(pick) - bad}/{len(pick)} passed')
    return 0 if '--warn-only' in sys.argv or not bad else 1


if __name__ == '__main__':
    sys.exit(main())
