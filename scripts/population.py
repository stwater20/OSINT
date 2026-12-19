"""Extract year-end counts from the December column of MOI report 1.9.
Run python3 scripts/population.py /path/to/321090.xlsx > population.json
https://statis.moi.gov.tw/micst/report/321090.xlsx
"""
import json
import re
import sys
from xml.etree.ElementTree import fromstring
from zipfile import ZipFile


def extract(book):
    def doc(name):
        return fromstring(book.read("xl/" + name + ".xml"))

    strings = ["".join(s.itertext()) for s in doc("sharedStrings")]

    def rows(i):
        for row in doc("worksheets/sheet" + str(i)).findall(".//{*}row"):
            vals = {}
            for cell in row.findall("{*}c"):
                value = cell.findtext("{*}v")
                if value:
                    col = re.sub(r"[0-9]", "", cell.get("r"))
                    vals[col] = strings[int(value)] if cell.get("t") == "s" else value
            yield vals

    result = {}
    for index, sheet in enumerate(doc("workbook").findall(".//{*}sheet"), 1):
        match = re.fullmatch(r"(\d+)年底", sheet.get("name"))
        if not match:
            continue
        year = int(match[1]) + 1911
        table = list(rows(index))
        if "12月底" not in table[2].get("M", "") or not int(table[3].get("M") or 0):
            continue
        assert str(year) in table[1]["A"], year
        values = {}
        for row in table[3:]:
            label = re.sub(r"[^\u4e00-\u9fff]", "", row.get("A", ""))
            if label == "總計" or re.fullmatch(r"..[縣市]", label):
                assert label not in values
                values["全台" if label == "總計" else label] = int(row["M"])
        assert min(values.values()) > 0 and len(values) == 23 and sum(values.values()) == 2 * values["全台"], year
        result[year] = values
    years = sorted(result)
    assert len(years) >= 2 and years == list(range(min(years), max(years)+1))
    return {"years": years, "counts": {
        city: [result[y][city] for y in years] for city in result[years[0]]
    }}


with ZipFile(sys.argv[1]) as workbook:
    print(json.dumps(extract(workbook), ensure_ascii=False, indent=2))
