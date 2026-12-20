"""Track per-release availability without treating source revisions as errors."""

from pathlib import Path
import json
from statistics import median
from datetime import datetime, timezone, timedelta
from urllib.parse import urlsplit

root = Path(__file__).resolve().parents[1]
out = root / "datasets"
log = out / "checks.json"
history = json.loads(log.read_text()) if log.exists() else {}
status = json.loads((out / "status.json").read_text())
today = datetime.now(timezone(timedelta(hours=8))).date().isoformat()
assert status["date"] == today, "No current status. Check the import log."
failed = set(status["failed"])
checks = {}
flags = {}
for filename in sorted(out.glob("*-*.json")):
    key = filename.stem
    obj = json.loads(filename.read_text())
    host = urlsplit(obj["url"]).hostname
    count = checks.setdefault(host, [0, 0])
    count[1] += 1
    count[0] += int(key not in failed)
    vals = obj["values"]
    place = next((k for k in ["WLD", "TWN", "全台", "Taipei"] if k in vals), None)
    if not place:
        continue
    nums = list(vals[place].values())[-14:]
    if len(nums) < 9:
        continue
    changes = [b - a for a, b in zip(nums, nums[1:])]
    typical = median(changes[:-1])
    spread = median(abs(n - typical) for n in changes[:-1])
    if spread and abs(changes[-1] - typical) > 6 * spread:
        flags[key] = [place, list(vals[place])[-1], nums[-2], nums[-1]]
history[today] = {"sources": checks, "flags": flags}
log.write_text(
    json.dumps(
        dict(sorted(history.items())[-90:]), ensure_ascii=False, separators=(",", ":")
    )
    + "\n"
)
print(len(checks), "sources,", len(flags), "notable changes")
