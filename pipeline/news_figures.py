#!/usr/bin/env python3
"""Fetch primary-source visuals and credited cover photos for FlightQuant news (never decorative).
Adapted from DollarQuant's pipeline/news_figures.py for src/data/news.json (`visuals` list).

1. Pending figures. A writer adds to a story's "visuals":
     {"after": 2, "figure": {"fetch": "<https image or PDF URL>", "page": 1, "alt": "...",
      "caption": "Fact-first caption.", "source": "FAA", "sourceUrl": "https://..."}}
   Then:  python3 pipeline/news_figures.py [slug ...]
   Downloads it, writes a <=1400px JPEG to public/images/news/fig/<slug>-<n>.jpg, sets "src", drops "fetch".
   PDFs need "page" (1-indexed; rendered with pdftoppm). Use for FAA/DOT/NTSB documents (US government
   works, public domain): show the one page that carries the news, never a cover page.

2. Credited cover photo from Wikimedia Commons (checks the license is CC0 / public domain / CC BY / CC BY-SA):
     python3 pipeline/news_figures.py --cover "File:Name.jpg" <slug> [--alt "..."] [--guide]
   Writes public/images/news/<slug>.jpg (guides: public/images/guides/<slug>.jpg), sets image + imageCredit.
   Pick a photo that shows the right carrier / airport / aircraft type (never a foreign carrier on a US story).

3. In-article photo from Commons:
     python3 pipeline/news_figures.py --commons "File:Name.jpg" <slug> --after N --caption "..." [--alt "..."]

4. Official document page (FAA order, DOT rule, NTSB report):
     python3 pipeline/news_figures.py --pdf <https PDF URL> <slug> --page P --after N --caption "..." \\
         --source "FAA Order JO 7210.3" --source-url <landing page URL>
"""
from __future__ import annotations

import json
import os
import re
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import newsjson  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
FIG_DIR = ROOT / 'public' / 'images' / 'news' / 'fig'
UA = {'User-Agent': 'FlightQuantNewsroom/1.0 (source figures; https://flightquant.com/about/)'}
MAX_W = 1400
OK_LICENSES = re.compile(r'^(CC0|Public domain|PD|CC BY(-SA)? \d(\.\d)?|CC BY(-SA)? \d\.\d [a-z]+)', re.I)


def fetch(url: str) -> tuple[bytes, str]:
    if not url.startswith('https://'):
        raise ValueError(f'not https: {url}')
    for k in range(6):  # Commons rate-limits bursts (429): back off and retry
        try:
            r = urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=60)
            return r.read(), (r.headers.get('Content-Type') or '').lower()
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise
            time.sleep(20 * (k + 1))
    raise RuntimeError(f'rate limited: {url}')


def to_jpeg(raw: bytes, ctype: str, url: str, page: int | None, out: Path) -> None:
    with tempfile.TemporaryDirectory() as d:
        d = Path(d)
        if 'pdf' in ctype or url.lower().split('?')[0].endswith('.pdf'):
            if not page:
                raise ValueError('PDF figure needs "page"')
            (d / 'f.pdf').write_bytes(raw)
            subprocess.run(['pdftoppm', '-r', '130', '-f', str(page), '-l', str(page), '-jpeg', '-singlefile',
                            str(d / 'f.pdf'), str(d / 'p')], check=True, capture_output=True)
            src = d / 'p.jpg'
        else:
            if not ctype.startswith('image/'):
                raise ValueError(f'not an image ({ctype})')
            src = d / 'img'
            src.write_bytes(raw)
        dims = subprocess.run(['sips', '-g', 'pixelWidth', str(src)], capture_output=True, text=True).stdout
        w = int(dims.strip().split()[-1])
        args = ['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '82']
        if w > MAX_W:
            args += ['--resampleWidth', str(MAX_W)]
        out.parent.mkdir(parents=True, exist_ok=True)
        subprocess.run(args + [str(src), '--out', str(out)], check=True, capture_output=True)


def commons(title: str) -> dict:
    """Commons file info: 1400px thumb URL, author, license (refuses non-free licenses)."""
    title = title if title.startswith('File:') else 'File:' + title
    api = 'https://commons.wikimedia.org/w/api.php?' + urllib.parse.urlencode(dict(
        action='query', titles=title, prop='imageinfo', iiprop='size|extmetadata|url', iiurlwidth=MAX_W, format='json'))
    page = next(iter(json.loads(fetch(api)[0])['query']['pages'].values()))
    if 'imageinfo' not in page:
        sys.exit(f'not found on Commons: {title}')
    ii = page['imageinfo'][0]
    m = ii.get('extmetadata', {})
    lic = (m.get('LicenseShortName') or {}).get('value', '')
    if not OK_LICENSES.match(lic):
        sys.exit(f'license not allowed: {lic!r} ({title})')
    artist = re.sub(r'<[^>]+>', '', (m.get('Artist') or {}).get('value', '')).strip() or 'Unknown'
    artist = re.sub(r'\s+', ' ', artist)
    return {
        'thumb': ii.get('thumburl') or ii['url'],
        'width': ii['width'],
        'credit': {
            'author': artist[:80],
            'license': lic,
            **({'licenseUrl': m['LicenseUrl']['value']} if m.get('LicenseUrl') else {}),
            'sourceUrl': ii['descriptionurl'],
        },
    }


def process(story: dict) -> int:
    changed = 0
    for n, v in enumerate(story.get('visuals') or [], 1):
        fg = v.get('figure')
        if not fg or not fg.get('fetch') or fg.get('src'):
            continue
        out = FIG_DIR / f"{story['slug']}-{n}.jpg"
        try:
            raw, ctype = fetch(fg['fetch'])
            to_jpeg(raw, ctype, fg['fetch'], fg.get('page'), out)
        except Exception as e:  # never block a publish: report and leave the spec for a human
            print(f"FAIL {story['slug']} visual {n}: {e}")
            continue
        fg['src'] = f'/images/news/fig/{out.name}'
        fg.pop('fetch', None)
        fg.pop('page', None)
        changed += 1
        print(f"ok {story['slug']} visual {n} -> {fg['src']}")
    return changed


def opt(argv: list[str], name: str, default=None):
    return argv[argv.index(name) + 1] if name in argv else default


def find(items: list[dict], slug: str) -> dict:
    for a in items:
        if a['slug'] == slug:
            return a
    sys.exit(f'unknown slug {slug}')


def main(argv: list[str]) -> None:
    guide = '--guide' in argv
    argv = [x for x in argv if x != '--guide']
    path = newsjson.GUIDES if guide else newsjson.PATH
    if argv[:1] == ['--cover']:
        title, slug = argv[1], argv[2]
        items = newsjson.load(path)
        a = find(items, slug)
        info = commons(title)
        rel = f"/images/{'guides' if guide else 'news'}/{slug}.jpg"
        raw, ctype = fetch(info['thumb'])
        to_jpeg(raw, ctype, info['thumb'], None, ROOT / 'public' / rel.lstrip('/'))
        a['image'] = rel
        if opt(argv, '--alt'):
            a['imageAlt'] = opt(argv, '--alt')
        a['imageCredit'] = info['credit']
        if guide:  # guides.json is hand-formatted: patch only this entry's image fields
            txt = open(path).read()
            start = txt.index(f'"slug": "{slug}"')
            seg_end = txt.find('"slug": ', start + 10)
            seg_end = len(txt) if seg_end < 0 else seg_end
            seg = txt[start:seg_end]
            seg = re.sub(r'"image": "[^"]*"', f'"image": "{rel}"', seg, count=1)
            if opt(argv, '--alt'):
                seg = re.sub(r'"imageAlt": "(?:[^"\\]|\\.)*"', '"imageAlt": ' + json.dumps(a['imageAlt'], ensure_ascii=False), seg, count=1)
            cred = '"imageCredit": ' + newsjson._inline(info['credit'])
            if '"imageCredit"' in seg:
                seg = re.sub(r'"imageCredit": \{[^}]*\}', lambda _m: cred, seg, count=1)
            else:
                m = re.search(r'"imageAlt": "(?:[^"\\]|\\.)*",', seg)
                seg = seg[:m.end()] + '\n    ' + cred + ',' + seg[m.end():]
            open(path, 'w').write(txt[:start] + seg + txt[seg_end:])
            json.load(open(path))  # still valid JSON
        else:
            newsjson.save(items, path)
        print(f'ok cover {slug} -> {rel} ({info["credit"]["license"]}, {info["credit"]["author"]})')
        return
    if argv[:1] in (['--commons'], ['--pdf']):
        kind, ref, slug = argv[0], argv[1], argv[2]
        items = newsjson.load()
        a = find(items, slug)
        after = int(opt(argv, '--after', len(a['body']) - 1))
        if kind == '--commons':
            info = commons(ref)
            cr = info['credit']
            fig = {'fetch': info['thumb'], 'alt': opt(argv, '--alt', opt(argv, '--caption', '')),
                   'caption': opt(argv, '--caption', ''),
                   'source': f"{cr['author']} / Wikimedia Commons, {cr['license']}", 'sourceUrl': cr['sourceUrl']}
        else:
            fig = {'fetch': ref, 'page': int(opt(argv, '--page', 1)), 'alt': opt(argv, '--alt', opt(argv, '--caption', '')),
                   'caption': opt(argv, '--caption', ''), 'source': opt(argv, '--source', ''),
                   'sourceUrl': opt(argv, '--source-url', ref)}
        a.setdefault('visuals', []).append({'after': after, 'figure': fig})
        process(a)
        newsjson.save(items)
        return
    slugs = [x for x in argv if not x.startswith('--')]
    items = newsjson.load()
    total = sum(process(a) for a in items if not slugs or a['slug'] in slugs)
    if total:
        newsjson.save(items)
    print(f'{total} figure(s) fetched')


if __name__ == '__main__':
    main(sys.argv[1:])
