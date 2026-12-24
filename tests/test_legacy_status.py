from datetime import datetime, timezone
from unittest import TestCase
from unittest.mock import patch
from scripts import fetch_data as feed


class LegacyRefresh(TestCase):
    def test_reject_older_faa(self):
        xml = """<AIRPORT_STATUS_INFORMATION><Update_Time>Mon Dec 14 14:32:11 2026 GMT</Update_Time>
        <Delay_type><Ground_Stop_List/></Delay_type></AIRPORT_STATUS_INFORMATION>"""
        with self.assertRaisesRegex(ValueError, 'sequence'):
            feed.parse_faa(xml, datetime(2026, 12, 14, 15, tzinfo=timezone.utc),
                           {'faaUpdateTime': 'Mon Dec 14 14:33:11 2026 GMT'})

    def test_reject_older_station_across_year(self):
        previous = dict(icao='KATL', reportTime='2026-01-01T00:00:00.000Z',
                        rawMetar='METAR KATL 312352Z')
        self.assertEqual(feed.prior_observation(previous), '2025-12-31T23:52:00Z')
        older = dict(icaoId='KATL', obsTime=1767222000, rawOb='METAR KATL 312300Z')
        with patch.object(feed, 'fetch_json', return_value=[older]):
            with self.assertRaisesRegex(ValueError, 'No usable'):
                feed.load_metars({'hubs': [previous]})
