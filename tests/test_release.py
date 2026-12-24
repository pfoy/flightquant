"""Rehearse release validation with disposable files only."""
from pathlib import Path
import tempfile
import unittest
from scripts.check_release import audit


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.live = Path(folder.name) / 'live.json'
        self.root = Path(folder.name) / 'dist'
        self.article = self.root / 'news/story/index.html'
        self.article.parent.mkdir(parents=True)
        record = '[{"url":"/news/story/","title":"Story","excerpt":"Verified"}]'
        self.live.write_text(record)
        (self.root / 'search-index.json').write_text(record)
        (self.root / 'sitemap-index.xml').write_text('<urlset/>')
        self.original = '<meta name="viewport" content="width=device-width"><meta name="robots" content="index, follow, max-image-preview:large"><link rel="canonical" href="https://flightquant.com/"><h1>Home</h1>'
        self.home = self.root / 'index.html'
        self.home.write_text(self.original)
        self.article.write_text(self.original.replace('.com/', '.com/news/story/'))

    def test_candidate_correction_and_rollback(self):
        saved = audit(self.root, self.live)
        for addition in ('<a href="#missing">Link</a>', '<script src="/absent.js"></script>',
                         '<meta name="robots" content="noindex">', 'Some feeds did not refresh',
                         '<meta property="og:image" content="/missing.jpg">', '<h1>Duplicate</h1>', '<img src="/missing.jpg">'):
            self.home.write_text(self.original + addition)
            with self.assertRaises(ValueError):
                audit(self.root, self.live)
        self.home.write_text(self.original + '<p>Correction</p>')
        self.assertNotEqual(saved, audit(self.root, self.live))
        self.home.write_text(self.original)
        self.assertEqual(saved, audit(self.root, self.live))

    def test_newsroom_change(self):
        self.live.write_text(self.live.read_text().replace('Story', 'New title'))
        with self.assertRaisesRegex(ValueError, 'Newsroom changed'):
            audit(self.root, self.live)

    def test_private_asset(self):
        (self.root / '.env').write_text('fixture')
        with self.assertRaisesRegex(ValueError, 'Unexpected asset'):
            audit(self.root, self.live)
