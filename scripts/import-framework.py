"""Rebuild metadata for reviewed URLs only. Run from repository root with arf.json."""
import hashlib
import json
import sys
from pathlib import Path
from urllib.parse import urlsplit

# lockfale/OSINT-Framework @ 08720d5b594cb7513d7ec81f8e70c400375a85fc
snapshot = Path(sys.argv[1]).read_bytes()
if hashlib.sha256(snapshot).hexdigest() != "95f50882467216d676d348e375e718430bbd06f38e851f34b693dff9f126c6bc":
    sys.exit("Unexpected upstream version. Review the data and taxonomy before updating.")


def key(url):
    u = urlsplit(url)
    return (u.netloc.lower().removeprefix("www.").removesuffix(":443"),
            u.path.rstrip("/"), u.query, u.fragment)


catalog = {}
for filename, offset in [("resources.txt", 0), ("taiwan.txt", 0), ("framework-sources.txt", 1)]:
    for line in Path(filename).read_text().splitlines():
        if not line or line.startswith("#"):
            continue
        uid, _, address = line.split("|")[offset:offset + 3]
        canonical = key("https://" + address)
        if canonical in catalog:
            sys.exit(f"Duplicate destination {uid}")
        catalog[canonical] = uid


def visit(item, path):
    if "children" in item:
        for child in item["children"]:
            visit(child, path + [item["name"]])
        return
    # Official redirects reviewed against the live destination; keep canonical URLs only.
    aliases = {
        "https://familysearch.org/search/": "ref8_10",
        "https://beta.companieshouse.gov.uk/": "companies",
        "https://news.google.com/news/advanced_news_search?": "news",
    }
    uid = aliases.get(item["url"]) or catalog.get(key(item["url"]))
    if not uid:
        return
    entry = matches.setdefault(uid, {"paths": []})
    branch = [chapter, *path[1:]]
    if branch not in entry["paths"]:
        entry["paths"].append(branch)
    fields = ("name", "pricing", "registration", "localInstall", "api")
    # Keep the local, narrower usage descriptions for these messaging and privacy tools.
    if uid not in {"ref1_25", "ref20_10", "ref15_37", "ref30_28", "ref30_29", "ref6_27", "ref26_27", "ref0_16", "ref2_52", "ref2_126"}:
        fields += ("bestFor", "input", "output")
    for field in fields:
        if item.get(field) and field not in entry:
            entry[field] = item[field]


matches = {}
tree = json.loads(Path("framework-tree.json").read_text())
for chapter, node in enumerate(json.loads(snapshot)["children"]):
    if node["name"] != tree["children"][chapter]["name"]:
        sys.exit("Mismatched taxonomy")
    visit(node, [])
Path("framework-meta.json").write_text(json.dumps(matches, ensure_ascii=False, indent=2) + "\n")
print(len(matches), "matched URLs")
