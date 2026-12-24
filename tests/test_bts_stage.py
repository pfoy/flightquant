import calendar
import csv
import io
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch
import zipfile

from scripts import stage_bts as stage


def fixture(path, key, *, header=None, omit=0, override=None):
    year, month = map(int, key.split('-'))
    data = io.StringIO()
    columns = header or sorted(stage.REQUIRED)
    writer = csv.DictWriter(data, columns, extrasaction='ignore')
    writer.writeheader()
    for day in range(1, calendar.monthrange(year, month)[1] + 1):
        if day == omit:
            continue
        r = dict(Year=year, Month=month, DayofMonth=day, Reporting_Airline='YX',
                 Origin='ORD' if day % 2 else 'MDW', OriginCityName='Chicago, IL',
                 Cancelled='0.00', Diverted='0.00', DepDel15=0, ArrDel15=0,
                 DepDelayMinutes=14, ArrDelayMinutes=0)
        if day == 1:
            r.update(DepDel15=1, DepDelayMinutes=15, ArrDel15=1, ArrDelayMinutes=22, CarrierDelay=22)
        elif day == 2:
            r.update(Cancelled=1, CancellationCode='A', DepDel15='', ArrDel15='')
        elif day == 3:
            r.update(Diverted=1, ArrDel15='')
        elif day == 4:
            r.update(ArrDel15='', ArrDelayMinutes='')
        if override and day == 5:
            r.update(override)
        writer.writerow(r)
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('bts.csv', data.getvalue())


class ArchiveTests(unittest.TestCase):
    def test_local_extract(self):
        data = json.loads(stage.BASE.read_text())
        result = stage.audit(data['months'])
        if result['months'] == stage.window('2026-08', 12):
            self.assertEqual(result['national']['sched'], 7049869)
            self.assertEqual(result['Chicago']['ORD']['sched'], 363008)
            self.assertEqual(result['Chicago']['MDW']['sched'], 73750)
            self.assertEqual(result['unclassified'], {'2025-09/airlines/YX': 1})
            self.assertEqual(result['lateMinutesLessReportedCauses'], 31630)
        with self.assertRaisesRegex(ValueError, 'duplicate'):
            stage.audit(data['months'] * 2)
        data['months'][0]['airlines']['YX']['lateMin'] += 1
        with self.assertRaisesRegex(ValueError, 'carrier mismatch'):
            stage.audit(data['months'])

    def test_receipt_and_changed_archive(self):
        with tempfile.TemporaryDirectory() as tmp:
            cache = Path(tmp)
            path = cache/'2024_2.zip'
            fixture(path, '2024-02')
            receipt = path.with_suffix('.receipt.json')
            meta = dict(url=stage.bts.URL.format(y=2024, m=2), sha256=stage.digest(path))
            for stamp in [None, 42, 'not a time', '2024-03-01T00:00:00',
                          '2024-02-29T23:59:59Z', '2024-03-01T00:00:00+02:00',
                          '2024-04-31T12:00:00Z', '9999-12-31T23:59:59Z']:
                receipt.write_text(json.dumps(dict(meta, retrievedUTC=stamp)))
                with self.assertRaisesRegex(ValueError, 'receipt retrieval'):
                    stage.acquire(cache,'2024-02',False,{})
            for stamp in ['2024-03-01T00:00:00Z', '2024-03-01T12:00:00.123456+00:00']:
                receipt.write_text(json.dumps(dict(meta, retrievedUTC=stamp)))
                stats = {}
                stage.acquire(cache,'2024-02',False,stats)
                self.assertEqual(stats['retrievedUTC'],stamp)
            with patch.object(stage,'digest',side_effect=[meta['sha256'],'0'*64]):
                with self.assertRaisesRegex(ValueError,'changed during aggregation'):
                    stage.acquire(cache,'2024-02',False,{})

    def test_calendar_and_schema(self):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / 'month.zip'
            key = '2024-02'
            fixture(path, key)
            stats = {}
            row, _ = stage.read_month(path, key, stats)
            self.assertEqual(stats['rows'], 29)
            self.assertEqual(len(stats['unknownRows']), 1)
            self.assertEqual(row['total']['done'], 27)
            self.assertEqual(row['airports']['ORD']['lateMin'], 15)
            self.assertEqual(row['airports']['ORD']['done'], 15)
            self.assertEqual(row['airports']['MDW']['canc'], 1)
            self.assertEqual(stage.bts.agg_month(path)[3]['sched'], 29)
            for args in [dict(omit=29), dict(header=['Origin']), dict(override={'Month': 3}),
                         dict(override={'Cancelled': '10'}), dict(override={'ArrDelayMinutes':15})]:
                fixture(path, key, **args)
                with self.assertRaises(ValueError):
                    stage.read_month(path, key, {})
            path.write_bytes(b'broken')
            with self.assertRaises(zipfile.BadZipFile):
                stage.read_month(path, key, {})

    def test_replay_and_revision(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cache = root/'external'
            cache.mkdir()
            base = root/'repo/src/data/ontime.json'
            base.parent.mkdir(parents=True)
            months = []
            for label in stage.window('2026-09', 13):
                year, month = map(int, label.split('-'))
                path = cache/f'{year}_{month}.zip'
                fixture(path, label)
                months.append(stage.read_month(path, label, {})[0])
            base.write_text(json.dumps({'months':months[:-1], 'airportCities':{'ORD':'Chicago','MDW':'Chicago'}}))
            original = base.read_bytes()
            with patch.object(stage, 'BASE', base), patch.object(stage.bts, 'TOP_AIRPORTS', 2):
                self.assertTrue(stage.stage(cache,'2026-09',False))
                run, = cache.glob('audit-*')
                report = json.loads((run/'report.json').read_text())
                self.assertEqual(report['revisions'], [])
                self.assertEqual(report['missingReceipts'],stage.window('2026-09',13))
                self.assertEqual(report['added'], ['2026-09'])
                self.assertEqual(original, (run/'previous.json').read_bytes())
                fixture(cache/'2026_1.zip','2026-01',override={'DepDel15':1,'DepDelayMinutes':40})
                self.assertTrue(stage.stage(cache,'2026-09',False))
                revised, = set(cache.glob('audit-*')) - {run}
                report = json.loads((revised/'report.json').read_text())
                self.assertIn('2026-01/airports/ORD/lateMin',[d['field'] for d in report['revisions']])
                (cache/'2026_2.zip').write_bytes(b'truncated')
                self.assertFalse(stage.stage(cache,'2026-09',False))
                failed, = set(cache.glob('audit-*')) - {run,revised}
                self.assertFalse((failed/'candidate.json').exists())
                report = json.loads((failed/'report.json').read_text())
                self.assertEqual(len(report['verifiedMonths']), 12)
                self.assertIn('2026-02', report['errors'])
                self.assertTrue(report['archives']['2026-01']['revisions'])
                self.assertEqual(original, base.read_bytes())
