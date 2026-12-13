"""Read/write src/data/news.json and guides.json in the repo's house format: indent 2, with flat
objects ({ "label": ..., "url": ... }) and short scalar lists kept on one line.

    from newsjson import load, save
    stories = load(); ...; save(stories)
    guides = load(GUIDES); ...; save(guides, GUIDES)
"""
from __future__ import annotations

import json
import os

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PATH = os.path.join(ROOT, 'src', 'data', 'news.json')
GUIDES = os.path.join(ROOT, 'src', 'data', 'guides.json')


def _scalar(v) -> bool:
    return not isinstance(v, (dict, list))


def _inline(o) -> str | None:
    if isinstance(o, dict) and o and all(_scalar(v) for v in o.values()):
        return '{ ' + ', '.join(f'{json.dumps(k, ensure_ascii=False)}: {json.dumps(v, ensure_ascii=False)}' for k, v in o.items()) + ' }'
    if isinstance(o, list) and o and all(_scalar(v) for v in o) and all(not isinstance(v, str) or len(v) < 60 for v in o):
        return '[' + ', '.join(json.dumps(v, ensure_ascii=False) for v in o) + ']'
    return None


def _fmt(o, ind: int) -> str:
    pad, pad2 = '  ' * ind, '  ' * (ind + 1)
    if isinstance(o, dict):
        if not o:
            return '{}'
        if ind >= 2:
            s = _inline(o)
            if s and len(s) + len(pad) <= 200:
                return s
        return '{\n' + ',\n'.join(f'{pad2}{json.dumps(k, ensure_ascii=False)}: {_fmt(v, ind + 1)}' for k, v in o.items()) + f'\n{pad}}}'
    if isinstance(o, list):
        if not o:
            return '[]'
        s = _inline(o)
        if s and len(s) + len(pad) <= 160:
            return s
        return '[\n' + ',\n'.join(pad2 + _fmt(v, ind + 1) for v in o) + f'\n{pad}]'
    return json.dumps(o, ensure_ascii=False)


def dumps(data) -> str:
    return _fmt(data, 0) + '\n'


def load(path: str = PATH):
    return json.load(open(path))


def save(data, path: str = PATH) -> None:
    open(path, 'w').write(dumps(data))
