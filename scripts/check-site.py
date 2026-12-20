"""Check SEO metadata, the internal link graph and sitemap from the site root."""

import json
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urljoin, urlsplit
from xml.etree import ElementTree

base = "https://" + Path("CNAME").read_text().strip() + "/"
locations = ElementTree.parse("sitemap.xml").findall(".//{*}loc")
urls = {element.text for element in locations}
assert len(urls) == len(locations), "Duplicate sitemap entry"
assert "Sitemap: " + base + "sitemap.xml" in Path("robots.txt").read_text()


class Audit(HTMLParser):
    def __init__(self, url):
        super().__init__()
        self.url = url
        self.headings = 0
        self.canonical = []
        self.languages = {}
        self.description = []
        self.title = ""
        self.part = None
        self.schemas = []
        self.links = set()

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if tag == "h1":
            self.headings += 1
        if attrs.get("rel") == "alternate" and "hreflang" in attrs:
            self.languages[attrs["hreflang"]] = attrs["href"]
        if attrs.get("rel") == "canonical":
            self.canonical.append(attrs["href"])
        if attrs.get("name") == "description":
            self.description.append(attrs["content"])
        if tag == "title" or attrs.get("type") == "application/ld+json":
            self.part = tag
        for attribute in ("src", "href"):
            if attribute not in attrs:
                continue
            loc = (
                urlsplit(urljoin(self.url, attrs[attribute]))
                ._replace(query="", fragment="")
                .geturl()
            )
            if loc.startswith(base):
                path = loc[len(base) :]
                if path.endswith("/") or not path:
                    path += "index.html"
                assert Path(path).is_file(), (self.url, path)
                if tag == "a" and path.endswith(".html"):
                    self.links.add(loc)

    def handle_data(self, text):
        if self.part == "script":
            self.schemas.append(json.loads(text))
        if self.part == "title":
            self.title += text

    def handle_endtag(self, tag):
        if self.part == tag:
            self.part = None


for locale in ("", "en/"):
    rss = ElementTree.parse(locale + "feed.xml").getroot()
    assert (
        rss.tag == "rss"
        and rss.find("./channel/item/link").text == base + locale + "updates.html"
    )
titles, descriptions, pages = set(), set(), {}
for url in urls:
    assert url.startswith(base) and "#" not in url and "?" not in url, url
    page = Audit(url)
    page.feed(
        Path(url[len(base) :] + ("index.html" if url.endswith("/") else "")).read_text()
    )
    page.close()
    route = url[len(base) :].removeprefix("en/")
    assert page.languages == {"en": base + "en/" + route, "zh-Hant": base + route}, url
    assert set(page.languages.values()) <= urls, url
    assert page.canonical == [url] and page.headings == 1, url
    assert len(page.schemas) == 1 and page.schemas[0]["url"] == url, url
    if route.startswith("data/"):
        series = page.schemas[0]
        assert series["@type"] == "Dataset" and series["isBasedOn"].startswith(
            "https://"
        )
        resource = series["distribution"]["contentUrl"]
        assert resource.startswith(base + "datasets/") and resource.endswith(".json")
        content = json.loads(Path(resource[len(base) :]).read_text())
        assert (
            content["date"] == series["dateModified"]
            and content["url"] == series["isBasedOn"]
        )
    assert page.title and page.title not in titles, url
    assert len(page.description) == 1 and page.description[0], url
    assert page.description[0] not in descriptions, url
    assert page.links <= urls, (url, page.links - urls)
    titles.add(page.title)
    descriptions.update(page.description)
    pages[url] = page.links

seen, queue = set(), [base]
while queue:
    current = queue.pop()
    if current not in seen:
        seen.add(current)
        queue.extend(pages[current] - seen)
assert seen == urls, ("Unreachable pages", urls - seen)
print(len(urls), "pages reachable and validated")
