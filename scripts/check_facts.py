#!/usr/bin/env python3
"""
Pre-deploy quality, facts freshness, and thin-page audit for FlightQuant.
Checks:
  1. Primary-source facts module exists and verifiedAt dates are not stale (>180d).
  2. Zero rendered 'NaN', 'undefined', or '[object Object]' in dist/ HTML <main>.
  3. Zero em dashes (U+2014 or &mdash;) in src/ and dist/.
  4. Zero broken internal links across dist/ HTML files.
  5. Reports <main> word counts for all evergreen pages (/calculators/, /airports/, /airlines/, /guides/)
     and fails on <500w stubs (pass --allow-legacy-guides during Phase 1 guide cleanup if needed).
"""

import argparse
import datetime
import pathlib
import re
import sys
from html.parser import HTMLParser


class MainTextExtractor(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self.in_main = False
        self.skip_depth = 0
        self.chunks: list[str] = []

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag == "main":
            self.in_main = True
        elif self.in_main and tag in ("script", "style", "noscript"):
            self.skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag == "main":
            self.in_main = False
        elif self.in_main and tag in ("script", "style", "noscript") and self.skip_depth > 0:
            self.skip_depth -= 1

    def handle_data(self, data: str) -> None:
        if self.in_main and self.skip_depth == 0:
            self.chunks.append(data)


def extract_main_text(html: str) -> str:
    parser = MainTextExtractor()
    parser.feed(html)
    return " ".join(parser.chunks)


def count_words(text: str) -> int:
    return len(re.findall(r"\b\w+(?:[-'\u2019]\w+)*\b", text))


def main() -> int:
    ap = argparse.ArgumentParser(description="FlightQuant pre-deploy quality and facts gate")
    ap.add_argument("--min-words", type=int, default=500, help="Minimum <main> words for evergreen pages")
    ap.add_argument(
        "--allow-legacy-guides",
        action="store_true",
        help="Warn instead of failing on /guides/<slug>/ stubs while Phase 1 guide cleanup is in progress",
    )
    args = ap.parse_args()

    repo = pathlib.Path(__file__).resolve().parent.parent
    src = repo / "src"
    dist = repo / "dist"
    facts_path = src / "data" / "facts.ts"

    errors: list[str] = []
    warnings: list[str] = []

    # 1. Verify facts.ts exists and check staleness
    if not facts_path.is_file():
        errors.append("Missing src/data/facts.ts primary-source facts module.")
    else:
        facts_text = facts_path.read_text(encoding="utf-8")
        dates = re.findall(r"verifiedAt:\s*'(\d{4}-\d{2}-\d{2})'", facts_text)
        if not dates:
            errors.append("src/data/facts.ts has no verifiedAt dates.")
        else:
            today = datetime.date.today()
            for d_str in dates:
                d = datetime.date.fromisoformat(d_str)
                age = (today - d).days
                if age > 180:
                    warnings.append(f"Stale fact verification date in src/data/facts.ts: {d_str} ({age}d old)")

    if not dist.is_dir():
        print("ERROR: dist/ directory not found. Run `npm run build` first.", file=sys.stderr)
        return 1

    html_files = sorted(dist.rglob("*.html"))

    # 2. Check em dashes across src/ and dist/
    em_dash_files: list[str] = []
    for root in (src, dist):
        for p in root.rglob("*"):
            if p.is_file() and p.suffix in {".astro", ".ts", ".json", ".html", ".xml"}:
                txt = p.read_text(encoding="utf-8", errors="ignore")
                if "\u2014" in txt or "&mdash;" in txt:
                    em_dash_files.append(str(p.relative_to(repo)))
    if em_dash_files:
        errors.append(f"Em dashes found in {len(em_dash_files)} file(s): {', '.join(em_dash_files[:10])}")

    # 3. Check broken internal links, bad tokens, and evergreen word counts
    href_re = re.compile(r'href="(/[^"#?]*)"')
    bad_token_re = re.compile(r"\b(NaN|undefined)\b|\[object Object\]")
    broken_links: list[tuple[str, str]] = []
    bad_token_hits: list[tuple[str, str]] = []
    evergreen_prefixes = ("/calculators/", "/airports/", "/airlines/", "/guides/")
    thin_pages: list[tuple[int, str]] = []

    for hf in html_files:
        rel_path = "/" + str(hf.relative_to(dist)).replace("index.html", "")
        html = hf.read_text(encoding="utf-8", errors="ignore")

        for m in href_re.finditer(html):
            target = m.group(1)
            rel_t = target.lstrip("/")
            if not ((dist / rel_t).is_file() or (dist / rel_t / "index.html").is_file()):
                broken_links.append((rel_path, target))

        main_text = extract_main_text(html)
        bt = bad_token_re.search(main_text)
        if bt:
            bad_token_hits.append((rel_path, bt.group(0)))

        # Evergreen detail pages (exclude index pages like /calculators/, /guides/, /airlines/, /airports/)
        if any(rel_path.startswith(p) and rel_path != p for p in evergreen_prefixes):
            wc = count_words(main_text)
            if wc < args.min_words:
                thin_pages.append((wc, rel_path))

    if broken_links:
        errors.append(f"Broken internal links ({len(broken_links)}): {broken_links[:10]}")
    if bad_token_hits:
        errors.append(f"Rendered NaN/undefined tokens ({len(bad_token_hits)}): {bad_token_hits[:10]}")

    for wc, rel_path in sorted(thin_pages):
        msg = f"Thin evergreen page (<{args.min_words}w): {rel_path} ({wc} words)"
        if args.allow_legacy_guides and rel_path.startswith("/guides/"):
            warnings.append(msg)
        else:
            errors.append(msg)

    print(f"FlightQuant check_facts.py audit: {len(html_files)} HTML pages scanned")
    print(f"  Em dash hits:         {len(em_dash_files)}")
    print(f"  Broken links:         {len(broken_links)}")
    print(f"  NaN/undefined hits:   {len(bad_token_hits)}")
    print(f"  Thin evergreen (<{args.min_words}w): {len(thin_pages)}")

    if warnings:
        print("\nWARNINGS:")
        for w in warnings:
            print(f"  - {w}")

    if errors:
        print("\nERRORS:", file=sys.stderr)
        for e in errors:
            print(f"  - {e}", file=sys.stderr)
        return 1

    print("\nPASS: All required quality and primary-source checks passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
