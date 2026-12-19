"""Review only published catalog URLs. Do not crawl, authenticate or change listings."""
import csv
import ipaddress
import json
import os
import socket
import subprocess
import time
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from datetime import datetime, timezone
from pathlib import Path
from urllib.error import HTTPError
from urllib.parse import urldefrag, urljoin, urlsplit
from urllib.request import HTTPRedirectHandler, Request, build_opener


class ManualRedirect(HTTPRedirectHandler):
    def redirect_request(self, *args):
        return None


def classify(status):
    if 200 <= status < 300:
        return "可連線"
    if status in (404, 410):
        return "疑似失效"
    if status in (401, 403, 405, 429, 451):
        return "存取受限"
    if status >= 500 or status in (408, 425):
        return "暫時異常"
    return "人工複核"


def inspect(url):
    opener = build_opener(ManualRedirect)
    url = urldefrag(url).url
    for hop in range(5):
        u = urlsplit(url)
        if u.scheme != "https" or u.username is not None or u.port not in (None, 443):
            return "", "人工複核", hop
        addresses = socket.getaddrinfo(u.hostname, 443, type=socket.SOCK_STREAM)
        if not all(ipaddress.ip_address(row[4][0]).is_global for row in addresses):
            return "", "人工複核", hop
        for method in ("HEAD", "GET"):
            req = Request(url, method=method, headers={
                "User-Agent": "OSINT-Lab-LinkCheck/1.0 (+https://osint.sectools.tw/)"
            })
            try:
                res = opener.open(req, timeout=7)
            except HTTPError as err:
                res = err
            with res:
                status = res.code
                target = res.headers.get("Location")
            if method == "HEAD" and status in (404, 405, 410, 501):
                time.sleep(1)
                continue
            break
        if status in (301, 302, 303, 307, 308) and target:
            url = urldefrag(urljoin(url, target)).url
            continue
        return status, classify(status), hop
    return "", "轉址過多", 5


def review_host(items):
    rows = []
    for i, item in enumerate(items):
        if i:
            time.sleep(1)
        try:
            code, outcome, hops = inspect(item["url"])
        except Exception as error:
            code, outcome, hops = type(error).__name__, "連線未確認", ""
        rows.append([item["id"], item["url"], code, outcome, hops,
                     datetime.now(timezone.utc).isoformat(timespec="seconds")])
    return rows


def main():
    data = json.loads(subprocess.check_output([
        "node", "--input-type=module", "-e",
        "import {sources} from './catalog.mjs';console.log(JSON.stringify(sources))"
    ]))
    groups = defaultdict(list)
    for item in data:
        groups[urlsplit(item["url"]).hostname].append(item)
    with ThreadPoolExecutor(max_workers=8) as pool:
        rows = [row for batch in pool.map(review_host, groups.values()) for row in batch]
    rows.sort(key=lambda row: (row[3] == "可連線", row[3], row[0]))
    with Path("link-health.csv").open("w", encoding="utf-8-sig", newline="") as file:
        out = csv.writer(file)
        out.writerow(["id", "url", "http_or_error", "outcome", "redirects", "checked_at"])
        out.writerows(rows)
    counts = Counter(row[3] for row in rows)
    summary = ["## 目錄連線檢查", "", f"檢查 {len(rows)} 個公開網址，結果只代表本次 HTTP 回應。", ""]
    summary.extend(f"- {label} {count} 筆" for label, count in counts.items())
    summary.extend(["", "請下載 link-health.csv 複核。存取受限或連線未確認不代表失效。"])
    print("\n".join(summary))
    if "GITHUB_STEP_SUMMARY" in os.environ:
        Path(os.environ["GITHUB_STEP_SUMMARY"]).write_text("\n".join(summary), encoding="utf-8")
    if not counts["可連線"]:
        raise SystemExit("No URL responded successfully. Check runner connectivity.")


if __name__ == "__main__":
    main()
