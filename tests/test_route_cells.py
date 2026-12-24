import calendar
import csv
import io
import json
import tempfile
import unittest
import zipfile
from pathlib import Path

from scripts import stage_bts as stage
from scripts.partition_routes import partition
from scripts.route_cells import Cell, Partition, percentile, scheduled_hour


def fixture(cache, month, bad=None, extra=None):
    columns = sorted(stage.REQUIRED | Partition.required | {'FlightDate','ArrTime','CRSArrTime'})
    out = io.StringIO()
    writer = csv.DictWriter(out,columns)
    writer.writeheader()
    for day in range(1,calendar.monthrange(2024,month)[1]+1):
        delay = [-12, 14, 15, 59, 60, 120][(day-1)%6]
        row = dict(Year=2024,Month=month,DayofMonth=day,FlightDate=f'2024-{month:02d}-{day:02d}',
                   Origin='ORD',Dest='LGA',OriginAirportID='13930',DestAirportID='12953',
                   Flight_Number_Reporting_Airline=102,Reporting_Airline='YX',DOT_ID_Reporting_Airline='20452',OriginCityName='Chicago',
                   CRSDepTime='2120' if month==1 else '2205',CRSArrTime='0010',
                   Cancelled=0,Diverted=0,DepDelayMinutes=0,DepDel15=0,
                   ArrDelay=f'{delay}.00', ArrDelayMinutes=max(0,delay),ArrDel15=int(delay>=15))
        if day==1:
            row.update(ArrTime='2358')
        if day==7:
            row.update(Cancelled=1,CancellationCode='A',DepDel15='',ArrDel15='',ArrDelayMinutes='',ArrDelay='')
        if day==8:
            row.update(Diverted=1,ArrDel15='',ArrDelayMinutes='',ArrDelay='')
        if day==9:
            row.update(ArrDel15='',ArrDelayMinutes='',ArrDelay='')
        if day==10:
            row.update(CRSDepTime='2400')
        if day==11:
            row.update(CRSDepTime='')
        if day==12:
            row.update(Origin='LGA',Dest='ORD',OriginAirportID='12953',DestAirportID='13930',
                       OriginCityName='New York')
        if day==13:
            row.update(Reporting_Airline='AA',DOT_ID_Reporting_Airline='19805')
        if day==14 and bad:
            row.update(bad)
        writer.writerow(row)
        if day==14 and extra is not None:
            writer.writerow(row | extra)
    with zipfile.ZipFile(cache/f'2024_{month}.zip','w',zipfile.ZIP_DEFLATED) as z:
        z.writestr('records.csv',out.getvalue())


class Routes(unittest.TestCase):
    def test_clock(self):
        for v,h in [('2400',0),('0000',0),('1',0),('0559',5),('0600',6),('2359',23),('',None)]:
            self.assertEqual(scheduled_hour(v),h)
        for v in ('2401','2360','-1','24:00','34567'):
            with self.assertRaises(ValueError):
                scheduled_hour(v)

    def test_distribution(self):
        self.assertIsNone(percentile({},95))
        self.assertEqual(percentile({-10:9,60:1},90),-10)
        self.assertEqual(percentile({-10:9,60:1},95),60)
        c = Cell()
        for v in (-10,14,15,59,60):
            c.add(dict(Cancelled='0',Diverted='0',ArrDel15=str(int(v>=15)),
                       ArrDelay=str(v),ArrDelayMinutes=str(max(v,0))))
        c.add(dict(Cancelled='0',Diverted='0',ArrDel15='0',ArrDelay=''))
        self.assertEqual(c.summary(),dict(sched=6,canc=0,div=0,done=6,ontime=3,late=3,unknown=0,
                                         timed=5,missingMinutes=1,late60=1,p50=15,p90=60,p95=60))

    def test_replay(self):
        with tempfile.TemporaryDirectory() as d:
            cache = Path(d)
            for m in [1,2]:
                fixture(cache,m)
            run = cache/'run'
            manifest = partition(cache,run,'2024-02',2)
            for label,info in manifest['months'].items():
                path = run/(label+'.jsonl')
                self.assertEqual(stage.digest(path),info['outputSHA256'])
                rows = [json.loads(line) for line in path.read_text().splitlines()]
                self.assertEqual(info['uniqueOperations'],info['rows'])
                self.assertEqual(len(rows),5)
                self.assertEqual(info['clock'],dict(midnight2400=1,missing=1))
                self.assertEqual(sum(r['sched'] for r in rows),info['rows'])
                main = max(rows,key=lambda x:x['sched'])
                self.assertEqual(main['hour'],21 if label=='2024-01' else 22)
                self.assertEqual([main[k] for k in ('canc','div','unknown','missingMinutes')],[1,1,1,1])
                self.assertEqual(main['delayCounts'][0][0],-12)
                self.assertEqual(sum(r['sched'] for r in rows if r['origin']=='LGA'),1)
                self.assertEqual(sum(r['sched'] for r in rows if r['reporting']=='AA'),1)
                self.assertEqual({r['hour'] for r in rows},{None,0,main['hour']})
            with self.assertRaises(ValueError):
                partition(cache,run,'2024-02',2)

    def test_operation_identity(self):
        with tempfile.TemporaryDirectory() as d:
            cache = Path(d)
            for extra in [{}, dict(CRSDepTime='0310', Flight_Number_Reporting_Airline='0102'),
                          dict(Cancelled=1,CancellationCode='B')]:
                fixture(cache,1,extra=extra)
                with self.assertRaisesRegex(ValueError,'repeated operation'):
                    partition(cache,cache/'run','2024-01',1)
                self.assertFalse((cache/'run').exists())
            fixture(cache,1,extra=dict(Flight_Number_Reporting_Airline=103))
            for bad in [dict(Reporting_Airline='ZZ'),dict(Origin='ABC'),dict(DestAirportID='99999')]:
                fixture(cache,2,bad)
                with self.assertRaisesRegex(ValueError,'changed DOT identity'):
                    partition(cache,cache/'run','2024-02',2)
            result = partition(cache,cache/'run','2024-01',1)
            self.assertEqual(result['months']['2024-01']['uniqueOperations'],32)

    def test_failed_second_month(self):
        with tempfile.TemporaryDirectory() as d:
            cache = Path(d)
            fixture(cache,1)
            for bad in [dict(ArrDelay=61),dict(ArrDelay=-1),dict(Dest='ORD'),dict(CRSDepTime='2460'),
                        dict(Flight_Number_Reporting_Airline=''),dict(Flight_Number_Reporting_Airline='12X'),
                        dict(DOT_ID_Reporting_Airline='')]:
                fixture(cache,2,bad)
                with self.assertRaises(ValueError):
                    partition(cache,cache/'run','2024-02',2)
                self.assertFalse((cache/'run').exists())
            (cache/'2024_2.receipt.json').write_text('{}')
            with self.assertRaisesRegex(ValueError,'receipt'):
                partition(cache,cache/'run','2024-02',2)
