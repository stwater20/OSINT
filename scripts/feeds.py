"""Keep a dated snapshot of public power and water feeds, independent of catalog rebuilds."""

from indicators import *


def power():
    obj = json.loads(
        text(
            "energy",
            "https://service.taipower.com.tw/data/opendata/apply/file/d006001/001.json",
        )
    )
    types = {
        "燃氣": "gas",
        "燃煤": "coal",
        "汽電共生": "cogen",
        "燃料油": "oil",
        "太陽能": "solar",
        "風力": "wind",
        "水力": "hydro",
        "其它再生能源": "other",
        "核能": "nuclear",
        "儲能": "storage",
        "輕油": "diesel",
        "抽蓄水力": "pumped",
    }
    values = {}
    for r in obj["aaData"]:
        if r["機組名稱"].strip() != "小計":
            continue
        fuel = types[r["機組類型"].replace("民營電廠-", "").strip()]
        value = float(r["淨發電量(MW)"].split("(")[0].replace(",", ""))
        values[fuel] = round(values.get(fuel, 0) + value, 1)
    require(len(values) > 5 and 8000 < sum(values.values()) < 60000, "power output")
    return {"time": obj["DateTime"], "values": values}


def water():
    w = "https://opendata.wra.gov.tw/api/v2/"
    a = json.loads(
        text("reservoir", w + "51023e88-4c76-4dbc-bbb9-470da690d539?format=JSON")
    )
    b = json.loads(
        text("station", w + "2be9044c-6e44-4856-aad5-dd108c2e6679?format=JSON")
    )
    names = dict(
        zip(
            "石門 翡翠 曾文 南化 烏山頭 牡丹 阿公店 仁義潭 湖山 鯉魚潭 德基 寶山第二 寶山 永和山 新山 日月潭 霧社 蘭潭 白河".split(),
            "Shihmen Feitsui Zengwen Nanhua Wushantou Mudan Agongdian Renyitan Hushan Liyutan Techi Baoshan-II Baoshan Yongheshan Xinshan Sun-Moon-Lake Wushe Lantan Baihe".split(),
        )
    )
    reservoir = {
        r["reservoiridentifier"]: r
        for r in a
        if r["reservoirname"].replace("水庫", "") in names
    }
    records = {}
    for row in sorted(b, key=lambda r: r["observationtime"]):
        r = reservoir.get(row["reservoiridentifier"])
        qty = numeric(row["effectivewaterstoragecapacity"])
        if r and qty is not None:
            name = r["reservoirname"].replace("水庫", "")
            cap = float(r["capacity"])
            if cap > 0 and 0 <= qty <= cap * 1.1:
                records[name] = [
                    names[name],
                    row["observationtime"],
                    qty,
                    cap,
                    r["datetime"][:10],
                ]
    require(len(records) >= 9, "reservoir coverage")
    return {"time": max(x[1] for x in records.values()), "values": records}


def run():
    file = out / "feeds.js"
    prefix = "window.labFeeds="
    obj = json.loads(file.read_text()[len(prefix) :]) if file.exists() else {}
    for k, fn in [("energy", power), ("water", water)]:

        def update():
            fresh = fn()
            datetime.fromisoformat(fresh["time"])
            require(fresh["time"] >= obj.get(k, {}).get("time", ""), k)
            obj[k] = fresh
            print(k, fresh["time"], len(fresh["values"]))

        group(k, update)
    require(len(obj) == 2, "No complete initial snapshot")
    file.write_text(
        prefix
        + json.dumps(
            obj,
            ensure_ascii=False,
            sort_keys=True,
            separators=(",", ":"),
            allow_nan=False,
        )
        + "\n"
    )
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    run()
