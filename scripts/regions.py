"""Registration structure and flows, by county. Calendar year-to-date measures use the same end month."""

from indicators import *


def update():
    ages = {}
    flows = {}
    for _, data in list(sheets(read("age", moi(1060))))[2:]:
        m = re.search(r"民國(\d+)年(\d+)月底", data[1]["A"])
        end = f"{int(m[1])+1911}-{int(m[2]):02}"
        require(data[2]["D"].startswith("0~4") and data[2]["X"].startswith("100"), end)
        by_area = {}
        for i, r in enumerate(data[4:], 4):
            city = re.sub("[^一-鿿]", "", r.get("A", "")).replace("總計", "全台")
            if city not in REGIONS:
                continue
            pair = []
            for j, label in [(1, "男"), (2, "女")]:
                sex = data[i + j]
                require(label in sex["B"], city)
                groups = [int(sex[k] or 0) for k in "DEFGHIJKLMNOPQRSTUVWX"]
                require(sum(groups) == int(sex["C"]) and min(groups) >= 0, city)
                pair.append(groups)
            require(sum(map(sum, pair)) == int(r["C"]), city)
            by_area[city] = pair
        ages[end] = [by_area[city] for city in REGIONS]
    for _, data in list(sheets(read("events", moi(1020))))[1:]:
        m = re.search(r"民國(\d+)年1-(\d+)月", data[0]["A"])
        if not m:
            m = re.search(r"民國(\d+)年1-?(\d*)月", data[2]["A"])
        end = f"{int(m[1])+1911}-{int(m[2] or 1):02}"
        by_area = {}
        for r in data[8:]:
            city = re.sub("[^一-鿿]", "", r.get("B", "")).replace("總計", "全台")
            if city in REGIONS and city not in by_area:
                by_area[city] = [int(r[k]) for k in "CGM"]
        flows[end] = [by_area[city] for city in REGIONS]
    population = json.loads((root / "population.json").read_text())["months"]
    p = out / "regions.json"
    result = json.loads(p.read_text()) if p.exists() else {}
    for end in sorted(ages.keys() & flows.keys() & population.keys()):
        totals = [sum(map(sum, pair)) for pair in ages[end]]
        require(totals == population[end]["population"], end)
        for i, measure in enumerate(["births", "deaths", "social"]):
            v = [a[i] for a in flows[end]]
            require(
                sum(v[1:])
                == v[0]
                == sum(
                    d[measure]
                    for k, d in population.items()
                    if k[:4] == end[:4] and k <= end
                ),
                end + measure,
            )
        result[end] = dict(ages=ages[end], events=flows[end])
    require(
        len(result) >= 9 and max(result) == max(population),
        "Waiting for synchronized reports",
    )
    result = {
        d: result[d] for d in sorted(result) if d.endswith("-12") or d == max(result)
    }
    dump(p, result)
    print(len(result), "regional periods through", max(result))


if __name__ == "__main__":
    update()
