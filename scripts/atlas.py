"""Build the optional simplified world outline from Natural Earth, public domain."""

import json
from indicators import out, read

url = "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_110m_admin_0_countries.geojson"
shapes = {}
for feature in json.loads(read("world.geojson", url).read_text())["features"]:
    props = feature["properties"]
    code = props["ADM0_A3"]
    code = {"KOS": "XKX", "SDS": "SSD", "PSX": "PSE"}.get(code, code)
    if code == "ATA":
        continue
    g = feature["geometry"]
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    path = "".join(
        "M" + " ".join(f"{(x+180)*3:.1f},{(86-y)*3:.1f}" for x, y in ring) + "Z"
        for poly in polys
        for ring in poly
    )
    shapes[code] = path
(out / "outline.js").write_text(
    "window.worldOutline=" + json.dumps(shapes, separators=(",", ":")) + ";\n"
)
