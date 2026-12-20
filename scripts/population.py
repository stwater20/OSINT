"""Refresh Taiwan monthly statistics from MOI tables 1.1, 1.2, 1.5 and 1.9."""
import argparse
import json
import re
import subprocess
from datetime import datetime, timedelta, timezone
from pathlib import Path
from tempfile import TemporaryDirectory
from xml.etree.ElementTree import fromstring
from zipfile import ZipFile

DATA = Path(__file__).resolve().parents[1] / "population.json"
REGIONS = "全台 新北市 臺北市 桃園市 臺中市 臺南市 高雄市 宜蘭縣 新竹縣 苗栗縣 彰化縣 南投縣 雲林縣 嘉義縣 屏東縣 臺東縣 花蓮縣 澎湖縣 基隆市 新竹市 嘉義市 金門縣 連江縣".split()
HEADERS = {
    1: {"F": "戶數", "G": "人口數"},
    2: {"B": "出生", "F": "死亡", "J": "自然增加", "L": "社會增加", "N": "總增加", "P": "結婚", "R": "離婚"},
    5: {"B": "總人口數", "C": "0~14歲", "D": "15~64歲", "E": "65歲以上"},
}


def require(condition, message):
    if not condition:
        raise ValueError(message)


def sheets(path):
    with ZipFile(path) as book:
        require(sum(f.file_size for f in book.infolist()) < 100_000_000, "Unexpected XLSX size")
        strings = ["".join(s.itertext()) for s in fromstring(book.read("xl/sharedStrings.xml"))]
        rel = {r.get("Id"): r.get("Target") for r in fromstring(book.read("xl/_rels/workbook.xml.rels"))}
        for sheet in fromstring(book.read("xl/workbook.xml")).findall(".//{*}sheet"):
            ref = next(v for k, v in sheet.items() if k.endswith("}id"))
            target = rel[ref]
            rows = []
            for row in fromstring(book.read(target[1:] if target.startswith("/") else "xl/"+target)).findall(".//{*}row"):
                values = {}
                for cell in row.findall("{*}c"):
                    v = cell.findtext("{*}v")
                    if v:
                        col = re.sub("[0-9]", "", cell.get("r"))
                        text = strings[int(v)] if cell.get("t") == "s" else v
                        values[col] = "".join(text.split())
                rows.append(values)
            yield sheet.get("name"), rows


def national(path, table):
    _, rows = next(sheets(path))
    require(rows[0]["A"].startswith(f"1.{table}-"), path)
    columns = HEADERS[table]
    for col, heading in columns.items():
        require(any(heading in row.get(col, "") for row in rows[:6]), f"1.{table} {col} {heading}")
    result = {}
    year = None
    names = "一 二 三 四 五 六 七 八 九 十 十一 十二".split()
    for row in rows:
        label = row.get("A", "")
        if match := re.fullmatch(r"[一二三四五六七八九十○〇零]+年(20\d\d)", label):
            year = match[1]
        elif year and (match := re.match(r"([一二三四五六七八九十]+)月", label)):
            month = names.index(match[1]) + 1
            key = f"{year}-{month:02}"
            require(key not in result, key)
            result[key] = [int(row[c]) for c in columns]
    return result


def regional(path):
    result = {}
    for name, rows in sheets(path):
        match = re.fullmatch(r"(\d+)年底", name)
        if not match:
            continue
        year = int(match[1]) + 1911
        require(str(year) in rows[1]["A"], name)
        areas = {}
        for row in rows[3:]:
            label = re.sub(r"[^\u4e00-\u9fff]", "", row.get("A", ""))
            city = "全台" if label == "總計" else label
            if city in REGIONS:
                require(city not in areas, city)
                areas[city] = row
        require(set(areas) == set(REGIONS), name)
        for month, col in enumerate("BCDEFGHIJKLM", 1):
            key = f"{year}-{month:02}"
            require(f"{month}月底" in rows[2][col] and key not in result, key)
            counts = [int(areas[c].get(col) or 0) for c in REGIONS]
            if any(counts):
                result[key] = counts
    return result


def validate(series):
    previous = None
    last = None
    for key, row in sorted(series.items()):
        stamp = datetime.strptime(key, "%Y-%m")
        if previous:
            require((stamp-previous).days in range(28, 32), "Missing month before " + key)
        previous = stamp
        counts = row["population"]
        require(len(counts) == 23 and min(counts) > 0 and counts[0] == sum(counts[1:]), "Region totals "+key)
        require(len(row["age"]) == 3 and min(row["age"]) > 0 and sum(row["age"]) == counts[0], "Age totals "+key)
        require(0 < row["households"] < counts[0], "Households "+key)
        require(all(row[k] > 0 for k in ("births","deaths","marriages","divorces")), "Registrations "+key)
        if last:
            require(counts[0]-last == row["births"]-row["deaths"]+row["social"], "Monthly change "+key)
        last = counts[0]


def collect(folder):
    national_rows = [national(folder / f"3210{n}0.xlsx", n) for n in HEADERS]
    areas = regional(folder / "321090.xlsx")
    require(areas and all(t.keys() == areas.keys() for t in national_rows), "MOI tables cover different months")
    result = {}
    for key, counts in sorted(areas.items()):
        (households, total), events, (age_total, *age) = [t[key] for t in national_rows]
        births, deaths, natural, social, change, marriages, divorces = events
        require(age_total == total == counts[0], "Conflicting totals "+key)
        require(births-deaths == natural and natural+social == change, "Change breakdown "+key)
        result[key] = dict(population=counts, households=households, age=age, births=births,
                           deaths=deaths, social=social, marriages=marriages, divorces=divorces)
    validate(result)
    return result


def merge(old, new):
    current = datetime.now(timezone(timedelta(hours=8))).strftime("%Y-%m")
    require(len(new) >= 96 and max(new) < current, "Short or unfinished report")
    # MOI publishes a rolling window. Keep older years but never hide a gap inside a report.
    require(not old or (min(new) <= max(old) <= max(new)), "Data would go backwards")
    combined = {**{k:v for k,v in old.items() if k < min(new)}, **new}
    validate(combined)
    return combined


def refresh(folder):
    previous = json.loads(DATA.read_text()) if DATA.exists() else {"regions":REGIONS, "months":{}}
    require(previous["regions"] == REGIONS, "Region order changed")
    merged = merge(previous["months"], collect(folder))
    print(f"{len(merged)} months, {min(merged)} to {max(merged)}")
    text = json.dumps({"regions": REGIONS, "months": merged}, ensure_ascii=False, indent=2) + "\n"
    if not DATA.exists() or text != DATA.read_text():
        temp = DATA.with_suffix(".tmp")
        temp.write_text(text)
        temp.replace(DATA)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--folder", type=Path, help="Use four local MOI spreadsheets instead of downloading")
    args = parser.parse_args()
    if args.folder:
        refresh(args.folder)
    else:
        with TemporaryDirectory() as dest:
            for n in [*HEADERS,9]:
                file = f"3210{n}0.xlsx"
                subprocess.run(["curl","--fail","--silent","--show-error","--location","--proto","=https",
                                "--max-time","90","--retry","3","--max-filesize","10000000",
                                f"https://statis.moi.gov.tw/micst/report/{file}", "-o", str(Path(dest)/file)], check=True)
            refresh(Path(dest))
