"""Local reviewed editions. Never installs files into the working tree or deploys."""
import argparse
from datetime import date, timedelta
import fcntl
import hashlib
import json
import os
from pathlib import Path
import re
import shutil
import tempfile

ROOTS = ('src/data', 'dist', 'docs/flagships/departure-hours.csv')
REQUIRED = {'src/data/news.json', 'src/data/weeklyCounts.json', 'dist/index.html',
            'dist/weekly/index.html', 'docs/flagships/departure-hours.csv'}


def require(ok, reason):
    if not ok:
        raise ValueError(reason)


def digest(data):
    return hashlib.sha256(data).hexdigest()


def check_week(body):
    def unique(pairs):
        require(len(dict(pairs)) == len(pairs), 'Duplicate weekly input')
        return dict(pairs)
    data = json.loads(body, object_pairs_hook=unique)
    start = date.fromisoformat(data['start'])
    dates = {(start + timedelta(days=i-offset)).isoformat() for i in range(7) for offset in (0, 7, 364)}
    require(start.weekday() == 0 and set(data['counts']) == dates, 'Weekly coverage')
    require(all(type(n) is int and n > 0 for n in data['counts'].values()), 'Invalid count')


def inventory(root):
    files = {}
    for name in ROOTS:
        path = root / name
        require(path.exists() and path.resolve() == root.resolve() / name, 'Missing or linked root '+name)
        for file in sorted(path.rglob('*')) if path.is_dir() else [path]:
            require(not file.is_symlink(), 'Linked file '+str(file))
            if file.is_dir():
                continue
            require(file.is_file(), 'Not a regular file')
            body = file.read_bytes()
            if file == root / 'src/data/weeklyCounts.json':
                check_week(body)
            files[file.relative_to(root).as_posix()] = [digest(body), len(body)]
    require(REQUIRED <= files.keys(), 'Missing required data or HTML')
    return files


def edition(files):
    return digest(json.dumps(files, sort_keys=True, separators=(',', ':')).encode())


def current(store):
    path = store / 'CURRENT'
    if not path.exists():
        return 'empty'
    token = path.read_text().strip()
    require(re.fullmatch(r'[1-9][0-9]*:[a-f0-9]{64}', token), 'Invalid archive pointer')
    return token


def verify(store, key):
    require(re.fullmatch('[a-f0-9]{64}', key), 'Invalid edition digest')
    root = store / key
    files = inventory(root)
    require(edition(files) == key and json.loads((root / 'manifest.json').read_bytes()) == files,
            'Archive checksum mismatch')
    return files


def copy_checked(source, target, files):
    for name, (expected, _) in files.items():
        src = source / name
        require(src.resolve() == source.resolve() / name, 'Input path changed')
        dest = target / name
        dest.parent.mkdir(parents=True, exist_ok=True)
        shutil.copyfile(src, dest)
        require(digest(dest.read_bytes()) == expected, 'Changed during copy '+name)
    require(inventory(target) == files, 'Incomplete copy')


def separate(root, store):
    a, b = root.resolve(), store.resolve()
    require(not (a.is_relative_to(b) or b.is_relative_to(a)), 'Use a separate archive outside the site')


def capture(root, store, approved, expected):
    separate(root, store)
    files = inventory(root)
    require(edition(files) == approved, 'Candidate differs from reviewed digest')
    store.mkdir(parents=True, exist_ok=True)
    with tempfile.TemporaryDirectory(dir=store) as tmp:
        stage = Path(tmp) / 'edition'
        copy_checked(root, stage, files)
        (stage / 'manifest.json').write_text(json.dumps(files, sort_keys=True, indent=2))
        with (store / 'lock').open('a') as lock:
            fcntl.flock(lock, fcntl.LOCK_EX)
            token = current(store)
            require(expected == token, 'Stale writer. Review the newer edition')
            revision = 0
            if token != 'empty':
                number, previous = token.split(':')
                revision = int(number)
                old = verify(store, previous)
                required = {p for p in old if not p.startswith('dist/') or p.endswith('.html')}
                require(required <= files.keys(), 'Lost input or page coverage')
            require(inventory(root) == files, 'Candidate changed during capture')
            dest = store / approved
            if dest.exists():
                verify(store, approved)
            else:
                stage.rename(dest)
            if token.endswith(':'+approved):
                return token
            updated = f'{revision+1}:{approved}'
            pointer = Path(tmp) / 'pointer'
            pointer.write_text(updated+'\n')
            os.replace(pointer, store / 'CURRENT')
            return updated


def restore(store, key):
    files = verify(store, key)
    # Private unique parent. An interrupted restore never exposes a finished edition.
    parent = Path(tempfile.mkdtemp(prefix='restore-', dir=store))
    try:
        stage = parent / 'partial'
        copy_checked(store / key, stage, files)
        require(edition(inventory(stage)) == key, 'Restored digest mismatch')
        return stage.rename(parent / 'verified')
    except BaseException:
        shutil.rmtree(parent)
        raise


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('action', choices=['inspect','capture','verify','restore'])
    parser.add_argument('store', type=Path)
    parser.add_argument('--digest')
    parser.add_argument('--expect')
    args = parser.parse_args()
    root, store = Path.cwd(), args.store.resolve()
    separate(root, store)
    if args.action == 'inspect':
        files = inventory(root)
        token = current(store)
        print('Current', token)
        print('Candidate', edition(files), len(files), 'files', sum(v[1] for v in files.values()), 'bytes')
        if token != 'empty':
            old = verify(store, token.split(':')[1])
            for name in sorted(files.keys() | old.keys()):
                if files.get(name) != old.get(name):
                    print('added' if name not in old else 'missing' if name not in files else 'changed', name)
        return
    if not args.digest:
        parser.error('Supply --digest from the review record')
    if args.action == 'capture':
        if not args.expect:
            parser.error('Supply --expect from the start of review')
        print(capture(root, store, args.digest, args.expect))
    elif args.action == 'verify':
        print(len(verify(store, args.digest)), 'files verified')
    else:
        print(restore(store, args.digest))


if __name__ == '__main__':
    main()
