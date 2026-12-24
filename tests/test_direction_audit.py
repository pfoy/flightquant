"""Synthetic reporting entities. No observations of real services or carriers."""
import calendar
import csv
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path
from unittest.mock import patch

from scripts import stage_bts as stage
from scripts.partition_routes import partition
from scripts.review_markets import review
from scripts.route_pilot import build
from scripts.route_cells import Cell, Partition
from scripts.review_directions import mix_comparisons, validate_cell


def make_archive(cache, month):
    stream = io.StringIO()
    writer = csv.DictWriter(stream, sorted(stage.REQUIRED | Partition.required))
    writer.writeheader()
    days = calendar.monthrange(2024, month)[1]
    # The second entity is more punctual in both directions. Its schedules
    # concentrate on the direction where both have lower on-time shares.
    for carrier, outbound, n, ontime in [('X1', True, 90, 72), ('X1', False, 10, 3),
                                         ('X2', True, 10, 9), ('X2', False, 90, 36)]:
        o, d = ('ORD', 'LGA') if outbound else ('LGA', 'ORD')
        for i in range(n):
            minutes = -5 if i < ontime else (59 if i == ontime else 60)
            writer.writerow(dict(Year=2024, Month=month, DayofMonth=i % days + 1,
                                 Origin=o, Dest=d, OriginCityName=o, OriginAirportID=1 if outbound else 2,
                                 DestAirportID=2 if outbound else 1, Reporting_Airline=carrier,
                                 Flight_Number_Reporting_Airline=1+i//days,
                                 DOT_ID_Reporting_Airline=carrier[1], Cancelled=0, Diverted=0,
                                 CRSDepTime='2400' if i == 0 else '1015', DepDel15=0, DepDelayMinutes=0,
                                 ArrDel15=int(minutes >= 15), ArrDelay=minutes,
                                 ArrDelayMinutes=max(0,minutes), CarrierDelay=max(0,minutes)))
    path = cache/f'2024_{month}.zip'
    with zipfile.ZipFile(path, 'w', compression=zipfile.ZIP_DEFLATED) as z:
        z.writestr('fixture.csv', stream.getvalue())
    path.with_suffix('.receipt.json').write_text(json.dumps({
        'sha256': stage.digest(path), 'url': stage.bts.URL.format(y=2024, m=month),
        'retrievedUTC': '2025-03-01T12:00:00+00:00'}))
    return stage.read_month(path, f'2024-{month:02}', {})[0]


class DirectionAudit(unittest.TestCase):
    def test_impossible_receipt(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            make_archive(root, 1)
            path = root/'2024_1.receipt.json'
            meta = json.loads(path.read_text())
            path.write_text(json.dumps(dict(meta, retrievedUTC='2024-01-11T00:00:00Z')))
            with self.assertRaisesRegex(ValueError,'receipt retrieval'):
                partition(root,root/'out','2024-01',1)
            self.assertFalse((root/'out').exists())

    def test_synthetic_annual_replay(self):
        with tempfile.TemporaryDirectory() as tmp:
            root = Path(tmp)
            cache = root/'cache'
            cache.mkdir()
            rows = [make_archive(cache,m) for m in range(1,13)]
            base = root/'test-site/src/data/ontime.json'
            base.parent.mkdir(parents=True)
            base.write_text(json.dumps({'months':rows, 'airportCities':{'ORD':'ORD','LGA':'LGA'}}))
            with patch.object(stage, 'BASE', base), patch.object(stage.bts, 'TOP_AIRPORTS', 2):
                self.assertTrue(stage.stage(cache,None,False))
            audit, = cache.glob('audit-*')
            run = root/'partitions'
            partition(cache,run,'2024-12',12)
            result = review(run,audit=audit)
            self.assertFalse(result['publishable'])
            html = build(run, audit)
            self.assertIn(result['manifestSHA256'], html)
            self.assertIn('Source approval required', html)
            self.assertEqual(len(result['departureEvidence']),12)
            self.assertEqual(html.count('No Table 4 reference'),12)
            with patch('scripts.route_hours.load_reference',return_value={
                    '2024-01':{'ORD':('https://www.transportation.gov/x.pdf#page=19',{'10':0})}}):
                with self.assertRaisesRegex(ValueError,'ORD Table 4 10'):
                    review(run,audit=audit)
            self.assertNotIn('Fictional schedules', html)
            with self.assertRaises(ValueError):
                build(run)
            paired = result['pairedReview']
            self.assertEqual(len(paired['sensitivity']),9)
            groups = {r['group']:r for r in paired['pairs']}
            self.assertEqual(groups['ORD-LGA/carriers']['fullSchedules'], [1080,120])
            self.assertEqual(groups['LGA-ORD/carriers']['fullSchedules'], [120,1080])
            self.assertEqual(groups['ORD-LGA/carriers']['metrics']['onTimeArrival']['ratesPct'],[80,90])
            self.assertEqual(groups['ORD-LGA/windows/X1']['fullSchedules'], [12,1068])
            self.assertIsNone(groups['ORD-LGA/windows/X1']['metrics']['onTimeArrival']['ratesPct'])
            self.assertEqual(result['scope'],'archive totals reconciled')
            self.assertEqual(review(run,fixture=True)['scope'],'synthetic fixture')
            self.assertEqual(review(run)['scope'],'unverified input')
            self.assertEqual(result['reportingIds'],{'X1':'1','X2':'2'})
            self.assertIsNone(result['markets']['SFO-LAX']['aggregate'])
            out = result['markets']['ORD-LGA']
            self.assertEqual(out['aggregate']['sched'],1200)
            self.assertEqual(out['aggregate']['late60'],17*12)
            self.assertEqual(out['localHours']['00']['sched'],24)
            self.assertEqual(out['reportingCarriers']['X1']['months']['2024-02']['done'],90)
            mix, = result['mixChecks']
            self.assertEqual(len(mix['sharedMonths']['ORD-LGA']),12)
            for code, pooled, equal in [('X1',75,55),('X2',45,65)]:
                carrier = mix['reportingCarriers'][code]
                self.assertEqual(carrier['pooledPct'], pooled)
                self.assertEqual(carrier['equalDirectionPct'], equal)
            # Matching forged dates in two old files must still fail review.
            paths = [run/'manifest.json',audit/'report.json']
            originals = [p.read_bytes() for p in paths]
            for p,original in zip(paths,originals):
                p.write_bytes(original.replace(b'2025-03-01T12:00:00+00:00',b'9999-01-01T00:00:00Z'))
            with self.assertRaisesRegex(ValueError,'receipt retrieval'):
                review(run,audit=audit)
            for p,original in zip(paths,originals):
                p.write_bytes(original)
            # Even a new, internally consistent candidate hash is insufficient
            # when the actual carrier or origin count disagrees.
            candidate = audit/'candidate.json'
            raw = candidate.read_bytes()
            candidate.write_bytes(raw+b' ')
            with self.assertRaisesRegex(ValueError,'Candidate changed'):
                review(run,audit=audit)
            for group, key in [('airlines','X1'), ('airports','ORD')]:
                data = json.loads(raw)
                data['months'][0][group][key]['sched'] += 1
                candidate.write_text(json.dumps(data))
                report = json.loads((audit/'report.json').read_text())
                report['candidateSHA256'] = stage.digest(candidate)
                (audit/'report.json').write_text(json.dumps(report))
                with self.assertRaisesRegex(ValueError, key+' reconciliation'):
                    review(run,audit=audit)
            manifest = json.loads((run/'manifest.json').read_text())
            manifest['months']['2024-01']['sha256'] = '0'*64
            (run/'manifest.json').write_text(json.dumps(manifest))
            with self.assertRaisesRegex(ValueError,'receipt mismatch'):
                review(run,audit=audit)

    def test_partial_overlap(self):
        a,b = ('ORD','LGA'), ('LGA','ORD')
        good = Cell(sched=1,ontime=1)
        rows = {(a,'01','X1'):good, (a,'01','X2'):good,
                (b,'01','X1'):good, (b,'02','X2'):good}
        self.assertEqual(list(mix_comparisons(rows)),[])
        for unusable in [Cell(sched=1,canc=1), Cell(sched=2,unknown=1,ontime=1)]:
            rows[b,'01','X2'] = unusable
            self.assertEqual(list(mix_comparisons(rows)),[])
        rows[b,'01','X2'] = good
        result, = mix_comparisons(rows)
        self.assertEqual(result['sharedMonths']['LGA-ORD'],['01'])
        self.assertEqual(result['reportingCarriers']['X2']['done'],2)

    def test_impossible_classification(self):
        row = dict(Cell(sched=1,ontime=1).summary(),hour=2,delayCounts=[[60,1]],
                   timed=1,missingMinutes=0,p50=60,p90=60,p95=60,late60=1)
        with self.assertRaisesRegex(ValueError, 'conflict'):
            validate_cell(row)
