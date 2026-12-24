import csv
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from scripts import stage_bts
from scripts.partition_routes import partition
from scripts.review_markets import review, ROUTES


class Markets(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        cache = Path(temp.name)
        self.run = cache/'run'
        ids = dict(ORD=13930,LGA=12953,SFO=14771,LAX=12892,JFK=12478)
        for month,days in [(1,31),(2,29)]:
            out = io.StringIO()
            columns = sorted(stage_bts.REQUIRED | {'Dest','OriginAirportID','DestAirportID',
                             'DOT_ID_Reporting_Airline','Flight_Number_Reporting_Airline','CRSDepTime','ArrDelay'})
            writer = csv.DictWriter(out,columns)
            writer.writeheader()
            for day in range(1,days+1):
                for i,(o,d) in enumerate(ROUTES):
                    if i==5 and month==1:
                        continue
                    cancelled = i==2 and day<=2
                    late = i==1 or (i==0 and month==2 and day<=4)
                    delay = 60 if late else -3
                    writer.writerow(dict(Year=2024,Month=month,DayofMonth=day,Reporting_Airline='AA',
                        Flight_Number_Reporting_Airline=102,DOT_ID_Reporting_Airline=19805,Origin=o,Dest=d,OriginCityName=o,
                        OriginAirportID=ids[o],DestAirportID=ids[d],CRSDepTime='' if day==1 else '0630',
                        DepDel15='' if cancelled else 0,DepDelayMinutes='' if cancelled else 0,
                        Cancelled=int(cancelled),CancellationCode='A' if cancelled else '',Diverted=0,
                        ArrDelay='' if cancelled else delay,ArrDelayMinutes='' if cancelled else max(delay,0),
                        ArrDel15='' if cancelled else int(late)))
            with zipfile.ZipFile(cache/f'2024_{month}.zip','w') as archive:
                archive.writestr('records.csv',out.getvalue())
        partition(cache,self.run,'2024-02',2)

    def test_six_directions(self):
        report = review(self.run)
        self.assertEqual(report['missingReceipts'],['2024-01','2024-02'])
        self.assertEqual(report['uniqueOperations'],{'2024-01':155,'2024-02':174})
        markets = report['markets']
        self.assertEqual(len(markets),6)
        ord_lga = markets['ORD-LGA']
        self.assertEqual(ord_lga['aggregate']['sched'],60)
        self.assertEqual(ord_lga['aggregate']['late60'],4)
        self.assertEqual(ord_lga['aggregate']['p90'],-3)
        self.assertEqual(ord_lga['aggregate']['p95'],60)
        self.assertEqual(ord_lga['localHours']['unknown']['sched'],2)
        self.assertEqual(markets['LGA-ORD']['aggregate']['late60Pct'],100)
        self.assertAlmostEqual(markets['SFO-LAX']['aggregate']['cancelPct'],100*4/60)
        self.assertEqual(markets['LAX-SFO']['aggregate']['canc'],0)
        self.assertIsNone(markets['LAX-JFK']['months']['2024-01'])
        self.assertEqual(markets['JFK-LAX']['monthsWithRecords'],2)
        pair = ord_lga['reportingCarriers']['AA']
        self.assertNotEqual(pair['market']['onTimePct'],pair['network']['onTimePct'])

    def test_operation_proof(self):
        manifest = self.run/'manifest.json'
        data = json.loads(manifest.read_text())
        manifest.write_text(json.dumps(data | {'schema':1}))
        with self.assertRaisesRegex(ValueError,'schema'):
            review(self.run)
        month = data['months']['2024-02']
        month['uniqueOperations'] -= 1
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError,'operation evidence'):
            review(self.run)
        month['uniqueOperations'] += 1
        month['columns'].remove('Flight_Number_Reporting_Airline')
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError,'operation evidence'):
            review(self.run)

    def test_alias_across_months(self):
        path = self.run/'2024-02.jsonl'
        path.write_text(path.read_text().replace('"AA"', '"ZZ"'))
        manifest = self.run/'manifest.json'
        data = json.loads(manifest.read_text())
        data['months']['2024-02']['outputSHA256'] = stage_bts.digest(path)
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError,'changed DOT identity'):
            review(self.run)

    def test_untrusted_partitions(self):
        p = self.run/'2024-01.jsonl'
        original = p.read_text()
        p.write_text(original.replace('{', '{ ', 1))
        with self.assertRaisesRegex(ValueError,'hash'):
            review(self.run)
        p.write_text(original+original)
        with self.assertRaisesRegex(ValueError,'Duplicate'):
            review(self.run)
        p.write_text(original)
        manifest = self.run/'manifest.json'
        data = json.loads(manifest.read_text())
        data['months']['2024-01']['national']['late']+=1
        manifest.write_text(json.dumps(data))
        with self.assertRaisesRegex(ValueError,'National'):
            review(self.run)
