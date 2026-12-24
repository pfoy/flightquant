"""Audit the static Pages bundle against an independently saved live search index."""
import argparse
import gzip
import hashlib
from html.parser import HTMLParser
import json
from pathlib import Path
from urllib.parse import unquote, urljoin, urlsplit
from xml.etree import ElementTree

ORIGIN = 'https://flightquant.com'


class Page(HTMLParser):
    def __init__(self, path):
        super().__init__()
        self.refs = set()
        self.ids = set()
        self.robots = []
        self.canonical = []
        self.problems = []
        self.headings = 0
        self.viewport = False
        self.feed(path.read_text())
        self.close()

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'h1':
            self.headings += 1
        if tag == 'meta' and a.get('name') == 'viewport':
            self.viewport = 'width=device-width' in a.get('content', '')
        if tag == 'link' and a.get('rel') == 'canonical':
            self.canonical.append(a.get('href'))
        if tag == 'meta' and a.get('name') == 'robots':
            self.robots.append(a.get('content', '').lower())
        if tag == 'meta' and (a.get('property') or a.get('name')) in {'og:image','twitter:image'}:
            self.refs.add(a.get('content', ''))
        if tag == 'img' and 'alt' not in a:
            self.problems.append('image missing alt')
        if a.get('id'):
            if a['id'] in self.ids:
                self.problems.append('duplicate ID ' + a['id'])
            self.ids.add(a['id'])
        for key in ('href', 'src', 'poster'):
            if a.get(key) and a.get('rel') != 'canonical':
                self.refs.add(a[key])


def news(index):
    rows = json.loads(index.read_text())
    articles = [(r['url'], r['title'], r['excerpt']) for r in rows if r['url'].startswith('/news/')]
    if not articles or len(set(r[0] for r in articles)) != len(articles):
        raise ValueError('Missing or duplicate newsroom entries')
    return set(articles)


def audit(root, live):
    root = root.resolve()
    stories = news(live)
    if stories != news(root / 'search-index.json'):
        raise ValueError('Newsroom changed. Compare with current production before proceeding.')
    files = sorted(f for f in root.rglob('*') if f.is_file())
    manifest = {}
    pages = {}
    errors = []
    sizes = {}
    for f in files:
        name = f.relative_to(root).as_posix()
        if f.is_symlink() or not f.resolve().is_relative_to(root) or f.suffix in {'.py', '.map', '.zip', '.pem', '.ts', '.astro'} or any(part.startswith('.') for part in Path(name).parts):
            raise ValueError('Unexpected asset ' + name)
        data = f.read_bytes()
        manifest[name] = hashlib.sha256(data).hexdigest()
        if f.suffix == '.html':
            url = '/' + name.removesuffix('index.html')
            page = pages[url] = Page(f)
            sizes[url] = len(gzip.compress(data, compresslevel=6))
            if url != '/404.html' and (len(page.robots) != 1 or 'max-image-preview:large' not in page.robots[0] or 'noindex' in page.robots[0]):
                errors.append(url + ' check robots')
            if b'Some feeds did not refresh' in data or '\u2014' in data.decode():
                errors.append(url + ' check feed banner or punctuation')
            if page.headings != 1 or not page.viewport:
                errors.append(url + ' check H1 or viewport')
            if url != '/404.html' and page.canonical != [ORIGIN + url]:
                errors.append(url + ' canonical ' + str(page.canonical))
            errors.extend(url + ' ' + problem for problem in page.problems)
    if {p for p in pages if p.startswith('/news/') and p != '/news/'} != {row[0] for row in stories}:
        errors.append('Rendered article paths differ from production')
    urls = {r['url'] for r in json.loads((root / 'search-index.json').read_text())}
    urls.update(el.text for el in ElementTree.parse(root / 'sitemap-index.xml').iterfind('.//{*}loc'))
    pages['/'].refs.update(urls)
    sources = set()
    for path, page in pages.items():
        for ref in page.refs:
            parsed = urlsplit(urljoin(ORIGIN + path, ref))
            if parsed.netloc != 'flightquant.com':
                if parsed.scheme == 'https':
                    sources.add(parsed.netloc)
                continue
            target = unquote(parsed.path)
            if target not in pages and target.lstrip('/') not in manifest:
                errors.append(path + ' missing ' + target)
            if target in pages and parsed.fragment and unquote(parsed.fragment) not in pages[target].ids:
                errors.append(path + ' missing anchor ' + target + '#' + parsed.fragment)
    if errors:
        raise ValueError('\n'.join(sorted(set(errors))))
    return dict(pages=len(pages), articles=len(stories), externalHosts=len(sources),
                largestGzipBytes=sorted(sizes.items(), key=lambda row: -row[1])[:5], sha256=manifest)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('live', type=Path)
    parser.add_argument('--root', type=Path, default=Path('dist'))
    args = parser.parse_args()
    print(json.dumps(audit(args.root, args.live), indent=2))
