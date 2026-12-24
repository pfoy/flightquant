import os
import tempfile
import unittest
from datetime import date, timedelta
from pathlib import Path
from unittest.mock import patch

from scripts import fetch_data as feed


def table(year, count=None):
    start = date(year, 1, 1)
    days = count or (date(year+1, 1, 1) - start).days
    return ''.join(f'<tr><td>{start+timedelta(days=i):%m/%d/%Y}</td><td>{i+1}</td></tr>'
                   for i in range(days))


class Refresh(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.root = Path(temp.name)
        self.pages = {'passenger-volumes':table(2025,2), '2024':table(2024), '2023':table(2023), '2019':table(2019)}
        for mock in [patch.object(feed,'DATA_DIR',temp.name),
                     patch.object(feed,'fetch_text',side_effect=lambda url,timeout:self.pages[url.split('/')[-1]])]:
            mock.start()
            self.addCleanup(mock.stop)

    def files(self):
        return {p.name:p.read_bytes() for p in self.root.iterdir()}

    def test_calendar_boundaries(self):
        result = feed.pull_tsa_volumes()
        self.assertEqual(result['avg7Day'],round((362+363+364+365+366+1+2)/7))
        self.assertEqual(result['ytdPriorYear'],3+4)
        self.pages['passenger-volumes'] = table(2025)
        year = feed.pull_tsa_volumes()
        self.assertEqual(year['latest']['priorYearDate'],'1/1/2025')
        self.assertEqual(year['ytdPriorYear'],sum(range(3,367))+1)

    def test_refuse_gaps_duplicate_and_revision(self):
        feed.pull_tsa_volumes()
        before = self.files()
        for key, data in [('2024',table(2024,365)), ('passenger-volumes',table(2025,1)),
                          ('passenger-volumes',table(2025,2)+table(2025,1)),
                          ('passenger-volumes',table(2025,2).replace('>2<','>9<'))]:
            with patch.dict(self.pages,{key:data}), self.assertRaises(ValueError):
                feed.pull_tsa_volumes()
            self.assertEqual(self.files(),before)

    def test_rollback(self):
        feed.pull_tsa_volumes()
        before = self.files()
        self.pages['passenger-volumes'] = table(2025,3)
        replace = os.replace
        def fail_second(source,target):
            if target.name == 'tsa_volumes.json':
                raise OSError('Simulated write failure')
            replace(source,target)
        with patch.object(feed.os,'replace',side_effect=fail_second), self.assertRaises(OSError):
            feed.pull_tsa_volumes()
        self.assertEqual(self.files(),before)
