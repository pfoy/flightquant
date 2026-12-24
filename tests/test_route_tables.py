import re
from unittest import TestCase
from scripts import route_pilot, route_tables


class StaticTables(TestCase):
    def test_all_pairs(self):
        static = route_pilot.build().split('<noscript>')[1].split('</noscript>')[0]
        pairs = route_pilot.demonstration()['pairedReview']['pairs']
        articles = dict(re.findall(r'<article id="([^"]+)">(.*?)</article>', static, re.S))
        self.assertEqual(len(articles), 60)
        self.assertEqual(set(articles), set(re.findall(r'href="#(p-[^"]+)"',static)))
        for pair in pairs:
            card = articles['p-'+route_tables.anchor(pair)]
            self.assertIn('Fictional schedules', card)
            self.assertIn('2025-01 to 2025-12', card)
            for key, label, top, _ in route_tables.METRICS:
                metric = pair['metrics'][key]
                line = card.split('scope="row">'+label+'<small>')[1].split('</tr>')[0]
                for i, row in enumerate(pair['matchedCounts']):
                    self.assertIn(f"{row[top]:,} / {metric['denominators'][i]:,}",line)
                    if metric['eligible']:
                        self.assertIn(f"{metric['ratesPct'][i]:.1f}%",line)
                    else:
                        self.assertNotIn('%',line)

    def test_unmatched_and_escaping(self):
        pair = route_pilot.demonstration()['pairedReview']['pairs'][0]
        pair.update(options=['<test>','A&B'],matchedCounts=None,sharedMonths=[])
        card = route_tables.comparison(pair, [], 'Demo')
        self.assertNotIn('<test>',card)
        self.assertIn('&lt;test&gt;',card)
        self.assertIn('No shared months',card)
        self.assertNotIn('%',card)
