"""Fetch aggregate official tables. Each feed can fail without erasing the previous snapshot."""

import csv, html, json, math, re, os, subprocess, sys, tempfile, io, time
from datetime import date, datetime, timezone, timedelta
from pathlib import Path
from zipfile import ZipFile
from urllib.parse import urljoin, urlparse
from population import REGIONS, require, sheets
import xlrd

root = Path(__file__).resolve().parents[1]
out = root / "datasets"
today = datetime.now(timezone(timedelta(hours=8))).date()
working = tempfile.TemporaryDirectory()
cache = Path(os.environ.get("STATS_CACHE", working.name))
errors = []
history = (
    json.loads((out / "changes.json").read_text())
    if (out / "changes.json").exists()
    else []
)
counts = []


def read(path, url):
    f = cache / path
    if not f.exists():
        subprocess.run(
            [
                "curl",
                "-fsSL",
                "--proto",
                "=https",
                "--connect-timeout",
                "10",
                "--retry",
                "2",
                "--max-filesize",
                "40000000",
                "--max-time",
                "55",
                url,
                "-o",
                str(f) + ".tmp",
            ],
            check=True,
        )
        Path(str(f) + ".tmp").rename(f)
    return f


def text(key, url):
    return read(key, url).read_text(encoding="utf-8-sig")


def rows(key, url):
    return list(csv.reader(io.StringIO(text(key, url))))


def dump(file, data):
    raw = (
        json.dumps(data, ensure_ascii=False, separators=(",", ":"), allow_nan=False)
        + "\n"
    )
    if not file.exists() or file.read_text() != raw:
        file.write_text(raw)


def save(slug, data, url, global_set=False):
    filename = out / (("global-" if global_set else "tw-") + slug + ".json")
    old = json.loads(filename.read_text()) if filename.exists() else {}
    previous = old.get("values", {})
    require(len(data) >= max(1, len(previous) * 0.9), slug + " lost series")
    require(url.startswith("https://"), url)
    new = 0
    diff = 0
    clean = {}
    for area, series in data.items():
        prior = previous.get(area, {})
        series = {str(k): v for k, v in series.items() if v is not None}
        if not series:
            continue
        for k, v in series.items():
            require(
                re.fullmatch(r"(19|20)\d\d(?:-Q[1-4]|-(?:0[1-9]|1[012]))?", k)
                and math.isfinite(v),
                slug + " " + k,
            )
            if k in prior:
                diff += v != prior[k]
            else:
                new += 1
        if prior:
            require(
                max(series) >= max(prior) or global_set,
                slug + " release moved backwards",
            )
            if not global_set:
                require(
                    not any(
                        min(series) <= k <= max(series) and k not in series
                        for k in prior
                    ),
                    slug + " missing observations",
                )
        clean[area] = dict(sorted({**prior, **series}.items()))
    require(clean and (not global_set or len(clean) > 40), slug)
    require(
        not previous
        or sum(map(len, clean.values())) >= sum(map(len, previous.values())) * 0.95,
        slug + " incomplete",
    )
    if global_set:
        clean = {**previous, **clean}
    else:
        require(not set(previous) - set(clean), slug + " missing places")
    if new or diff or old.get("url") != url:
        history.append([str(today), filename.stem, new, diff])
        dump(filename, dict(url=url, date=str(today), values=clean))
    counts.append(filename.stem)


def one(slug, series, url):
    save(slug, {"TWN": series}, url)


def group(name, fn):
    try:
        fn()
    except Exception as e:
        import traceback

        print("::warning::" + name + " skipped", flush=True)
        traceback.print_exc(limit=3)
        errors.append(name)


def numeric(s):
    try:
        return float(str(s).strip().replace(",", ""))
    except ValueError:
        return None


def catalog(key, id, host):
    row = json.loads(text(key, "https://data.gov.tw/api/v2/rest/dataset/" + id))[
        "result"
    ]
    dist = row["distribution"][0]
    link = next(
        u
        for u in dist.values()
        if isinstance(u, str) and u.startswith("https://" + host + "/")
    )
    return link


def gov(id):
    return "https://data.gov.tw/dataset/" + id


def moi(id):
    return "https://statis.moi.gov.tw/micst/report/32" + str(id) + ".xlsx"


def national():
    ms = json.loads((root / "population.json").read_text())["months"]
    for slug, get, n in [
        ("population", lambda r: r["population"][0], 1090),
        ("births", lambda r: r["births"], 1020),
        ("deaths", lambda r: r["deaths"], 1020),
        ("migration", lambda r: r["social"], 1020),
        ("elderly", lambda r: round(100 * r["age"][2] / r["population"][0], 4), 1050),
        ("marriages", lambda r: r["marriages"], 1020),
        ("divorces", lambda r: r["divorces"], 1020),
        ("households", lambda r: r["households"], 1010),
    ]:
        one(slug, {m: get(r) for m, r in ms.items()}, moi(n))
    rates = {}
    for m in ms:
        y = int(m[:4])
        if m.endswith("-12") and str(y - 1) + "-12" in ms:
            denom = ms[str(y - 1) + "-12"]["population"][0] + ms[m]["population"][0]
            rates[y] = round(
                2000
                * sum(r["births"] for k, r in ms.items() if k.startswith(str(y)))
                / denom,
                3,
            )
    one("birth-rate", rates, moi(1020))


def point(no, filename, cols):
    url = f"https://www.stat.gov.tw/Point.aspx?sid=t.{no}&n={3579+no}&sms=11480"
    data = json.loads(
        html.unescape(
            re.search(
                r'id="ContentPlaceHolder1_hidChartData" value="([^"]+)',
                text(filename, url),
            )[1]
        )
    )
    for slug, field, period in cols:
        group = next(
            x
            for x in data
            if field == x["Title"]
            and (period == "M") == ("月" in x["data"][0]["Title"])
        )
        series = {}
        for entry in group["data"]:
            y, m, _ = map(int, entry["Date"].split("/"))
            if y < 1981 or (period == "Y" and y >= today.year):
                continue
            key = str(y) + ({"M": f"-{m:02}", "Q": f"-Q{m//3}", "Y": ""}[period])
            v = numeric(entry["Value"])
            if v is not None:
                series[key] = v
        require(len(series) > 20, slug)
        one(slug, series, url)


def real():
    w, c = [
        json.loads((out / ("tw-" + k + ".json")).read_text())["values"]["TWN"]
        for k in ["wage", "cpi"]
    ]
    one(
        "real-wage",
        {m: round(100 * v / c[m], 2) for m, v in w.items() if c.get(m)},
        "https://www.stat.gov.tw/Point.aspx?sid=t.4&n=3583&sms=11480",
    )


def yearbook():
    site = "https://eng.stat.gov.tw/News.aspx?n=4302"
    article = urljoin(
        site,
        re.search(
            'href="(News_Content.aspx[^"]+)" title="00 Statistical Yearbook',
            text("year", site),
        )[1],
    )
    page = html.unescape(text("yearbook", article))
    data = read(
        "books.zip",
        re.search(r'https://ws.dgbas.gov.tw/[^"]+/all\(excel\).zip', page)[0],
    )
    with ZipFile(data) as book:
        for seq, slug, field, check, scale in [
            (2, "temperature", 4, "temperature", 1),
            (12, "education", 2, "education", 0.001),
            (28, "air", 9, "air quality", 1),
            (90, "spending", 2, "net government expenditures", 1),
            (90, "defense", 4, "national defense", 1),
            (91, "tax", 2, "net tax revenues", 1),
            (89, "revenue", 2, "net government revenues", 1),
            (71, "vehicles", 2, "registered vehicles", 1),
            (30, "fire", 9, "fires accidents", 1),
        ]:
            sh = xlrd.open_workbook(
                file_contents=book.read(f"y{seq:03}.xls")
            ).sheet_by_index(0)
            require(
                check
                in " ".join(
                    str(x) for i in range(10) for x in sh.row_values(i)
                ).lower(),
                slug,
            )
            values = {}
            for col, area in (
                enumerate(
                    [
                        "Keelung",
                        "Tamsui",
                        "Taipei",
                        "Hsinchu",
                        "Yilan",
                        "Taichung",
                        "Hualien",
                        "Sun Moon Lake",
                        "Alishan",
                        "Kaohsiung",
                        "Hengchun",
                    ],
                    2,
                )
                if seq == 2
                else [(field, "TWN")]
            ):
                points = {}
                for i in range(8, sh.nrows):
                    year = numeric(sh.cell_value(i, 0))
                    if not year or not 1990 <= year < today.year:
                        continue
                    if year in points:
                        break
                    v = numeric(sh.cell_value(i, col))
                    if v is not None and (seq != 28 or year >= 2017):
                        points[int(year)] = round(v * scale, 3)
                require(len(points) > 6, slug)
                values[area] = points
            save(slug, values, article)


def housing():
    for page, key in [(1060, "house"), (1050, "house5")]:
        url = "https://pip.moi.gov.tw/Publicize/Info/E" + str(page)
        tables = re.findall("<table.*?</table>", html.unescape(text(key, url)), re.S)
        table = tables[1 if page == 1060 else 0]
        clean = lambda s: " ".join(re.sub("<[^>]*>", " ", s).split())
        rows = [
            [clean(c) for c in re.findall("<t[dh][^>]*>(.*?)</t[dh]>", r, re.S)]
            for r in re.findall("<tr[^>]*>(.*?)</tr>", table, re.S)
        ]
        if page == 1060:
            require("105年" in clean(table) and "住宅價格指數" in clean(table), key)
            data = {c: {} for c in REGIONS[:7]}
            for row in rows:
                if row and (m := re.fullmatch(r"(\d+)年第(\d)季", row[0])):
                    require(len(row) == 8, key)
                    for city, v in zip(data, row[1:]):
                        data[city][f"{int(m[1])+1911}-Q{m[2]}"] = float(v)
            require(len(data["全台"]) >= 45, key)
            save("house-price", data, url)
        else:
            m = re.search(r"(\d+)年第(\d)季", clean(table))
            date = f"{int(m[1])+1911}-Q{m[2]}"
            for slug, col in [("mortgage", 1), ("affordability", 4)]:
                values = {
                    ("全台" if row[0] == "全國" else row[0]): {date: float(row[col])}
                    for row in rows
                    if len(row) == 7 and numeric(row[col])
                }
                require(len(values) > 16, key)
                save(slug, values, url)


def rent():
    url = "https://ws.dgbas.gov.tw/001/Upload/463/relfile/10315/2729/cpisplrent.xls"
    a = xlrd.open_workbook(read("rent", url)).sheet_by_index(0)
    require("房租" in str(a.row_values(1)), url)
    result = {}
    for i in range(3, a.nrows):
        row = a.row_values(i)
        if i > 4 and numeric(row[0]) == 70:
            break
        if numeric(row[0]) and 70 <= float(row[0]) <= today.year - 1911:
            for j, v in enumerate(row[1:13], 1):
                if numeric(v) and float(v) > 20:
                    result.setdefault(f"{int(row[0])+1911}-{j:02}", float(v))
    require(len(result) > 400, "rent")
    one("rent", result, url)


def monthly(table, columns):
    url = moi(table)
    records = next(sheets(read("m" + str(table), url)))[1]
    require(records[0]["A"].startswith(str(table // 1000) + "."), url)
    names = "一 二 三 四 五 六 七 八 九 十 十一 十二".split()
    result = {k: {} for k in columns}
    for r in records:
        s = r.get("A", "")
        if m := re.match(r"^[一二三四五六七八九十〇零○]+年(20\d\d)", s):
            year = m[1]
        elif m := re.match(r"^([一二三四五六七八九十]+)月", s):
            key = f"{year}-{names.index(m[1])+1:02}"
            for slug, col in columns.items():
                result[slug][key] = float(r[col])
    for slug, data in result.items():
        require(len(data) >= 96, slug)
        one(slug, data, url)


def edu():
    for n, cols in [(1, {"schools": 2, "teachers": 5}), (2, {"students": 2})]:
        url = f"https://stats.moe.gov.tw/files/opendata/edu_B_1_{n}.csv"
        data = rows("edu" + str(n), url)
        for slug, col in cols.items():
            one(
                slug,
                {
                    int(r[0]) + 1911: int(r[col])
                    for r in data
                    if len(r) > col and r[1] == "總計"
                },
                url,
            )


def traffic():
    url = "https://statis.motc.gov.tw/motc/Statistics/Display.json?Seq=124"
    data = json.loads(text("js124", url))
    cities = data["nameMapping"]["codeListMappings"]["101"]["nameMappings"]
    for slug, code in [("crashes", 1133), ("road-deaths", 1134), ("injuries", 1135)]:
        all_areas = {}
        for id, city in cities.items():
            if city == "總計":
                city = "全台"
            if city not in REGIONS:
                continue
            values = {}
            for row in data["data"]:
                y, m, _ = map(int, row["date"].split("-"))
                n = numeric(row[f"Column_{code}_101.{id}"])
                if 1 <= m <= 12 and n is not None:
                    values[f"{y+1911}-{m:02}"] = n
            if values:
                all_areas[city] = values
        require(len(all_areas) == 23, slug)
        save(slug, all_areas, url.replace("Display.json", "Display"))


def treasury():
    for slug, idx in [("debt", 6), ("budget", 2)]:
        if slug == "debt":
            data = rows("debt", "https://lgd.nta.gov.tw/newlgd/opendata/D3-09.csv")
            one(
                slug,
                {
                    int(r[0]) + 1911: int(r[idx])
                    for r in data
                    if len(r) > idx and r[1] == "合計"
                },
                gov("25301"),
            )
        else:
            data = rows("a6940", catalog("6940", "6940", "www.nta.gov.tw"))
            year = int(
                re.search(r"(\d+)年度為法定預算", "".join(str(r) for r in data))[1]
            )
            audited = int(
                re.search(r"(\d+)年度以前為審定決算", "".join(str(r) for r in data))[1]
            )
            require(audited < year, "audited fiscal years")
            for i, key in enumerate(
                ["central-revenue", "central-spending", "central-balance"], 1
            ):
                values = {
                    int(r[0]) + 1911: float(r[i])
                    for r in data
                    if r and r[0].isdigit() and int(r[0]) <= audited
                }
                require(len(values) >= 10, key)
                one(key, values, gov("6940"))
            one(
                slug,
                {year + 1911: next(float(r[idx]) for r in data if r[0] == str(year))},
                gov("6940"),
            )


def fraud():
    url = (
        "https://165dashboard.tw/CIB_DWS_API/api/Dashboard/GetMonthlyCityCaseStatistics"
    )

    def get(key, u):
        r = json.loads(text(key, u))["body"]
        stamp = datetime.fromisoformat(r["Month"].replace("Z", "+00:00")) + timedelta(
            hours=8
        )
        return stamp.date().replace(day=1), r

    last, r = get("fraudstats", url)
    data = {"fraud": {}, "loss": {}}
    m = last
    while m >= date(2024, 9, 1):
        if m != last:
            stamp = (m - timedelta(days=1)).isoformat() + "T16:00:00Z"
            d, r = get("fraud" + str(m), url + "?date=" + stamp)
            require(d == m, m)
        for k, field in [("fraud", "Cases"), ("loss", "Losses")]:
            require(r[field]["Amount"] > 0, m)
            data[k][m.strftime("%Y-%m")] = r[field]["Amount"]
        m = (m - timedelta(days=1)).replace(day=1)
        time.sleep(0.1)
    for k, values in data.items():
        one(k, values, "https://165dashboard.tw/")


def prevention():
    url = catalog("fraud", "172159", "opdadm.moi.gov.tw")
    one(
        "blocked",
        {
            f"{int(r[0])+1911}-{int(r[1]):02}": int(r[5])
            for r in rows("crime", url)[1:]
            if len(r) > 5
        },
        gov("172159"),
    )


def power():
    data = rows(
        "a6064",
        "https://service.taipower.com.tw/data/opendata/apply/file/d003001/001.csv",
    )
    require("平均單價合計" in data[0][13], 6064)
    for k, i, scale in [("electricity-price", 13, 1), ("power-sales", 3, 1e-9)]:
        one(
            k,
            {
                r[0]: round(float(r[i]) * scale, 5)
                for r in data[1:]
                if len(r) > 13 and r[0].isdigit() and numeric(r[i])
            },
            gov("6064"),
        )


def fuels():
    page = "https://www.worldbank.org/en/research/commodity-markets"
    url = re.search(
        r'https://thedocs.worldbank.org/en/doc/[^"]+?/related/CMO-Historical-Data-Monthly.xlsx',
        text("wb", page),
        re.I,
    )[0]
    r = next(r for n, r in sheets(read("pink2", url)) if n == "Monthly Prices")
    for k, c, check in [("oil", "C", "Brent"), ("coal", "F", "Australian")]:
        require(check in r[4][c], k)
        one(
            k,
            {
                v["A"].replace("M", "-"): round(float(v[c]), 4)
                for v in r
                if re.fullmatch(r"\d{4}M\d\d", v.get("A", "")) and numeric(v.get(c))
            },
            page,
        )


def owid():
    url = "https://nyc3.digitaloceanspaces.com/owid-public/data/energy/owid-energy-data.csv"
    data = [
        r
        for r in csv.DictReader(io.StringIO(text("ee", url)))
        if r["iso_code"] == "TWN"
    ]
    for k, c in [
        ("generation", "electricity_generation"),
        ("renewables", "renewables_share_elec"),
    ]:
        one(
            k,
            {r["year"]: float(r[c]) for r in data if r[c] and int(r["year"]) >= 1980},
            "https://github.com/owid/energy-data",
        )


def world():
    areas = json.loads(
        text("country", "https://api.worldbank.org/v2/country?format=json&per_page=400")
    )[1]
    countries = {
        c["id"]: [c["iso2Code"], c["name"]]
        for c in areas
        if c["region"]["id"] != "NA" or c["id"] == "WLD"
    }
    require(len(countries) > 205, "countries")
    dump(out / "countries.json", countries)
    for line in (root / "scripts/world.txt").read_text().splitlines():
        code, slug, *_ = line.split("|")

        def indicator():
            url = f"https://api.worldbank.org/v2/country/all/indicator/{code}?format=json&date=1990:{today.year}&per_page=20000"
            head, items = json.loads(text(code, url))
            require(head["pages"] == 1 and items[0]["indicator"]["id"] == code, code)
            data = {}
            for r in items:
                c = r["countryiso3code"]
                if c in countries and r["value"] is not None:
                    data.setdefault(c, {})[r["date"]] = r["value"]
            save(slug, data, "https://data.worldbank.org/indicator/" + code, True)

        group(code, indicator)


def run():
    for fn in [
        national,
        yearbook,
        housing,
        rent,
        edu,
        traffic,
        treasury,
        prevention,
        power,
        fuels,
        owid,
        fraud,
    ]:
        group(fn.__name__, fn)
    for no, filename, fields in [
        (1, "stat1", [("growth", "經濟成長率(yoy)", "Q"), ("gdp", "名目GDP", "Y")]),
        (
            2,
            "price",
            [
                ("cpi", "消費者物價指數", "M"),
                ("inflation", "消費者物價指數年增率", "M"),
            ],
        ),
        (
            3,
            "stat3",
            [("unemployment", "失業率", "M"), ("participation", "勞動力參與率", "M")],
        ),
        (
            4,
            "stat4",
            [
                ("wage", "工業及服務業每人每月經常性薪資", "M"),
                ("hours", "工業及服務業每人每月工時", "M"),
            ],
        ),
    ]:
        group(filename, lambda: point(no, filename, fields))
    group("real", real)
    for n, cols in [
        (5010, {"crime": "B", "crime-rate": "V"}),
        (8010, {"permits": "D"}),
        (8050, {"completions": "D"}),
    ]:
        group(str(n), lambda: monthly(n, cols))
    group("world", world)
    dump(out / "changes.json", history)
    available = {
        f.stem for f in out.glob("*.json") if f.stem.startswith(("tw-", "global-"))
    }
    dump(
        out / "status.json",
        {"date": str(today), "failed": sorted(available - set(counts))},
    )
    print(len(counts), "updated or validated. Failed:", errors)
    if errors:
        sys.exit(1)


if __name__ == "__main__":
    run()
