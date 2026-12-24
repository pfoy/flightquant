"""Run after the static build. Check XML destinations and the two airport exports."""
from pathlib import Path
import csv
import json
from xml.etree import ElementTree
root=Path('dist')
origin='https://flightquant.com'
pages={origin+'/'+str(p.relative_to(root)).removesuffix('index.html') for p in root.rglob('index.html')}
for file in ('sitemap-index.xml','news-sitemap.xml','rss.xml'):
    tree=ElementTree.parse(root/file)
    if file=='rss.xml':
        assert tree.getroot().tag=='rss'
        urls=[el.text for el in tree.findall('channel/item/link')]
    else:
        assert tree.getroot().tag=='{http://www.sitemaps.org/schemas/sitemap/0.9}urlset'
        urls=[el.text for el in tree.findall('{*}url/{*}loc')]
    assert urls and len(set(urls))==len(urls) and set(urls)<=pages, file
    if file=='sitemap-index.xml':
        assert set(urls)==pages, pages-set(urls)
    print(file,len(urls))
def data(name):
    return json.loads(Path('src/data/'+name+'.json').read_text())
with (root/'airport-codes.csv').open() as f:
    rows=list(csv.reader(f))[1:]
    assert rows==[[r[k] for k in ('faa','icao','name','city','state','region')]+['2026-12-24'] for r in data('airportCodes')]
    assert len(rows)==435
reports={m['month']:m['source'] for m in data('operatorReports')['months']}
expected={(m['month'],code):(str(n),f'{pct:.1f}',reports[m['month']]+'#page='+str(page))
          for m in data('departureChecks')['months'] for code,(page,n,pct) in m['airports'].items()}
with (root/'on-time/airport-departures.csv').open() as f:
    rows=list(csv.reader(f))[1:]
    assert len(rows)==len(expected)==360
    for month,code,name,total,share,source in rows:
        assert name and expected.pop((month,code))==(total,share,source)
print('435 airports and 360 DOT observations passed')
