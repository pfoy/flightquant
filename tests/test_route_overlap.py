"""B2 sensitivity exercises with invented schedules only."""
import unittest
from collections import Counter

from scripts import route_overlap as rule
from scripts.route_cells import Cell

YEAR = rule.window('2026-09', 12)


def record(n, *, cancel=0, diverted=0, late=0, unknown=0, missing=0):
    done = n - cancel - diverted
    return dict(sched=n, canc=cancel, div=diverted, done=done,
                ontime=done-late-unknown, late=late, unknown=unknown,
                timed=done-missing, missingMinutes=missing, late60=late)


def season(*volumes, offset=0):
    return {YEAR[offset+i]:record(n) for i,n in enumerate(volumes)}


def sensitivity_example():
    cases = [(25,25), (20,20,20), (33,33,33), (34,33,33),
             (50,50), (25,25,25,25,25,25), (40,40,40,40,40,40)]
    groups = {str(i):{'A':season(*v), 'B':season(*v)} for i,v in enumerate(cases)}
    return rule.review_groups(YEAR, groups)['sensitivity']


class RouteOverlap(unittest.TestCase):
    def test_schedule_and_month_boundaries(self):
        benchmark = season(50,50,50)
        for series, passes in [(season(33,33,33),False), (season(50,50),False),
                               (season(98,1,1),True), (season(34,33,33),True)]:
            pair = rule.compare(benchmark,series,YEAR)
            for metric in pair['metrics'].values():
                self.assertEqual(metric['eligible'],passes)
                if not passes:
                    self.assertIsNone(metric['ratesPct'])
                    self.assertIsNone(metric['possiblePct'])
                    self.assertIsNone(metric['differencePoints'])
            self.assertNotIn('winner',pair)

    def test_overlap_before_pooling(self):
        a,b = season(90,5,5),season(5,5,90,offset=1)
        pair = rule.compare(a,b,YEAR)
        self.assertEqual(pair['fullSchedules'],[100,100])
        self.assertEqual(pair['sharedMonths'],YEAR[1:3])
        self.assertEqual([r['sched'] for r in pair['matchedCounts']],[10,10])
        self.assertFalse(pair['metrics']['cancellation']['eligible'])
        none = rule.compare(a,season(40,40,40,offset=3),YEAR)
        self.assertIsNone(none['matchedCounts'])
        self.assertEqual(none['sharedMonths'],[])
        self.assertFalse(none['metrics']['onTimeArrival']['eligible'])

    def test_denominators_and_missing_information(self):
        a,b = season(50,50,50),season(50,50,50)
        a[YEAR[0]]=record(50,cancel=45,diverted=5)
        metrics = rule.compare(a,b,YEAR)['metrics']
        self.assertEqual(metrics['cancellation']['ratesPct'],[30,0])
        self.assertIn('too few shared outcome months',metrics['onTimeArrival']['reasons'])
        a[YEAR[0]]=record(50,cancel=10,diverted=5,late=5,unknown=2)
        metrics = rule.compare(a,b,YEAR)['metrics']
        self.assertIsNone(metrics['onTimeArrival']['ratesPct'])
        self.assertEqual(metrics['onTimeArrival']['possiblePct'][0],[12800/135,13000/135])
        self.assertEqual(metrics['arrival60Plus']['ratesPct'],[500/135,0])
        a[YEAR[0]]=record(50,late=5,missing=2)
        metrics = rule.compare(a,b,YEAR)['metrics']
        self.assertEqual(metrics['onTimeArrival']['ratesPct'],[14500/150,100])
        self.assertEqual(metrics['arrival60Plus']['denominators'],[148,150])
        self.assertEqual(metrics['arrival60Plus']['possiblePct'][0],[500/150,500/150])
        a[YEAR[0]].update(late60=3)
        bounds = rule.compare(a,b,YEAR)['metrics']['arrival60Plus']['possiblePct'][0]
        self.assertEqual(bounds,[300/150,500/150])
        self.assertIsNone(metrics['arrival60Plus']['ratesPct'])
        a={m:record(50,cancel=50) for m in YEAR[:3]}
        metrics = rule.compare(a,b,YEAR)['metrics']
        self.assertEqual(metrics['cancellation']['ratesPct'],[100,0])
        self.assertIsNone(metrics['arrival60Plus']['ratesPct'])

    def test_concentrated_sample_reverses(self):
        a,b = season(98,1,1), season(98,1,1)
        a[YEAR[1]]=a[YEAR[2]]=record(1,late=1)
        b[YEAR[0]]=record(98,late=10)
        m = rule.compare(a,b,YEAR)['metrics']['onTimeArrival']
        self.assertEqual(m['sensitiveMonths'],YEAR[:1])
        self.assertEqual(m['ratesPct'],[98,90])
        self.assertEqual(m['differencePoints'],8)
        self.assertEqual(m['omitOneMonthRange'][0],-100)
        self.assertGreater(m['omitOneMonthRange'][1],0)

    def test_sensitivity(self):
        self.assertEqual([r['passingSchedulePairs'] for r in sensitivity_example()],
                         [7,5,2,4,3,2,1,1,1])
        self.assertTrue(all(r['totalPairs']==7 for r in sensitivity_example()))

    def test_windows_and_identity(self):
        self.assertEqual([rule.window_label(h) for h in (None,0,5,6,11,12,17,18,23)],
                         [None]+[label for label in ('00:00-05:59','06:00-11:59',
                                                      '12:00-17:59','18:00-23:59') for _ in range(2)])
        cells = {}
        for m in YEAR:
            for carrier in ['X1','X2']:
                for h in [None,6,18]:
                    cells[('ORD','LGA'),m,carrier,rule.window_label(h)] = Cell(
                        sched=10,ontime=10,minutes=Counter({-1:10}))
        report = rule.annual_review(YEAR,{},cells)
        self.assertEqual(len(report['pairs']),4)
        self.assertEqual(sum(r['schedules'] for r in report['excludedFromWindows']),240)
        self.assertTrue(all(r['fullSchedules']==[120,120] for r in report['pairs']))
        self.assertEqual(rule.review_groups(YEAR[:-1],{})['pairs'],[])
        with self.assertRaises(ValueError):
            rule.compare({}, {}, YEAR[1:]+[YEAR[-1]])
        with self.assertRaises(ValueError):
            rule.compare({YEAR[0]:record(10,late=11)}, {}, YEAR)
