"""The browser tools: each one is shown by a post (`tool:`, in both languages) with its form and its script, a draft
tool post stays out of sight in production, the old /labs addresses follow the posts, and the logic of each script
passes its own tests (tests/js/, run by Node's test runner: the scripts export their functions for it)."""

import shutil
import subprocess  # noqa: S404 — runs `node --test` on this repository's own tests
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from app import content
from app.content.posts import TOOLS
from app.core.config import STATIC
from app.main import create_app

from .conftest import B_ORIGIN, P_ORIGIN, make_settings

SLUGS = sorted(f.stem for f in TOOLS.glob("*.html"))
POSTS = {p.tool: p for p in content.get(make_settings(), drafts=True).blog.by_slug.values() if p.tool}
JS_TESTS = Path(__file__).parent / "js"


@pytest.mark.parametrize("slug", SLUGS)
def test_each_tool_has_a_post_that_shows_its_form_and_loads_its_script(blog, slug):
    post = POSTS.get(slug)
    assert post and post.translated("pt"), "each tool is shown by a post with `tool:`, in English and Portuguese"
    for lang in ("", "/pt"):
        html = blog.get(f"{lang}/posts/{post.slug}").text
        assert f'data-lab="{slug}"' in html and f"/assets/js/labs/{slug}.js" in html
        assert "/assets/css/labs/kit.css" in html and "<noscript>" in html
    assert (JS_TESTS / f"{slug}.test.js").is_file(), "each tool tests its logic in tests/js/<slug>.test.js"


def test_a_post_without_a_tool_loads_no_tool_files(blog):
    assert "/assets/js/labs/" not in blog.get("/posts/link-or-button").text


def test_every_labs_file_belongs_to_a_tool():
    assert {f.stem for f in (STATIC / "assets" / "js" / "labs").glob("*.js")} == set(SLUGS)
    assert {f.stem for f in (STATIC / "assets" / "css" / "labs").glob("*.css")} <= set(SLUGS) | {"kit"}


def test_a_page_only_carries_the_strings_of_its_own_scripts():
    from app.core import i18n

    assert "Sending…" in i18n.js_dict("pt") and i18n.js_dict("pt", ("labs/nope",)) == i18n.js_dict("pt")


def test_old_labs_addresses_lead_to_the_posts(portfolio):
    r = portfolio.get("/pt/labs", follow_redirects=False)
    assert r.status_code == 301 and r.headers["location"] == f"{B_ORIGIN}/pt/posts/sip-tools"
    r = portfolio.get("/labs/sip-flow", follow_redirects=False)
    assert r.status_code == 301 and r.headers["location"] == f"{B_ORIGIN}/posts/{POSTS['sip-flow'].slug}"
    assert portfolio.get("/labs/nope").status_code == 404
    assert "/posts/sip-flow" in portfolio.get("/projects/sonare").text  # its `labs:` list
    for path in ("/", "/sitemap.xml"):  # no Labs pages on the portfolio any more
        assert f"{P_ORIGIN}/labs" not in portfolio.get(path).text and 'href="/labs' not in portfolio.get(path).text


def test_draft_tool_posts_stay_out_of_sight_in_production(settings, tmp_path):
    root = tmp_path / "content"  # the site's content with the series as drafts
    shutil.copytree(settings.content_dir, root)
    for f in (root / "posts" / "sip-tools").rglob("*.md"):
        f.write_text(f.read_text("utf-8").replace("\nstatus: published\n", "\nstatus: draft\n", 1), "utf-8")
    app = create_app(settings.model_copy(update={"environment": "production", "content_dir": root}))
    blog, portfolio = (TestClient(app, base_url=o.replace("http", "https")) for o in (B_ORIGIN, P_ORIGIN))
    slug = POSTS["sip-flow"].slug
    assert blog.get(f"/posts/{slug}").status_code == 404 and blog.get("/posts/sip-tools").status_code == 404
    for path in ("/posts", "/category/voice", "/rss.xml", "/atom.xml", "/sitemap.xml"):
        assert f"/posts/{slug}" not in blog.get(path).text, path
    assert portfolio.get("/labs", follow_redirects=False).status_code == 404
    assert portfolio.get("/labs/sip-flow", follow_redirects=False).status_code == 404
    assert "/posts/sip-flow" not in portfolio.get("/projects/sonare").text  # its `labs:` list shows published posts only


@pytest.mark.skipif(shutil.which("node") is None, reason="Node.js is not installed")
def test_the_logic_of_the_tools():
    files = sorted(map(str, JS_TESTS.glob("*.test.js")))
    if not files:
        pytest.skip("no tools yet")
    node = shutil.which("node") or "node"
    run = subprocess.run([node, "--test", *files], capture_output=True, text=True, timeout=120, check=False)  # noqa: S603
    assert run.returncode == 0, run.stdout[-4000:] + run.stderr[-2000:]
