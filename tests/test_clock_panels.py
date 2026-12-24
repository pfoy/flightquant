import unittest
from scripts.check_clock_panels import verify_panel
from scripts.route_hours import BANDS


class ClockPanels(unittest.TestCase):
    def test_synthetic_panel(self):
        row = dict.fromkeys((*BANDS, 'total'), 900)
        expected = {'XYZ': row}
        lines = ['TABLE 4. DEPARTURES', 'SEPTEMBER 2026', 'SCHEDULED DEPARTURE TIME', 'XYZ']
        lines.extend(f'{h:02}00-{h:02}59 90.0' for h in range(6,23))
        text = '\n'.join(lines+['2300-0559 90.0','TOTAL 90.0'])
        self.assertEqual(verify_panel(text, '2026-09', expected), 1)
        for old,new in [('XYZ','ABC'),('90.0','90.1'),('2300-0559','2300-2359'),
                        ('SEPTEMBER','JULY'),('DEPARTURE TIME','ARRIVAL TIME')]:
            with self.assertRaises(ValueError):
                verify_panel(text.replace(old,new), '2026-09', expected)
