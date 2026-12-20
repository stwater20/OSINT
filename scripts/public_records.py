"""Official PCC appendices and MOI seasonal releases. No addresses or parties are saved."""

import csv
import html
import io
import json
import re
import unicodedata
from collections import defaultdict
from datetime import date
from statistics import median
from zipfile import ZipFile

from population import REGIONS, require

PCC = "https://www.pcc.gov.tw/content/list?eid=9693"
LAND = "https://plvr.land.moi.gov.tw/"
# County codes from the MOI archive, in the same order as population.REGIONS.
COUNTIES = dict(zip("fahbdegjknmpqtvuxcoiwz", REGIONS[1:]))
CATEGORIES = ["works", "goods", "services", "all"]


def award_table(path, year):
    import pypdfium2 as pdf

    with pdf.PdfDocument(path) as doc:
        require(10 <= len(doc) < 400, "PCC report size")

        def page(n):
            pg = doc[n]
            try:
                return unicodedata.normalize(
                    "NFKC", pg.get_textpage().get_text_bounded()
                )
            finally:
                pg.close()

        for n in range(10, len(doc)):
            body = page(n)
            compact = re.sub(r"\s", "", body)
            if (
                re.search(str(year) + "年度?採購資料區分採購性質統計分析表", compact)
                and "未公開" in compact
                and "工程財物勞務" in compact
            ):
                break
        else:
            raise ValueError("Missing PCC appendix for " + str(year))
        # In 2014 the last row wraps onto the next page.
        if body.count("決標金額") < 5:
            body += "\n" + page(n + 1).split("資料時間")[0]
        rows = []
        for label, numbers in re.findall(
            r"決標(件數|金額\s*\(\s*元\s*\))\s*([\d,\s]+)", body
        ):
            require(
                label.startswith("件數" if len(rows) % 2 == 0 else "金額"),
                "PCC row order",
            )
            cells = re.findall(r"\d{1,3}(?:,\d{3})+", re.sub(r"\s", "", numbers))
            row = [int(c.replace(",", "")) for c in cells]
            require(
                len(row) == 4 and sum(row[:3]) == row[-1], f"PCC horizontal sum {year}"
            )
            rows.append(row)
        require(len(rows) == 6, "PCC matrix")
        for a, b, total in zip(rows[:2], rows[2:4], rows[4:]):
            require([x + y for x, y in zip(a, b)] == total, "PCC vertical sum")
        return rows, n + 1


def awards(src):
    index = html.unescape(src.text("p9693", PCC))
    reports = {
        int(y): eid
        for eid, y in re.findall(
            r'index\?type=C&eid=(\d+)"\s+alt="(\d+)年度?政府採購執行情形', index
        )
    }
    require(len(reports) >= 14 and max(reports) >= 114, "Incomplete PCC directory")
    ledger = src.out / "procurement.json"
    old = json.loads(ledger.read_text()) if ledger.exists() else {}
    current = dict(old)
    require(not set(old) - {str(y + 1911) for y in reports}, "Missing PCC report")
    for y in range(101, max(reports) + 1):
        year = str(y + 1911)
        url = "https://www.pcc.gov.tw/content/index?type=C&eid=" + reports[y]
        if year in old and old[year]["url"] == url and y < max(reports):
            continue
        article = src.text("y" + str(y), url)
        links = re.findall(
            r'href="(https://www\.pcc\.gov\.tw/downloadFile\?[^"]+\.pdf)"',
            article,
            re.I,
        )
        require(len(links) == 1, "Ambiguous PCC report")
        rows, page = award_table(src.read(str(y) + ".pdf", html.unescape(links[0])), y)
        current[year] = dict(url=url, page=page, rows=rows)
    stats = defaultdict(dict)
    for year, record in current.items():
        rows = record["rows"]
        stats["awards-average"][year] = round(rows[5][-1] / rows[4][-1])
        for col, cat in enumerate(CATEGORIES):
            stats["awards-" + cat][year] = rows[4][col]
            stats["awards-" + cat + "-value"][year] = rows[5][col]
        for label, i in [("open", 0), ("nonopen", 2)]:
            stats["awards-" + label][year] = rows[i][-1]
            stats["awards-" + label + "-value"][year] = rows[i + 1][-1]
        for i, key in enumerate(["share", "value-share"]):
            stats["awards-open-" + key][year] = round(
                100 * rows[i][-1] / rows[4 + i][-1], 2
            )
    for k, v in stats.items():
        src.one(k, v, PCC)
    src.dump(ledger, current)


def periods(z, year, q):
    xml = z.read("build_time.xml").decode("utf-8-sig")
    days = [
        date(int(y) + 1911, int(m), int(d)).isoformat()
        for y, m, d in re.findall(r"(\d+)年(\d+)月(\d+)", xml)
    ]
    require(
        len(days) == 6
        and days[1] == f"{year}-{q*3:02}-10"
        and days[0] < days[1]
        and days[2] < days[3]
        and days[4] < days[5],
        "MOI coverage",
    )
    return dict(
        sale=days[:2],
        presale=days[4:],
        lease=days[2:4],
        leaseBasis="signed" if "訂約日期" in xml else "filed",
    )


def records(z, letter, kind, rejected):
    file = f"{letter}_lvr_land_{kind}.csv"
    if file not in z.namelist():
        return
    with z.open(file) as f:
        reader = csv.reader(
            (
                line.replace("\x00", "")
                for line in io.TextIOWrapper(f, encoding="utf-8-sig", newline="")
            ),
            quoting=csv.QUOTE_NONE,
        )
        header = next(reader)
        cols = [
            header.index(k)
            for k in [
                "交易標的",
                "主要用途",
                "總額元" if kind == "c" else "總價元",
                "單價元平方公尺",
            ]
        ]
        cancel = header.index("解約情形") if "解約情形" in header else None
        require("transaction" in next(reader)[1].lower(), file + " second header")
        for row in reader:
            if not row:
                continue
            if len(row) != len(header):
                rejected[kind] += 1
                continue
            if cancel is not None and row[cancel].strip():
                continue
            target, use, total, unit = (row[i].strip() for i in cols)
            if use != "住家用" or not target.startswith(("租賃房屋", "建物", "房地(")):
                continue
            if not total or (not unit and kind != "c"):
                continue
            total, unit = int(total), int(unit or 0)
            if total > 0 and (unit > 0 or kind == "c"):
                yield total, unit


def season(path, year, q):
    with ZipFile(path) as z:
        require(
            sum(f.file_size for f in z.infolist()) < 500_000_000,
            "Unexpected land archive",
        )
        meta = periods(z, year, q)
        values = {}
        rejected = defaultdict(int)
        for kind, name in zip("abc", ["sale", "presale", "lease"]):
            files = {
                n[0] for n in z.namelist() if n.endswith("_lvr_land_" + kind + ".csv")
            }
            require(
                files <= set(COUNTIES) and len(files) >= (22 if kind == "a" else 15),
                "MOI counties",
            )
            samples = {
                city: list(records(z, code, kind, rejected))
                for code, city in COUNTIES.items()
                if code in files
            }
            country = [r for rows in samples.values() for r in rows]
            require(len(country) > 500, "Insufficient MOI records")
            data = {"全台": country, **samples}
            for city, rows in data.items():

                def put(field, value):
                    values.setdefault("deeds-" + name + "-" + field, {})[city] = value

                put("count", len(rows))
                if len(rows) >= 10:
                    put("median", median(row[0] for row in rows))
                    if kind != "c":
                        put("ping", round(median(row[1] for row in rows) / 0.3025))
        require(sum(rejected.values()) < 100, "MOI malformed records")
        meta["excluded"] = dict(rejected)
        return meta, values


def deeds(src):
    listing = src.text("seasons", LAND + "DownloadHistory_ajax_list")
    files = sorted(
        {
            (int(y) + 1911, int(q))
            for y, q in re.findall(r"m\.set\('(\d+)S([1234])'", listing)
            if (int(y), int(q)) >= (110, 3)
        }
    )
    ledger = src.out / "deeds.json"
    old = json.loads(ledger.read_text()) if ledger.exists() else {}
    require(files and files[-1] >= (2026, 3), "Incomplete MOI release index")
    first, last = 2021 * 4 + 2, files[-1][0] * 4 + files[-1][1] - 1
    require(
        [y * 4 + q - 1 for y, q in files] == list(range(first, last + 1)),
        "Missing MOI season",
    )
    meta = dict(old)
    stats = {}
    for year, q in files:
        stamp = f"{year}-Q{q}"
        if stamp in old and (year, q) < files[-1]:
            continue
        tag = f"{year-1911}S{q}"
        path = src.read(
            tag, LAND + f"DownloadSeason?season={tag}&type=zip&fileName=lvr_landcsv.zip"
        )
        meta[stamp], values = season(path, year, q)
        for key, series in values.items():
            if key not in stats:
                file = src.out / ("tw-" + key + ".json")
                stats[key] = (
                    json.loads(file.read_text())["values"] if file.exists() else {}
                )
            data = stats[key]
            # A missing county or a suppressed median is a gap, never a zero or a carried figure.
            require(
                all(stamp not in d or area in series for area, d in data.items()),
                "Lost MOI observation",
            )
            for area, value in series.items():
                data.setdefault(area, {})[stamp] = value
    require(len(meta) == len(files) and len(stats) == 8, "MOI release coverage")
    for k, v in stats.items():
        src.save(k, v, LAND + "DownloadOpenData")
    src.dump(ledger, meta)
