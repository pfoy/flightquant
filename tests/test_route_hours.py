import hashlib
import json
import unittest

from scripts.route_hours import BANDS, REFERENCE, ROOT, DepartureReview, band, load_reference
from scripts.route_pilot import departure_notes


def row(hour, n=100, ontime=81, cancelled=0):
    return dict(origin='ORD',hour=hour,sched=n,onTimeDepartures=ontime,canc=cancelled)


def reference(**rates):
    return {'month':{'ORD':('https://www.transportation.gov/example.pdf#page=20',rates)}}


class DepartureHours(unittest.TestCase):
    def test_published_totals(self):
        self.assertEqual(hashlib.sha256(REFERENCE.read_bytes()).hexdigest(),
                         'aef275628c6a175911a5fc4138797ff510a387d927cc738b49347815b7407b57')
        tables = load_reference()
        self.assertEqual(len(tables),13)
        self.assertEqual(sum(len(rows) for rows in tables.values()),390)
        self.assertEqual(tables['2026-08']['MDW'][1]['22'],222)
        self.assertEqual(tables['2026-08']['LGA'][1]['23-05'],0)
        self.assertTrue(tables['2026-08']['ATL'][0].endswith('#page=19'))
        self.assertTrue(tables['2026-08']['ORD'][0].endswith('#page=20'))
        def months(name):
            return json.loads((ROOT/'src/data'/(name+'.json')).read_text())['months']
        checks = {r['month']:r['airports'] for r in months('departureChecks')}
        matches = 0
        for issue in months('ontime'):
            month = issue['month']
            for code,counts in issue['airports'].items():
                if code not in tables[month]:
                    continue
                total = tables[month][code][1]['total']
                self.assertEqual(total/10,checks[month][code][2])
                self.assertLessEqual(2*abs(1000*counts['ontime']-total*counts['sched']),counts['sched'])
                matches += 1
        self.assertEqual(matches,336)

    def test_overnight_and_all_day(self):
        self.assertEqual([band(h) for h in (None,0,5,6,22,23)],[None,'23-05','23-05','06','22','23-05'])
        for bad in (True, -1, 24, 6.5):
            with self.assertRaises(ValueError):
                band(bad)
        audit = DepartureReview()
        for hour in range(24):
            audit.add(row(hour,cancelled=19))
        audit.add(row(23,300,43))
        rates = dict.fromkeys(BANDS,810)
        rates.update({'23-05':610,'total':736})
        result = audit.compare('month',reference(**rates))
        self.assertEqual(result['matchedBands'],18)
        self.assertEqual(result['status'],'matched')
        self.assertIn('PDF page 20',departure_notes({'month':result}))
        rates['06']=809
        with self.assertRaisesRegex(ValueError,'Table 4 06'):
            audit.compare('month',reference(**rates))

    def test_unknown_and_empty(self):
        audit = DepartureReview()
        audit.add(row(6,2000,1))
        self.assertEqual(audit.compare('other',{})['status'],'uncovered')
        for tie in (0,1):
            result = audit.compare('month',reference(**{'06':tie,'07':0,'total':tie}))
            self.assertEqual(result['emptyBands'],[['ORD','07']])
            self.assertEqual(result['status'],'incomplete')
            self.assertEqual(result['matchedBands'],1)
        with self.assertRaisesRegex(ValueError,'Table 4 07'):
            audit.compare('month',reference(**{'07':50}))
        audit.add(row(None,1,1))
        result = audit.compare('month',reference(**{'06':960,'total':1}))
        self.assertEqual(result['missingHours'],{'ORD':1})
        self.assertEqual(result['matchedBands'],0)
        with self.assertRaisesRegex(ValueError,'Table 4 total'):
            audit.compare('month',reference(total=2))

    def test_invalid_departures(self):
        for count in (True,None,-1,1.5,91):
            with self.assertRaisesRegex(ValueError,'departure count'):
                DepartureReview().add(row(9,100,count,10))
