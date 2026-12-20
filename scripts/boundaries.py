"""Simplify g0v's CC0 county polygons for the interactive overview. Offshore islands use insets."""

from population import REGIONS
from indicators import json, read, dump, out, require


def reduce(points, epsilon=0.65):
    if len(points) < 3:
        return points
    (x, y), (u, v) = points[0], points[-1]
    a, b = u - x, v - y

    def dist(p):
        f = max(0, min(1, ((p[0] - x) * a + (p[1] - y) * b) / (a * a + b * b or 1)))
        return (x + f * a - p[0]) ** 2 + (y + f * b - p[1]) ** 2

    k = max(range(len(points)), key=lambda i: dist(points[i]))
    if dist(points[k]) < epsilon**2:
        return [points[0], points[-1]]
    return reduce(points[: k + 1], epsilon)[:-1] + reduce(points[k:], epsilon)


boxes = {
    "澎湖縣": (10, 160, 74, 87),
    "金門縣": (10, 265, 74, 70),
    "連江縣": (10, 350, 74, 85),
}
data = json.loads(
    read(
        "map",
        "https://raw.githubusercontent.com/g0v/twgeojson/master/json/twCounty2010.geo.json",
    ).read_text()
)
paths = {}
for f in data["features"]:
    name = f["properties"]["name"].replace("台", "臺").replace("桃園縣", "桃園市")
    polygons = [
        p
        for p in (
            f["geometry"]["coordinates"]
            if f["geometry"]["type"] == "MultiPolygon"
            else [f["geometry"]["coordinates"]]
        )
        if 118 < p[0][0][0] < 122.3 and 21.7 < p[0][0][1] < 26.6
    ]
    pts = [xy for p in polygons for xy in p[0]]
    if name in boxes:
        l, t, w, h = boxes[name]
        x, y = min(a[0] for a in pts), max(a[1] for a in pts)
        scale = min(w / (max(a[0] for a in pts) - x), h / (y - min(a[1] for a in pts)))
    else:
        x, y, scale, l, t = 119.9, 25.33, 123, 106, 9
    path = ""
    for poly in polygons:
        for ring in poly:
            line = reduce(
                [
                    (
                        round(l + (a - x) * scale * 0.92, 1),
                        round(t + (y - b) * scale, 1),
                    )
                    for a, b, *_ in ring
                ],
                0.32 if name in boxes else 0.57,
            )
            if len(line) > 3:
                path += "M" + " ".join(f"{a},{b}" for a, b in line[:-1]) + "Z"
    require(path, name)
    paths[name] = path
dump(out / "map.json", [paths[n] for n in REGIONS[1:]])
