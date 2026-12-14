#!/usr/bin/env python3
"""FlightQuant hits desk scanner, adapted from DollarQuant's pipeline/desks/hitscan.py (MLQ hits desk).
Free feeds, no keys, no AI. Finds the air-travel stories people are reading right now: travel Discover sites,
Google News packs (airlines, delays, TSA, fees, loyalty, crashes/incidents, strikes) and Google Trends US.
Clusters the same story across sources (xN = sources = velocity), scores hit traits, marks coverage against
src/data/news.json (last 60 days). These are DEMAND signals: write from the best source you can get (official
document first; credible named reporting is fine, attributed).
Usage: python3 pipeline/hitscan.py <W> [--hours 8] [--top 60]
"""

import json, re, sys, time, html, gzip, zlib, urllib.request, urllib.parse, datetime as dt, argparse
from concurrent.futures import ThreadPoolExecutor
from email.utils import parsedate_to_datetime
from pathlib import Path

UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 Chrome/130 Safari/537.36"
NOW = dt.datetime.now(dt.timezone.utc)
def GN(q): return "https://news.google.com/rss/search?q=" + urllib.parse.quote_plus(q + " when:1d") + "&hl=en-US&gl=US&ceid=US:en"
FEEDS = {
    # travel Discover machines and trade press
    "View from the Wing": "https://viewfromthewing.com/feed/", "One Mile at a Time": "https://onemileatatime.com/feed/",
    "The Points Guy": "https://thepointsguy.com/feed/", "Simple Flying": "https://simpleflying.com/feed/",
    "Live and Let's Fly": "https://liveandletsfly.com/feed/", "AirlineGeeks": "https://airlinegeeks.com/feed/",
    "Paddle Your Own Kanoo": "https://www.paddleyourownkanoo.com/feed/", "Aviation A2Z": "https://aviationa2z.com/index.php/feed/",
    "Skift": "https://skift.com/feed/", "Travel + Leisure": "https://www.travelandleisure.com/feeds/all",
    "CNBC Travel": "https://www.cnbc.com/id/10000739/device/rss/rss.html",
    "Fox Business": "https://moxie.foxbusiness.com/google-publisher/latest.xml", "Newsweek": "https://www.newsweek.com/rss",
    # Google News packs (last 24h)
    "GN airlines": GN("airline OR airlines OR flight OR flights"),
    "GN carriers": GN("Southwest OR United Airlines OR Delta OR American Airlines OR JetBlue OR Spirit OR Alaska Airlines OR Frontier"),
    "GN disruption": GN("flights cancelled OR delayed OR ground stop OR outage OR FAA"),
    "GN TSA": GN("TSA OR airport security OR REAL ID OR passport"),
    "GN fees": GN("airline (fee OR fees OR refund OR compensation OR baggage OR seat)"),
    "GN loyalty": GN("(miles OR points OR elite status OR lounge OR credit card) airline"),
    "GN safety": GN("plane OR jet OR aircraft (emergency OR crash OR NTSB OR diverted OR turbulence)"),
    "GN labor": GN("pilots OR flight attendants (strike OR union OR contract)"),
    "GN Boeing Airbus": GN("Boeing OR Airbus (order OR delivery OR FAA)"),
    "Trends US": "https://trends.google.com/trending/rss?geo=US",
}
BIG3 = r"\btsa\b|\bfaa\b|southwest|delta|united airlines|american airlines|boeing|spirit|jetblue|real id|passport"
BIG2 = (r"alaska airlines|frontier|allegiant|hawaiian|sun country|breeze|avelo|airbus|ntsb|\bdot\b|duffy|bedford|"
        r"air canada|westjet|porter|ryanair|easyjet|lufthansa|british airways|air france|klm|emirates|qatar|indigo|"
        r"jfk|laguardia|newark|o.hare|lax|atlanta|denver|dfw|heathrow|chase|amex|american express|capital one|"
        r"expedia|airbnb|booking|carnival|royal caribbean|disney|microsoft|crowdstrike|ice\b")
EVERYDAY = (r"flight|fare|fee|refund|compensation|bag|baggage|seat|cancel|delay|ground stop|outage|security|line|"
            r"miles|points|status|lounge|credit card|upgrade|route|nonstop|airport|passenger|travel|holiday|"
            r"christmas|thanksgiving|strike|crash|emergency|turbulence|diverted|evacuat")
SURPRISE = (r"first|record|lawsuit|sues|sued|fraud|ban|bans|banned|warns|warning|alert|urgent|deadline|ends|ending|"
            r"closing|shut|cut|cuts|slash|hike|soar|surge|jump|plunge|drop|doubles|biggest|never|only|quietly|caught|"
            r"fined|probe|investigat|exposed|leak|denied|delay|frozen|seized|arrest|changes|new rule|no longer|free|"
            r"missing|lost|owed|kicked off|removed|chaos|meltdown|grounded|emergency|crash|dies|killed|injured")
NUM = r"(\$\s?\d[\d,.]*\s?(billion|million|bn|m|k)?|\d[\d,.]*\s?(%|percent|x\b|times|years|days|hours|minutes|flights|passengers|jets|planes|routes|miles|points))"
JUNK = r"price target|stock is up|shares (rise|fall|jump)|outperform|underperform|promo code|\bdeals?\b|% off|coupon|sale\b|black friday|cyber monday|gift guide|review:|hands-on|how to watch|wordle|connections|horoscope|podcast|newsletter|quiz|giveaway|sponsored|best .* cards|trip report|^my |^i (flew|tried|tested|booked)"


def get(url):
    req = urllib.request.Request(url, headers={"User-Agent": UA, "Accept-Encoding": "gzip"})
    with urllib.request.urlopen(req, timeout=15) as r:
        raw, enc = r.read(), (r.headers.get("Content-Encoding") or "").lower()
    if raw[:2] == b"\x1f\x8b": raw = gzip.decompress(raw)
    elif enc == "deflate": raw = zlib.decompress(raw)
    return raw.decode("utf-8", "ignore")


def strip(s): return html.unescape(re.sub(r"<!\[CDATA\[|\]\]>|<[^>]+>", "", s or "")).strip()


def when(s):
    s = (s or "").strip()
    for f in (lambda x: parsedate_to_datetime(x), lambda x: dt.datetime.fromisoformat(x.replace("Z", "+00:00"))):
        try:
            t = f(s); return t if t.tzinfo else t.replace(tzinfo=dt.timezone.utc)
        except Exception: pass
    return None


def feed(name, url, hours):
    xml = None
    for attempt in range(3):
        try:
            if "news.google.com" in url: time.sleep(1.5 * attempt + 0.4 * (hash(name) % 5))
            xml = get(url); break
        except Exception as e:
            err = f"error:{str(e)[:50]}"
            if "429" not in err: break
    if xml is None:
        return name, [], err
    out = []
    for blk in re.findall(r"<item\b.*?</item>|<entry\b.*?</entry>", xml, re.S)[:60]:
        t = re.search(r"<title[^>]*>(.*?)</title>", blk, re.S)
        l = re.search(r'<link[^>]*?href="([^"]+)"|<link[^>]*>(.*?)</link>', blk, re.S)
        d = re.search(r"<pubDate>(.*?)</pubDate>|<updated>(.*?)</updated>|<published>(.*?)</published>|<dc:date>(.*?)</dc:date>", blk, re.S)
        traffic = re.search(r"<ht:approx_traffic>(.*?)</ht:approx_traffic>", blk)
        title = re.sub(r"\s+", " ", strip(t.group(1) if t else ""))
        if name.startswith("GN "): title = re.sub(r" - [^-]+$", "", title)
        ts = when(strip(next((g for g in (d.groups() if d else []) if g), "")))
        if not title or (ts and (NOW - ts).total_seconds() / 3600 > hours): continue
        if re.search(JUNK, title, re.I): continue
        if name == "Trends US" and not re.search(BIG3 + "|" + BIG2 + "|" + EVERYDAY, title.lower()): continue
        if name in ("Fox Business", "Newsweek", "CNBC Travel", "Skift", "Travel + Leisure") and not re.search(BIG3 + "|" + BIG2 + "|flight|airline|airport|plane|passenger", title.lower()): continue
        out.append(dict(src=name, title=title, url=strip((l.group(1) or l.group(2)) if l else ""),
                        age_h=round((NOW - ts).total_seconds() / 3600, 1) if ts else None,
                        traffic=strip(traffic.group(1)) if traffic else None))
    return name, out, f"ok {len(out)}" if out else "empty"


STOP = set("the a an and or of to in on for with at by from as is are was were be its it this that after over new says said us how what why your you will can could would has have just now get gets more than about into out up".split())
def toks(s): return {w for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP and len(w) > 2}


def score(title):
    t = title.lower(); s = 0; why = []
    if re.search(BIG3, t): s += 3; why.append("big3")
    elif re.search(BIG2, t): s += 2; why.append("big")
    if re.search(EVERYDAY, t): s += 1.5; why.append("everyday")
    if re.search(NUM, t, re.I): s += 1.5; why.append("number")
    if re.search(r"\b(" + SURPRISE + r")", t): s += 1.5; why.append("surprise")
    return s, why


def main():
    ap = argparse.ArgumentParser(); ap.add_argument("W"); ap.add_argument("--hours", type=float, default=8); ap.add_argument("--top", type=int, default=60)
    a = ap.parse_args(); W = Path(a.W); W.mkdir(parents=True, exist_ok=True); t0 = time.time()
    with ThreadPoolExecutor(12) as ex:
        res = list(ex.map(lambda kv: feed(kv[0], kv[1], a.hours), FEEDS.items()))
    items = [i for _, its, _ in res for i in its]; health = {n: h for n, _, h in res}
    # cluster by shared tokens
    clusters = []
    for it in items:
        tk = toks(it["title"]); placed = False
        for c in clusters:
            if len(tk & c["tok"]) >= max(3, int(0.5 * min(len(tk), len(c["tok"])))):
                c["items"].append(it); c["tok"] |= tk; placed = True; break
        if not placed: clusters.append(dict(tok=set(tk), items=[it]))
    import collections
    covered = []
    newsf = Path(__file__).resolve().parents[1] / "src" / "data" / "news.json"
    cut = (NOW - dt.timedelta(days=60)).date().isoformat()
    for d in json.load(open(newsf)):
        if (d.get("publishedAt") or "")[:10] < cut: continue
        covered.append((d["slug"], toks(" ".join([d.get("title", ""), d.get("excerpt", ""), d["slug"].replace("-", " ")]))))
    global DF
    DF = collections.Counter(w for _, ct in covered for w in ct)
    rows = []
    for c in clusters:
        best = max(c["items"], key=lambda i: score(i["title"])[0])
        s, why = score(best["title"]); srcs = sorted({i["src"] for i in c["items"]})
        s += min(len(srcs) - 1, 4) * 1.0
        if any(i.get("traffic") for i in c["items"]): s += 1; why.append("trends")
        tk = toks(best["title"])
        wt = lambda ws: sum(1 / (1 + DF[w]) ** 0.5 for w in ws)
        m = max(((wt(tk & ct) / max(wt(tk), 1e-9), sl) for sl, ct in covered if tk & ct), default=(0, ""))
        cov = "COVERED" if m[0] >= 0.55 else "maybe" if m[0] >= 0.35 else "new"
        rows.append(dict(score=round(s, 1), why=why, n_src=len(srcs), srcs=srcs, title=best["title"], url=best["url"],
                         age_h=best["age_h"], cov=cov, match=m[1] if m[0] >= 0.35 else "", also=[i["title"] for i in c["items"] if i is not best][:3]))
    rows.sort(key=lambda r: (r["cov"] == "COVERED", -r["score"]))
    out = dict(generated=NOW.isoformat(), hours=a.hours, n_items=len(items), clusters=rows, health=health, runtime_s=round(time.time() - t0, 1))
    (W / "hits_scan.json").write_text(json.dumps(out, indent=1, ensure_ascii=False))
    print(f"== hits: {len(items)} items -> {len(rows)} stories (top {a.top}, uncovered first)")
    for r in rows[: a.top]:
        print(f"  {r['score']:4} [{r['cov']:7}] x{r['n_src']} {','.join(r['why'])[:28]:28} | {r['title'][:110]}" + (f"  -> {r['match'][:50]}" if r["match"] else ""))
    ok = [n for n, h in health.items() if h.startswith("ok")]; bad = [f"{n} ({h})" for n, h in health.items() if not h.startswith("ok")]
    print(f"== health: {len(ok)} ok, {len(bad)} empty/error, {out['runtime_s']}s" + (f" | {'; '.join(bad)}" if bad else ""))


if __name__ == "__main__":
    main()
