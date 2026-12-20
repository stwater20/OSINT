"""Regression checks using the published snapshot. No network required."""
import json
from copy import deepcopy
from unittest import TestCase, main
from population import DATA, merge, validate


class PopulationTests(TestCase):
    def setUp(self):
        self.data = json.loads(DATA.read_text())["months"]
        self.latest = max(self.data)

    def test_rolling_window(self):
        rolling = dict(list(self.data.items())[12:])
        self.assertEqual(merge(self.data, rolling), self.data)

    def test_drop_and_gap(self):
        for key in [self.latest, list(self.data)[10]]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                merge(self.data, {k:v for k,v in self.data.items() if k!=key})

    def test_bad_totals(self):
        for field in ["population", "age", "births", "households", "deaths", "social", "marriages", "divorces"]:
            broken = deepcopy(self.data)
            row = broken[self.latest]
            if isinstance(row[field], list):
                row[field][1] = 0
            else:
                row[field] = 0 if field != "social" else row[field]+1
            with self.subTest(field=field), self.assertRaises(ValueError):
                validate(broken)

    def test_correction(self):
        corrected = deepcopy(self.data)
        corrected[self.latest]["households"] += 1
        self.assertEqual(merge(self.data, corrected), corrected)


if __name__ == "__main__":
    main()
