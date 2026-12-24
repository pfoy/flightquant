import json
from pathlib import Path
import unittest

from scripts import route_examples as demo
from scripts.route_overlap import compare, window


class ExampleTests(unittest.TestCase):
    def test_published_arithmetic(self):
        path = Path(__file__).resolve().parents[1]/'src/examples/route-evidence.json'
        results = demo.examples()
        self.assertEqual(json.loads(path.read_text()), results)
        self.assertTrue(results['synthetic'])
        cases = results['cases']
        self.assertEqual(cases['season']['schedules'], [40,40])
        self.assertEqual(cases['season']['sharedMonths'], 1)
        self.assertIsNone(cases['season']['pooled'])
        self.assertEqual(cases['missing']['possible'], [[77.5,82.5],[80,80]])
        self.assertIsNone(cases['missing']['pooled'])
        self.assertAlmostEqual(cases['weights']['pooled'], 17.5)
        self.assertAlmostEqual(cases['weights']['equal'], -25/3)

    def test_order_and_omission(self):
        a = demo.option([100,10,10],[90,5,5])
        b = demo.option([20,50,50],[19,30,30])
        year = window('2025-12',12)
        for left,right in [(a,b),(b,a)]:
            measures = compare(left,right,year)['metrics']
            self.assertTrue(measures['onTimeArrival']['sensitiveWeights'])
            self.assertFalse(measures['cancellation']['sensitiveWeights'])
        outlier = demo.option([40]*3,[40,30,30])
        baseline = demo.option([40]*3,[32]*3)
        m = compare(outlier,baseline,year)['metrics']['onTimeArrival']
        self.assertEqual(m['sensitiveMonths'],['2025-01'])
        self.assertFalse(m['sensitiveWeights'])

    def test_zero_denominator_never_disappears(self):
        year = window('2025-12',12)
        a = demo.option([40]*4,[32]*4,[0]*4)
        b = demo.option([40]*4,[30]*4,[0]*4)
        a[year[0]].update(done=0, timed=0, canc=40, ontime=0, late=0)
        m = compare(a,b,year)['metrics']['onTimeArrival']
        self.assertTrue(m['eligible'])
        self.assertIsNone(m['equalMonthPoints'])
        self.assertIsNone(m['sensitiveWeights'])
