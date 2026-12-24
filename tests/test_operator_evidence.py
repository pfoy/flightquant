"""Synthetic Table 7A fixtures. Real reports are reviewed separately."""
import unittest
from scripts.check_operator_reports import CODES, FIELDS, verify_page, reconcile


class TestEvidence(unittest.TestCase):
    def setUp(self):
        self.report = {'month': '2026-06', 'carriers': {
            name: dict(zip(FIELDS, [100, 89, 89, 2, 2, 1, 1])) for name in CODES}}
        self.text = 'TABLE 7A. CAUSES OF DELAY, BY REPORTING OPERATING CARRIER\nJUNE 2026\n'
        self.text += ''.join(name + ' 100 89 89.00 2 2.00 1 1.00\n' for name in CODES)

    def test_require_exact_table_period_and_values(self):
        verify_page(self.report, self.text)
        for old, new in [('JUNE', 'MAY'), ('OPERATING', 'MARKETING'), ('7A', '7'),
                         ('89.00', '89.01'), ('100', '101'), ('DELTA', 'OTHER')]:
            with self.subTest(old=old), self.assertRaises(ValueError):
                verify_page(self.report, self.text.replace(old, new))
        with self.assertRaises(ValueError):
            verify_page(self.report, self.text + self.text.splitlines()[-1])

    def test_overlap(self):
        row = {'month': '2026-06', 'airlines': {
            code: dict(sched=100, ontime=89, canc=2, div=1) for code in CODES.values()}}
        self.assertEqual(reconcile([self.report], [row]), 4)
        with self.assertRaises(ValueError):
            reconcile([self.report], [row, row])
        row['airlines']['UA']['div'] = 2
        with self.assertRaisesRegex(ValueError, 'UA.*diverted'):
            reconcile([self.report], [row])
