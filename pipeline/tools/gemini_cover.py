#!/usr/bin/env python3
"""Install a Gemini-generated cover for a FlightQuant news story (fallback when Commons has no fitting photo).

  python3 pipeline/tools/gemini_cover.py <slug> <downloaded image> --alt "what the image shows"

Trims Gemini's corner margin (4.5% off bottom and right), takes the largest centered 16:9 region, writes a
1400x788 JPEG to public/images/news/<slug>.jpg, and sets image, imageAlt and an AI imageCredit on the story.
Same flow as PointsQuant/RatesQuant news_covers.py. Credited real photos still come first.
"""
from __future__ import annotations

import re
import subprocess
import sys
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / 'pipeline'))
import newsjson  # noqa: E402

TRIM = 0.045
W, H = 1400, 788
CREDIT = {'author': 'AI-generated illustration (Google Gemini) for FlightQuant', 'license': 'Illustration',
          'sourceUrl': 'https://flightquant.com/about/', 'ai': True}


def dims(p: Path) -> tuple[int, int]:
    out = subprocess.run(['sips', '-g', 'pixelWidth', '-g', 'pixelHeight', str(p)], capture_output=True, text=True).stdout
    return int(re.search(r'pixelWidth: (\d+)', out).group(1)), int(re.search(r'pixelHeight: (\d+)', out).group(1))


def main(argv: list[str]) -> None:
    if len(argv) < 2 or '--alt' not in argv:
        sys.exit(__doc__)
    slug, src = argv[0], Path(argv[1]).expanduser()
    alt = argv[argv.index('--alt') + 1]
    stories = newsjson.load()
    story = next((s for s in stories if s['slug'] == slug), None)
    if not story:
        sys.exit(f'no story {slug} in news.json')
    out = ROOT / 'public' / 'images' / 'news' / f'{slug}.jpg'
    with tempfile.TemporaryDirectory() as d:
        png = Path(d) / 'src.png'
        subprocess.run(['sips', '-s', 'format', 'png', str(src), '--out', str(png)], capture_output=True, check=True)
        w, h = dims(png)
        uw, uh = int(w * (1 - TRIM)), int(h * (1 - TRIM))
        cw = min(uw, int(uh * 16 / 9))
        ch = int(cw * 9 / 16)
        crop = Path(d) / 'crop.png'
        subprocess.run(['sips', '-c', str(ch), str(cw), '--cropOffset', str((uh - ch) // 2), str((uw - cw) // 2),
                        str(png), '--out', str(crop)], capture_output=True, check=True)
        subprocess.run(['sips', '-s', 'format', 'jpeg', '-s', 'formatOptions', '84', '--resampleHeightWidth', str(H), str(W),
                        str(crop), '--out', str(out)], capture_output=True, check=True)
    story['image'] = f'/images/news/{slug}.jpg'
    story['imageAlt'] = alt
    story['imageCredit'] = dict(CREDIT)
    newsjson.save(stories)
    print(f'ok {slug}: {src.name} {w}x{h} -> {W}x{H} ({out.stat().st_size // 1024} KB), AI credit set')


if __name__ == '__main__':
    main(sys.argv[1:])
