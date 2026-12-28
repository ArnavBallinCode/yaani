"""Read-only smoke check. Optionally pass a local production server as the first argument."""
import json
import sys
from html.parser import HTMLParser
from urllib.request import urlopen
from xml.etree import ElementTree

ORIGIN = "https://yaani.angarkar.tech"
base = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ORIGIN


def require(ok, message):
    if not ok:
        raise ValueError(message)


def get(path, mime="text/html"):
    with urlopen(base + path, timeout=20) as response:
        require(response.headers.get_content_type() == mime, path + " unexpected content type")
        return response.read().decode("utf-8")


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.links = set()
        self.text = []
        self.script = None
        self.apps = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag in ("link", "a"):
            self.links.add(data.get("href"))
        if tag == "script":
            self.script = data.get("type", "")

    def handle_endtag(self, tag):
        if tag == "script":
            self.script = None

    def handle_data(self, data):
        if self.script == "application/ld+json":
            self.apps.append(json.loads(data))
        elif self.script is None:
            self.text.append(data)


home = Page(get("/"))
require(any(app.get("@type") == "WebApplication" and app.get("name") == "Yaani"
            for app in home.apps), "Missing application metadata")
require(ORIGIN + "/sitemap.xml" in get("/robots.txt", "text/plain"), "Missing sitemap")
guide = get("/llms.txt", "text/plain")
for path in ("/llms.txt", "/evidence.json"):
    require(ORIGIN + path in home.links, "Missing homepage link to " + path)
report = json.loads(get("/evidence.json", "application/json"))
sample = report["sample"]
require(sample["fictional"] is True and sample["currency"] == "INR", "Missing sample label")
require(sample["approved"] - sample["deducted"] == sample["deposited"], "Loan amounts disagree")
require(sample["url"] == ORIGIN + "/demo/agreement" and "/demo/agreement" in home.links,
        "Missing full agreement")
document = Page(get("/demo/agreement"))
require(sample["quote"] in " ".join(document.text) and sample["quote"] in guide,
        "Fee quote differs from agreement")
require(f'{sample["deducted"]:,}' in sample["quote"], "Fee differs from quote")
locations = ElementTree.fromstring(get("/sitemap.xml", "application/xml")).findall(".//{*}loc")
require(locations, "Empty sitemap")
for location in locations:
    url = location.text
    require(url.startswith(ORIGIN + "/") and f"]({url})" in guide, "Unlisted page " + url)
    require("<title>" in get(url[len(ORIGIN):]), "Missing title on " + url)
print(f"Verified {len(locations)} public pages, discovery links, structured data and loan calculation.")
