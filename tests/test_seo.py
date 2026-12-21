"""SEO: share images, structured data, feeds, sitemaps, and an audit of every registered page of both sites."""

import io
import json
import re
import xml.etree.ElementTree as ET
from html.parser import HTMLParser

import pytest
from PIL import Image

from app import content
from app.api.routes import blog, portfolio
from app.main import create_app

from .conftest import make_settings

C = content.get(make_settings())


@pytest.fixture
def app(tmp_path):  # the audit crawls the whole site: no page rate limit
    return create_app(make_settings(database_url=f"sqlite:///{tmp_path / 't.sqlite'}", page_limit_per_minute=10**6))
PAGES = {
    "portfolio": [(path, params) for _, path, params in portfolio.router.urls(C)],
    "blog": [(path, params) for _, path, params in blog.router.urls(C)],
}
ALL = [(site, path, lang) for site, pages in PAGES.items() for path, _ in pages for lang in ("", "/pt")]


class Doc(HTMLParser):
    """What the audit reads from a page."""

    def __init__(self, html: str):
        super().__init__()
        self.h, self.imgs, self.links, self.metas, self.ld, self.canonical, self.title, self._in = [], [], [], {}, [], None, "", ""
        self.feed(html)

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag in ("h1", "h2", "h3", "h4"):
            self.h.append(int(tag[1]))
        elif tag == "img":
            self.imgs.append(a)
        elif tag == "a" and (href := a.get("href", "")).startswith("/") and not href.startswith("//"):
            self.links.append(href)
        elif tag == "meta" and (key := a.get("name") or a.get("property")):
            self.metas.setdefault(key, a.get("content", ""))
        elif tag == "link" and a.get("rel") == "canonical":
            self.canonical = a["href"]
        elif tag == "script" and a.get("type") == "application/ld+json":
            self._in = "ld"
            self.ld.append("")
        elif tag == "title":
            self._in = "title"

    def handle_endtag(self, tag):
        self._in = ""

    def handle_data(self, data):
        if self._in == "ld":
            self.ld[-1] += data
        elif self._in == "title":
            self.title += data


def parse(data: bytes) -> ET.Element:
    return ET.fromstring(data)  # noqa: S314 — our own output


def client(site, portfolio, blog):
    return portfolio if site == "portfolio" else blog


@pytest.mark.parametrize(("site", "path", "lang"), ALL)
def test_page_audit(site, path, lang, portfolio, blog):
    r = client(site, portfolio, blog).get(lang + path)
    assert r.status_code == 200
    d = Doc(r.text)
    assert d.h.count(1) == 1, "one h1"
    assert all(b - a <= 1 for a, b in zip(d.h, d.h[1:], strict=False)), f"headings skip a level: {d.h}"
    assert all(i.get("alt") is not None for i in d.imgs), "an <img> without alt"
    assert d.canonical and (d.canonical.endswith(lang + path) or path.startswith("/posts/")), d.canonical
    assert d.metas.get("description") and d.title.strip()
    assert d.metas["og:image"].startswith("http") and d.metas["twitter:image"] == d.metas["og:image"]
    for block in d.ld:  # valid JSON-LD with absolute URLs
        data = json.loads(block)
        assert data["@context"] == "https://schema.org"
        assert "http://" not in block.replace("http://portfolio.localhost", "").replace("http://blog.localhost", "")
    assert d.ld, "every page has structured data"


@pytest.mark.parametrize("site", ["portfolio", "blog"])
def test_titles_and_descriptions_are_unique(site, portfolio, blog):
    c = client(site, portfolio, blog)
    for lang in ("", "/pt"):
        seen: dict[tuple[str, str], str] = {}
        for path, _ in PAGES[site]:
            d = Doc(c.get(lang + path).text)
            key = (d.title, d.metas["description"])
            assert key not in seen, f"{path} repeats {seen.get(key)}"
            seen[key] = path


def test_internal_links_resolve(portfolio, blog):
    for site in ("portfolio", "blog"):
        c, links = client(site, portfolio, blog), {}
        for path, _ in PAGES[site]:
            for lang in ("", "/pt"):
                for href in Doc(c.get(lang + path).text).links:
                    links.setdefault(href.split("#")[0].split("?")[0], lang + path)  # one request per target
        bad = [(src, t) for t, src in links.items() if t and c.get(t, follow_redirects=False).status_code not in (200, 301, 304)]
        assert not bad, bad[:10]


def test_share_images(portfolio, blog):
    slug = next(w.slug for w in C.project_pages if w.cover and w.slug)
    for client_, path in ((portfolio, "/og.png"), (portfolio, f"/pt/og/projects/{slug}.png"),
                          (blog, "/og.png"), (blog, f"/og/posts/{C.blog.posts[0].slug}.png")):
        r = client_.get(path)
        assert r.status_code == 200 and r.headers["content-type"] == "image/png", path
        assert Image.open(io.BytesIO(r.content)).size == (1200, 630)
        assert r.headers["cache-control"] == "public, max-age=86400"
        assert client_.get(path, headers={"If-None-Match": r.headers["etag"]}).status_code == 304
    for bad in ("/og/projects/nope.png", "/og/projects/..%2Fsite.png", "/og/pages/about.png", "/og/posts/x.png"):
        assert portfolio.get(bad).status_code == 404, bad
    assert blog.get("/og/projects/" + slug + ".png").status_code == 404  # projects belong to the portfolio


def test_post_without_image_is_shared_with_its_card(blog):
    html = blog.get(f"/posts/{C.blog.posts[0].slug}").text
    assert f'og:image" content="http://blog.localhost:8000/og/posts/{C.blog.posts[0].slug}.png"' in html


@pytest.mark.parametrize("lang", ["", "/pt"])
def test_feeds_and_sitemaps_are_well_formed(lang, portfolio, blog):
    atom = parse(blog.get(lang + "/atom.xml").content)
    ns = {"a": "http://www.w3.org/2005/Atom"}
    assert atom.tag == "{http://www.w3.org/2005/Atom}feed" and atom.find("a:id", ns) is not None and atom.find("a:updated", ns) is not None
    for e in atom.findall("a:entry", ns):
        assert all(e.find(f"a:{k}", ns) is not None for k in ("id", "title", "published", "updated", "summary", "content"))
        assert e.findall("a:link[@rel='alternate']", ns)
    parse(blog.get(lang + "/rss.xml").content)
    for c in (portfolio, blog):
        urls = parse(c.get("/sitemap.xml").content)
        assert len(urls) > 3


def test_sitemap_has_no_redirects_and_autodiscovery(portfolio, blog):
    sm = portfolio.get("/sitemap.xml").text
    assert not re.search(r"/(sobre|servicos|projetos|contato)</loc>", sm)
    assert "<image:image>" in sm
    html = blog.get("/").text
    assert 'type="application/atom+xml"' in html and 'type="application/rss+xml"' in html
    assert "Sitemap:" in blog.get("/robots.txt").text and "/og/" not in blog.get("/robots.txt").text
