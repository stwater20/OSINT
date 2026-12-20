"""Block publication on missing releases, malformed data, or stale generated files."""

from pathlib import Path
from datetime import date, datetime
import json
import re
import math

root = Path(__file__).resolve().parents[1]
data = root / "datasets"


def read(p):
    return json.loads(p.read_text())


countries = read(data / "countries.json")
assert len(countries) > 205
total = 0
keys = set()
for src, prefix, col in [("taiwan", "tw-", 0), ("world", "global-", 1)]:
    lines = (root / "scripts" / (src + ".txt")).read_text().splitlines()
    for line in lines:
        key = prefix + line.split("|")[col]
        assert key not in keys
        keys.add(key)
        item = read(data / (key + ".json"))
        date.fromisoformat(item["date"])
        assert item["url"].startswith("https://")
        js = (data / "js" / (key + ".js")).read_text().strip()
        assert js.startswith('window.observations["' + key + '"]=')
        values = item["values"]
        assert values and json.loads(js.split("=", 1)[1][:-1]) == values, key
        if src == "world":
            assert len(values) > 40 and set(values) <= set(countries), key
        for area, entries in values.items():
            assert entries and list(entries) == sorted(entries), key
            assert len(set(map(len, entries))) == 1, key
            for stamp, n in entries.items():
                assert re.fullmatch(
                    r"(19|20)\d\d(?:-Q[1-4]|-(?:0[1-9]|1[012]))?", stamp
                )
                assert isinstance(n, (int, float)) and math.isfinite(n)
                total += 1

status = read(data / "status.json")
date.fromisoformat(status["date"])
assert set(status["failed"]) <= keys
assert len(keys) >= 377 and total > 1000000
for year, net in read(data / "tw-spending.json")["values"]["TWN"].items():
    parts = "administration defense science development welfare community retirement obligations other".split()
    amount = sum(
        read(data / ("tw-" + key + ".json"))["values"]["TWN"][year] for key in parts
    )
    assert abs(net - amount) < 0.02, ("spending components", year)
for day, entry in read(data / "checks.json").items():
    date.fromisoformat(day)
    assert all(0 <= ok <= n and n > 0 for ok, n in entry["sources"].values())
assert {r[1] for r in read(data / "changes.json")} >= keys
pop = read(root / "population.json")["months"]
regions = read(data / "regions.json")
assert len(read(data / "map.json")) == 22
assert len(regions) >= 9
for stamp, snapshot in regions.items():
    assert len(snapshot["ages"]) == len(snapshot["events"]) == 23
    assert [sum(map(sum, pair)) for pair in snapshot["ages"]] == pop[stamp][
        "population"
    ]
    for i in range(3):
        assert sum(v[i] for v in snapshot["events"][1:]) == snapshot["events"][0][i]
    for sex in range(2):
        for group in range(21):
            assert (
                sum(p[sex][group] for p in snapshot["ages"][1:])
                == snapshot["ages"][0][sex][group]
            )
feeds = json.loads((data / "feeds.js").read_text().removeprefix("window.labFeeds="))
for feed in ("water", "energy"):
    datetime.fromisoformat(feeds[feed]["time"])
assert 8000 < sum(feeds["energy"]["values"].values()) < 60000
assert len(feeds["water"]["values"]) >= 9
for name, stamp, qty, cap, day in feeds["water"]["values"].values():
    assert cap > 0 and 0 <= qty <= cap * 1.1
    datetime.fromisoformat(stamp)
    date.fromisoformat(day)
print(
    len(keys),
    "indicators,",
    total,
    "observations,",
    len(regions),
    "regional periods, both feeds validated",
)
