"""Read-only smoke check. Optionally pass a local production server as the first argument."""
import json
import sys
from html.parser import HTMLParser
from urllib.request import urlopen
from xml.etree import ElementTree

ORIGIN = "https://yaani.angarkar.tech"
# People share these too, but search engines are asked to leave them out.
DEMOS = ("/demo/loan", "/demo/gym", "/demo/agreement", "/practice")
# WhatsApp shows no picture for a heavier one.
MAX_PICTURE = 600_000
pictures = set()
base = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ORIGIN


def require(ok, message):
    if not ok:
        raise ValueError(message)


def require_preview(path, page):
    """A link sent in a chat needs a title, a line about the page and a picture that loads."""
    for name in ("og:title", "og:description", "og:image"):
        require(page.shared.get(name), "No " + name + " on " + path)
    require("Yaani" in page.shared["og:title"], "The preview of " + path + " doesn't say Yaani")
    picture = page.shared["og:image"].removeprefix(ORIGIN)
    if picture not in pictures:
        with urlopen(base + picture, timeout=20) as response:
            require(response.headers.get_content_maintype() == "image", picture + " is not a picture")
            size = len(response.read())
        require(size < MAX_PICTURE, f"{picture} is too heavy for a chat: {size} bytes")
        pictures.add(picture)


def get(path, mime="text/html"):
    with urlopen(base + path, timeout=20) as response:
        require(response.headers.get_content_type() == mime, path + " unexpected content type")
        return response.read().decode("utf-8")


class Page(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.links = set()
        self.shared = {}
        self.text = []
        self.script = None
        self.apps = []
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        data = dict(attrs)
        if tag in ("link", "a"):
            self.links.add(data.get("href"))
        if tag == "meta" and str(data.get("property", "")).startswith("og:"):
            self.shared[data["property"]] = data.get("content", "")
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
    html = get(url[len(ORIGIN):])
    require("<title>" in html, "Missing title on " + url)
    require_preview(url, Page(html))
for path in DEMOS:
    require_preview(path, Page(get(path)))
print(f"Verified {len(locations)} public pages, discovery links, link previews, structured data and loan calculation.")
