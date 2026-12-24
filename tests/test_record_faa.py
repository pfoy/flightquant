from datetime import datetime, timezone
from unittest import TestCase
from scripts.record_faa import append


class History(TestCase):
    def test_append(self):
        raw = b"""<AIRPORT_STATUS_INFORMATION><Update_Time>Mon Dec 14 14:32:11 2026 GMT</Update_Time>
        <Delay_type><Ground_Stop_List/></Delay_type></AIRPORT_STATUS_INFORMATION>"""
        now = datetime(2026, 12, 14, 15, tzinfo=timezone.utc)
        first = append({}, raw, now)
        self.assertEqual(append(first, raw, now), first)
        later = append(first, raw.replace(b'14:32', b'14:33'), now)
        self.assertEqual(len(later['samples']), 2)
        conflict = raw.replace(b'<Ground_Stop_List/>', b'<Ground_Stop_List><Program><ARPT>MCO</ARPT></Program></Ground_Stop_List>')
        for history, data in [(first, conflict), (later, raw), (first, b'<bad/>')]:
            with self.assertRaises(ValueError):
                append(history, data, now)
        self.assertEqual(len(first['samples']), 1)

    def test_archived_observations(self):
        import json
        from pathlib import Path
        root = Path(__file__).resolve().parents[1]
        rows = json.loads((root / 'src/data/faa_history.json').read_text())['samples']
        history = {}
        for row in rows[:7]:
            filename = row['observedAt'].replace(':', '') + '.xml'
            raw = (root / 'docs/flagships/faa-samples' / filename).read_bytes()
            history = append(history, raw, datetime.fromisoformat(row['fetchedAt'].replace('Z','+00:00')))
        self.assertEqual(len(history['samples']), 7)
        self.assertEqual(history['samples'], rows[:7])

    def test_failed_poll_followed_by_duplicate(self):
        raw = b"""<AIRPORT_STATUS_INFORMATION><Update_Time>Mon Dec 14 14:32:11 2026 GMT</Update_Time>
        <Delay_type><Ground_Stop_List/></Delay_type></AIRPORT_STATUS_INFORMATION>"""
        now = datetime(2026, 12, 14, 14, 33, tzinfo=timezone.utc)
        first = append({}, raw, now)
        with self.assertRaises(ValueError):
            append(first, raw, now.replace(minute=32, second=59))
        failed = '2026-12-14T14:33:10Z'
        retry = append(dict(first, failedAt=failed), raw, now.replace(second=15))
        self.assertEqual(retry['gapSince'], failed)
        self.assertEqual(retry['samples'], first['samples'])
        recovered = append(retry, raw.replace(b'14:32', b'14:33'), now.replace(second=25))
        self.assertEqual(recovered['samples'][-1]['gapBefore'], failed)
        self.assertNotIn('gapSince', recovered)

    def test_retained_sources(self):
        import json
        from pathlib import Path
        from tempfile import TemporaryDirectory
        from scripts.record_faa import SAMPLES, retain
        rows = json.loads((SAMPLES.parents[2] / 'src/data/faa_history.json').read_text())['samples']
        replay = {}
        for row in rows:
            raw = (SAMPLES / (row['observedAt'].replace(':', '') + '.xml')).read_bytes()
            if 'gapBefore' in row:
                replay['gapSince'] = row['gapBefore']
            replay = append(replay, raw, datetime.fromisoformat(row['fetchedAt'].replace('Z','+00:00')))
            self.assertEqual(replay['samples'][-1], row)
        self.assertEqual(replay['samples'], rows)
        with TemporaryDirectory() as tmp:
            directory = Path(tmp)
            retain(directory, row, raw)
            retain(directory, row, raw)
            with self.assertRaises(ValueError):
                retain(directory, row, raw+b' ')
            with self.assertRaises(ValueError):
                retain(directory, dict(row, sha256=rows[0]['sha256']),
                       (SAMPLES / (rows[0]['observedAt'].replace(':','')+'.xml')).read_bytes())
            self.assertEqual(next(directory.iterdir()).read_bytes(), raw)
