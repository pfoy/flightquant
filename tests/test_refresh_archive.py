from concurrent.futures import ThreadPoolExecutor
import json
from pathlib import Path
import shutil
import tempfile
from threading import Barrier
import unittest
from unittest.mock import patch

from scripts import refresh_archive as archive


class RefreshArchive(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        root = Path(temp.name)
        self.store = root / 'archive'
        self.site = root / 'site'
        for name in archive.REQUIRED | {'dist/airports/index.html', 'src/data/airportReports.json'}:
            file = self.site / name
            file.parent.mkdir(parents=True, exist_ok=True)
            file.write_text('reviewed')
        self.week = self.site / 'src/data/weeklyCounts.json'
        shutil.copyfile('src/data/weeklyCounts.json', self.week)
        self.page = self.site / 'dist/weekly/index.html'
        self.key = archive.edition(archive.inventory(self.site))
        self.token = archive.capture(self.site, self.store, self.key, 'empty')

    def test_duplicates_and_missing_days(self):
        self.assertEqual(self.token, archive.capture(self.site, self.store, self.key, self.token))
        data = json.loads(self.week.read_bytes())
        day, value = data['counts'].popitem()
        self.week.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError, 'coverage'):
            archive.inventory(self.site)
        data['counts'][day] = value
        self.week.write_text(json.dumps(data).replace('"counts": {', '"counts": {"'+day+'": 1,'))
        with self.assertRaisesRegex(ValueError, 'Duplicate'):
            archive.inventory(self.site)
        self.assertEqual(self.token, archive.current(self.store))

    def test_lost_page_and_checksum(self):
        self.page.write_text('late change')
        with self.assertRaisesRegex(ValueError, 'digest'):
            archive.capture(self.site, self.store, self.key, self.token)
        (self.site / 'dist/airports/index.html').unlink()
        key = archive.edition(archive.inventory(self.site))
        with self.assertRaisesRegex(ValueError, 'coverage'):
            archive.capture(self.site, self.store, key, self.token)
        self.assertEqual(self.token, archive.current(self.store))

    def test_interrupted_commit_then_retry(self):
        self.page.write_text('new')
        key = archive.edition(archive.inventory(self.site))
        with patch.object(archive.os, 'replace', side_effect=OSError('interrupted')):
            with self.assertRaises(OSError):
                archive.capture(self.site, self.store, key, self.token)
        self.assertEqual(self.token, archive.current(self.store))
        self.assertEqual('2:'+key, archive.capture(self.site, self.store, key, self.token))
        original = archive.restore(self.store, self.key)
        self.assertEqual('reviewed', (original / 'dist/weekly/index.html').read_text())
        self.assertEqual('new', self.page.read_text())
        self.assertEqual('2:'+key, archive.current(self.store))

    def test_corruption(self):
        for name in ['src/data/news.json', 'dist/index.html', 'manifest.json']:
            path = self.store / self.key / name
            contents = path.read_bytes()
            path.write_bytes(b'{}')
            with self.assertRaisesRegex(ValueError, 'checksum'):
                archive.restore(self.store, self.key)
            path.write_bytes(contents)
        self.assertFalse(list(self.store.glob('restore-*')))

    def test_racing_writers_and_old_token(self):
        barrier = Barrier(2)
        def compete(number):
            copy = self.site.parent / str(number)
            shutil.copytree(self.site, copy)
            (copy/'dist/weekly/index.html').write_text(str(number))
            key = archive.edition(archive.inventory(copy))
            barrier.wait(timeout=10)
            try:
                return archive.capture(copy, self.store, key, self.token)
            except ValueError as error:
                self.assertIn('Stale writer', str(error))
                return None
        with ThreadPoolExecutor(max_workers=2) as pool:
            results = list(pool.map(compete, [1, 2]))
        winner = archive.current(self.store)
        self.assertCountEqual(results, [winner, None])
        self.assertEqual('3:'+self.key, archive.capture(self.site, self.store, self.key, winner))
        with self.assertRaisesRegex(ValueError, 'Stale writer'):
            archive.capture(self.site, self.store, self.key, self.token)

    def test_mutation_during_copy(self):
        copy = archive.copy_checked
        def race(*args):
            copy(*args)
            self.page.write_text('other writer')
        with patch.object(archive, 'copy_checked', side_effect=race):
            with self.assertRaisesRegex(ValueError, 'changed during'):
                archive.capture(self.site, self.store, self.key, self.token)
        self.assertEqual(self.token, archive.current(self.store))

    def test_separation_and_links(self):
        with self.assertRaisesRegex(ValueError, 'separate'):
            archive.capture(self.site, self.site/'dist/store', self.key, 'empty')
        (self.site/'dist/ref').symlink_to(self.page)
        with self.assertRaisesRegex(ValueError, 'Linked'):
            archive.inventory(self.site)
        with self.assertRaisesRegex(ValueError, 'Invalid edition'):
            archive.restore(self.store, '../site')
