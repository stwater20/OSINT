"""Recheck Taiwan reports independently, without asserting anything about unrelated feeds."""

import json
import sys
import indicators as src

GROUPS = [
    (src.inventory, ("low-power", "unsold")),
    (
        src.social,
        ("social-existing", "social-finished", "social-building", "social-planned"),
    ),
    (lambda: src.housing_table(1060, "house"), ("house-price",)),
    (lambda: src.housing_table(1050, "house5"), ("mortgage", "affordability")),
    (src.traffic, ("crashes", "road-deaths", "injuries")),
    (src.awards, ("awards-",)),
    (src.deeds, ("deeds-",)),
]


def retry(all_sources=False):
    status_file = src.out / "status.json"
    previous = json.loads(status_file.read_text())
    pending = set(previous["failed"])
    if not all_sources and previous["date"] != str(src.today):
        print("No full check today. Leave the previous report intact.")
        return
    targets = set()
    for fn, slugs in GROUPS:
        if all_sources or any(
            k.startswith(tuple("tw-" + s for s in slugs)) for k in pending
        ):
            targets.update(
                f.stem
                for f in src.out.glob("tw-*.json")
                if f.stem.startswith(tuple("tw-" + s for s in slugs))
            )
            src.group(slugs[0], fn)
    src.record_attempts(targets, set(src.counts), src.channel(), str(src.today))
    print("Revalidated", len(src.counts), "indicators.", "Unavailable:", src.errors)
    src.dump(src.out / "changes.json", src.history)
    if previous["date"] == str(src.today):
        previous["failed"] = sorted(pending - set(src.counts))
        src.dump(status_file, previous)
    if src.errors and all_sources:
        sys.exit(1)


if __name__ == "__main__":
    retry("--all" in sys.argv)
