import unittest
from datetime import datetime, timezone, timedelta
from scripts.holiday_returns import summarize


class HolidayReturns(unittest.TestCase):
    def setUp(self):
        self.closed = datetime(2027, 1, 5, 12, tzinfo=timezone.utc)
        self.report = dict(startLocal='2026-12-18', endLocal='2027-01-04',
                           testTrafficExcluded=True, activeDayCounts=[70,20]+[0]*15+[10])

    def test_return_once_per_observed_browser(self):
        result = summarize(self.report, as_of=self.closed)
        self.assertEqual((result['observed'],result['returned'],result['repeatPct']), (100,30,30))
        self.assertIsNone(summarize(dict(self.report,activeDayCounts=[0]*18), as_of=self.closed)['repeatPct'])

    def test_incomplete_window(self):
        for now in [datetime(2026, 12, 14, tzinfo=timezone.utc),
                    datetime(2026, 12, 21, tzinfo=timezone.utc),
                    self.closed-timedelta(microseconds=1)]:
            with self.assertRaisesRegex(ValueError, 'window'):
                summarize(self.report, as_of=now)
        eastern = self.closed.astimezone(timezone(timedelta(hours=9)))
        self.assertEqual(summarize(self.report, as_of=eastern)['returned'], 30)
        with self.assertRaisesRegex(ValueError, 'timezone'):
            summarize(self.report, as_of=self.closed.replace(tzinfo=None))

    def test_reject_invalid_aggregate(self):
        for change in [dict(startLocal=None),dict(startLocal='20261218'),dict(endLocal='2027-01-03'),dict(testTrafficExcluded=False),
                       dict(activeDayCounts=[0]*17),dict(activeDayCounts=[-1]*18),
                       dict(activeDayCounts=[True]*18),dict(visitorId='forbidden')]:
            with self.assertRaises(ValueError):
                summarize(dict(self.report,**change), as_of=self.closed)
