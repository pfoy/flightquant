import csv
import io
import unittest
from scripts.stage_bts import checked_rows, REQUIRED


class Consistency(unittest.TestCase):
    def test_conflicting_fields(self):
        for bad, message in [({'FlightDate':'2024-02-02'}, 'FlightDate'),
                             ({'CarrierDelay':'-1'}, 'CarrierDelay'),
                             ({'Cancelled':'1','Diverted':'1'}, 'cancelled and diverted')]:
            csvfile = io.StringIO()
            writer = csv.DictWriter(csvfile, sorted(REQUIRED | {'FlightDate'}))
            writer.writeheader()
            row = dict(FlightDate='2024-02-01', Year=2024, Month=2, DayofMonth=1, Origin='ORD',
                       Reporting_Airline='YX', Cancelled=0, Diverted=0, DepDel15=0,
                       DepDelayMinutes=0, ArrDel15=0, ArrDelayMinutes=0)
            writer.writerow({**row, **bad})
            csvfile.seek(0)
            with self.assertRaisesRegex(ValueError, message):
                next(checked_rows(csv.DictReader(csvfile), '2024-02', {}))
