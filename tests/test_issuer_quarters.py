import unittest

from scripts.issuer_quarters import capacity


class CapacityTests(unittest.TestCase):
    def test_horizontal_and_split(self):
        line = "<tr><td>Available seat miles (millions)</td><td>80,680</td><td>77,400</td>"
        combined = line + "<td>4.2%</td><td>234,533</td><td>224,939</td></tr>"
        self.assertEqual(capacity(combined, "AAL", "2026-09-30"), (80680, 234533))
        split = line + "</tr><tr>ASMs (millions) 234,533 224,939 9,594</tr>"
        self.assertEqual(capacity(split, "UAL", "2026-09-30"), (80680, 234533))

    def test_annual_has_no_quarter(self):
        annual = "<tr>Available seat miles (in millions) 298,045 288,394</tr>"
        self.assertEqual(capacity(annual, "DAL", "2025-12-31"), (None, 298045))

    def test_unrecognized_or_duplicate(self):
        line = "<tr>Available seat miles (millions) 80,680 77,400</tr>"
        for source in ["", line + line, line.replace("millions", "thousands")]:
            with self.assertRaises(ValueError):
                capacity(source, "AAL", "2026-03-31")
