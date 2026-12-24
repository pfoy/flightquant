"""Cross-check NASR plot positions against the FAA airport records served by NOAA."""
import json
from pathlib import Path
import unittest
from scripts.project_hubs import project


class HubCoordinates(unittest.TestCase):
    def test_reference_points(self):
        points = json.loads(Path('src/data/hubMap.json').read_text())['points']
        airports = json.loads(Path('docs/flagships/map-reference-points.json').read_text())
        stations = json.loads(Path('docs/flagships/map-stations.json').read_text())
        by_code = {row['iataId']:row for row in stations}
        self.assertEqual(len(points), 15)
        self.assertEqual(sorted(points), sorted(row['iataId'] for row in airports))
        self.assertEqual(sorted(points), sorted(row['iataId'] for row in stations))
        for row in airports:
            code = row['iataId']
            with self.subTest(code=code):
                self.assertEqual((row['source'], row['type'], row['country']), ('FAA', 'ARP', 'US'))
                self.assertEqual(row['icaoId'], 'K' + code)
                for key in ('icaoId', 'state', 'country'):
                    self.assertEqual(row[key], by_code[code][key])
                self.assertTrue(24 < row['lat'] < 50 and -125 < row['lon'] < -66)
                self.assertEqual(project(row['lon'], row['lat']), points[code])
