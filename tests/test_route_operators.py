import json
import unittest

from scripts.route_operators import DATA, OPERATORS, check_operators
from scripts.route_pilot import operator_notes


class Operators(unittest.TestCase):
    def setUp(self):
        self.rows = {r['month']:r for r in json.loads((DATA/'ontime.json').read_text())['months']}
        self.ids = dict(AA='19805',AS='19930',B6='20409',DL='19790',F9='20436',G4='20368',
                        HA='19690',MQ='20398',NK='20416',OH='20397',OO='20304',UA='19977',
                        WN='19393',YX='20452')

    def test_existing_extract(self):
        self.assertEqual(self.ids, {k:v[0] for k,v in OPERATORS.items()})
        evidence = check_operators(self.rows, self.rows, self.ids)
        self.assertEqual(len(evidence['operators']),14)
        self.assertEqual(len(evidence['reports']),12)
        self.assertEqual(sum(len(m['airlines']) for m in self.rows.values()),157)
        self.assertEqual(evidence['differences'],[dict(month='2025-09',code='YX',local=23185,reported=23186)])
        html = operator_notes(evidence)
        self.assertEqual(html.count('#page='),12)
        self.assertIn('YX · Republic Airways · DOT 20452',html)
        self.assertIn('23,185',html)
        self.assertIn('23,186',html)
        self.assertEqual(self.rows['2025-09']['airlines']['YX']['ontime'],23185)

    def test_incomplete(self):
        evidence = check_operators(['2025-08',*self.rows], self.rows, self.ids)
        self.assertEqual(evidence['uncovered'],['2025-08'])
        self.assertIn('incomplete for 2025-08',operator_notes(evidence))
        self.assertNotIn('Republic',operator_notes(evidence))

    def test_reject_conflicts(self):
        with self.assertRaisesRegex(ValueError,'operator ID'):
            check_operators(self.rows,self.rows,self.ids | {'YX':self.ids['AA']})
        month = self.rows['2025-09']['airlines']
        for field in ('sched','div','canc','ontime'):
            month['AA'][field] += 1
            with self.assertRaisesRegex(ValueError,'Table 7A'):
                check_operators(self.rows,self.rows,self.ids)
            month['AA'][field] -= 1
        del month['YX']
        with self.assertRaisesRegex(ValueError,'membership'):
            check_operators(self.rows,self.rows,self.ids)
