import json
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path
from unittest.mock import patch
from scripts import fetch_data as feed


class StatusTests(unittest.TestCase):
    def test_scopes(self):
        for reason, kind in [('AP CLSD', 'closure'), ('AP CLSD TO TRANSIENT ACFT', 'restriction'),
                             ('AP CLSD EXC PPR', 'restriction'), ('AP CLSD DLY 0100-0400', 'scheduled')]:
            self.assertEqual(feed.faa_kind(dict(type='Airport Closure', reason=reason)), kind)

    def test_structure(self):
        now = datetime(2026, 12, 14, 15, tzinfo=timezone.utc)
        xml = """<AIRPORT_STATUS_INFORMATION><Update_Time>Mon Dec 14 14:32:11 2026 GMT</Update_Time>
        <Delay_type><Name>Ground Stop Programs</Name><Ground_Stop_List>{}</Ground_Stop_List>
        </Delay_type></AIRPORT_STATUS_INFORMATION>"""
        self.assertEqual(feed.parse_faa(xml.format(''), now, {})['events'], [])
        stop = '<Program><ARPT>MCO</ARPT><Reason>thunderstorms</Reason></Program>'
        self.assertEqual(feed.parse_faa(xml.format(stop), now, {})['delayProgramCount'], 1)
        for data in [xml.format('<Program/>'), xml.format('<Unknown/>'), '<html/>',
                     xml.format('').replace('14:32','15:32')]:
            with self.assertRaises(ValueError):
                feed.parse_faa(data, now, {})

    def test_weather(self):
        raw = dict(icaoId='KATL', obsTime=1797256320, rawOb='METAR KATL 141352Z', visib=0)
        old = dict(fetchedAt='2026-12-14T11:00:00Z', hubs=[
            dict(icao='KORD', windKt=None, flightCategory='IFR')])
        with patch.object(feed, 'fetch_json', return_value=[raw]):
            atl, ord_row = feed.load_metars(old)['hubs']
        self.assertEqual(atl['observedAt'], '2026-12-14T13:52:00Z')
        self.assertEqual(atl['visibilitySm'], '0')
        for field in ['flightCategory','windKt','altimeterHpa']:
            self.assertIsNone(atl[field])
        self.assertTrue(ord_row['failedAt'])
        self.assertEqual(ord_row['fetchedAt'], old['fetchedAt'])

    def test_partial_station_refresh(self):
        atl = dict(icaoId='KATL', obsTime=1797256320, rawOb='SPECI KATL 141352Z')
        ord_row = dict(icaoId='KORD', obsTime=1797256320, rawOb='METAR COR KORD 141352Z')
        with patch.object(feed, 'fetch_json', return_value=[atl,ord_row]):
            initial = feed.load_metars({})
        self.assertEqual(len(initial['hubs']), 2)
        for changes in [dict(rawOb='METAR KATL 141352Z RMK KORD 141352Z'),
                        dict(rawOb='METAR XKORD 141352Z'),dict(rawOb=42),
                        dict(obsTime=1797256321),dict(obsTime=1797256260,rawOb='KORD 141351Z')]:
            with patch.object(feed, 'fetch_json', return_value=[ord_row | changes,atl]):
                current = feed.load_metars(initial)
            fresh, stale = current['hubs']
            self.assertNotIn('failedAt',fresh)
            self.assertIn('failedAt',stale)
            for field in ('observedAt','fetchedAt','rawMetar'):
                self.assertEqual(stale[field],initial['hubs'][1][field])
        with patch.object(feed, 'fetch_json', return_value=[ord_row,atl]):
            recovered = feed.load_metars(current)
        self.assertFalse(any('failedAt' in row for row in recovered['hubs']))

    def test_failure_and_race(self):
        with tempfile.TemporaryDirectory() as folder, patch.object(feed, 'DATA_DIR', folder):
            path = Path(folder, 'faa_status.json')
            path.write_text('{"fetchedAt":"previous","events":[]}')
            def fail(previous):
                raise TimeoutError('simulated outage')
            feed.refresh(path.name, fail)
            kept = json.loads(path.read_text())
            self.assertIn('failedAt', kept)
            self.assertEqual(kept['fetchedAt'], 'previous')
            def race(previous):
                path.write_text('{"fetchedAt":"newer"}')
                return previous
            feed.refresh(path.name, race)
            self.assertEqual(json.loads(path.read_text())['fetchedAt'], 'newer')
