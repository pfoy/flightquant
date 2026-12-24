import csv
import json
from pathlib import Path
import unittest


class DepartureExport(unittest.TestCase):
    def test_monthly_departures(self):
        evidence = json.loads(Path('src/data/departureChecks.json').read_text())
        expected = {(m['month'], code): values for m in evidence['months']
                    for code, values in m['airports'].items()}
        with Path('dist/on-time/airport-departures.csv').open(newline='') as f:
            for row in csv.DictReader(f):
                page, count, share = expected.pop((row['flight_month'], row['airport_code']))
                self.assertEqual(int(row['scheduled_departures']), count)
                self.assertEqual(row['on_time_departure_pct'], f'{share:.1f}')
                self.assertTrue(row['dot_table_5_pdf'].startswith('https://www.transportation.gov/'))
                self.assertTrue(row['dot_table_5_pdf'].endswith(f'#page={page}'))
        self.assertFalse(expected)
