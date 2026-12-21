"""The portfolio: every page in both languages, and the contact form (saved, then e-mailed; kept 2 years)."""

import pytest
from sqlmodel import Session, select

from app import content
from app.api.routes import portfolio as routes
from app.models import Lead

from .conftest import P_ORIGIN, make_settings

# every registered page (app.api.pages): a new page is tested without touching this file
PAGES = [path for _, path, _ in routes.router.urls(content.get(make_settings()))]
GOOD = {"subject": "Hello there", "name": "Ana", "email": "Ana@Example.com", "message": "I have a project for you."}


@pytest.mark.parametrize("lang", ["", "/pt"])
@pytest.mark.parametrize("path", PAGES)
def test_portfolio_pages(portfolio, path, lang):
    r = portfolio.get(lang + path)
    assert r.status_code == 200
    assert '<html lang="pt-BR"' in r.text if lang else '<html lang="en"' in r.text
    assert 'rel="canonical"' in r.text and 'hreflang="pt-BR"' in r.text


def test_contact_is_saved_then_e_mailed(portfolio, engine, monkeypatch):
    from app.utils import mail

    sent = []

    async def fake(settings, to, subject, text, **kw):
        sent.append((to, subject, kw.get("reply_to")))
        raise mail.ProviderError("smtp failed: test")  # the mail server is down: the visitor still gets 201

    monkeypatch.setattr(mail, "send_email", fake)
    r = portfolio.post("/pt/api/contact", json=GOOD, headers={"Origin": P_ORIGIN})
    assert r.status_code == 201 and r.json() == {"ok": True}
    with Session(engine) as s:
        lead = s.exec(select(Lead)).one()
        assert lead.email == "ana@example.com" and lead.lang == "pt"  # saved whatever happens to the e-mail
    assert sent == [("", "Contact: Hello there", "ana@example.com")]  # owner_email is empty in the tests


def test_contact_without_javascript_redirects(portfolio):
    r = portfolio.post("/pt/api/contact", data=GOOD, headers={"Origin": P_ORIGIN}, follow_redirects=False)
    assert r.status_code == 303 and r.headers["location"] == "/pt/contact?sent=1"
    assert "Mensagem recebida." in portfolio.get("/pt/contact?sent=1").text


def test_honeypot_looks_accepted_but_stores_nothing(portfolio, engine):
    r = portfolio.post("/api/contact", json={**GOOD, "website": "http://spam"}, headers={"Origin": P_ORIGIN})
    assert r.status_code == 201
    with Session(engine) as s:
        assert s.exec(select(Lead)).first() is None


def test_lead_e_mail_is_in_english_for_the_owner():
    from app.utils.mail import compose as email

    subject, body = email("lead", lead=Lead(subject="Hi", name="Ana", email="a@x.dev", message="hello there", lang="pt"))
    assert subject == "Contact: Hi" and "Ana <a@x.dev>" in body
    assert email("lead", "pt", lead=Lead(subject="Hi", name="A", email="a@x.dev", message="m"))[0] == "Contact: Hi"


def test_old_contacts_are_deleted_after_two_years(engine):
    from datetime import timedelta

    from app.core.db import now
    from app.crud import purge

    with Session(engine) as s:
        s.add(Lead(**GOOD, created_at=now(timedelta(days=731))))
        s.add(Lead(**{**GOOD, "subject": "Recent"}, created_at=now(timedelta(days=729))))
        s.commit()
    purge(engine, ("portfolio",))
    with Session(engine) as s:
        assert [lead.subject for lead in s.exec(select(Lead))] == ["Recent"]


def test_robots_and_sitemap(portfolio):
    assert "Sitemap: http://portfolio.localhost:8000/sitemap.xml" in portfolio.get("/robots.txt").text
    sitemap = portfolio.get("/sitemap.xml").text
    assert all(f"{path}</loc>" in sitemap for path in PAGES if path != "/") and "/posts/" not in sitemap


def test_no_blog_links_until_blog_is_on(settings):
    from fastapi.testclient import TestClient

    from app.main import create_app

    client = TestClient(create_app(settings.model_copy(update={"blog": False})), base_url=P_ORIGIN)
    for path in ("/", "/projects", "/about", "/contact", "/privacy"):
        assert "blog.localhost" not in client.get(path).text, path
    assert "blog.localhost" in TestClient(create_app(settings), base_url=P_ORIGIN).get("/").text  # BLOG=true


def test_projects_newest_first_with_their_own_page(portfolio):
    from app.content.projects import set_updated

    html = portfolio.get("/projects").text
    assert html.index('id="voip"') < html.index('id="networks"') < html.index('id="libraries"')  # in the order of the categories
    assert html.index("/projects/simple-phone") < html.index("/projects/sipx")  # by priority, then newer commit first
    page = portfolio.get("/pt/projects/lohanapaz")
    assert page.status_code == 200 and "Atualizado em" in page.text and "/media/projects/lohanapaz/" in page.text
    assert portfolio.get("/projects/nope").status_code == 404
    text = "---\ntitle: x\nupdated: 2020-01-01\n---\n\nbody\n"
    assert set_updated(text, "2026-11-21") == "---\ntitle: x\nupdated: 2026-11-21\n---\n\nbody\n"
    assert "updated: 2026-11-21\n---\n" in set_updated("---\ntitle: x\n---\n", "2026-11-21")


def test_catalog_filters_by_category_without_javascript(portfolio):
    from app.content.projects import CATEGORIES

    html = portfolio.get("/projects").text
    used = [key for key in CATEGORIES if f'data-cat-section="{key}"' in html]
    assert used and all(f'href="?c={key}#{key}" data-cat="{key}"' in html for key in used)  # each filter is an anchor
    assert html.count('aria-current="true"') == 1 and 'data-cat=""' in html  # "All" is the current one


def test_cards_for_projects_with_a_cover_rows_for_the_rest(portfolio):
    import re

    html = portfolio.get("/projects").text
    cards = re.findall(r'<li class="card"[^>]*>.*?</li>', html, re.S)
    lohana = next(card for card in cards if "/projects/lohanapaz" in card)
    assert 'src="/media/projects/lohanapaz/' in lohana and 'loading="lazy"' in lohana and 'alt="' in lohana
    assert not any("/projects/ponto" in card for card in cards) and 'href="/projects/ponto"' in html  # no cover: a row
    assert 'fetchpriority="high"' in portfolio.get("/").text  # the first row of the home is not lazy


def test_project_page_shows_cover_and_zoomable_gallery(portfolio):
    html = portfolio.get("/projects/lohanapaz").text
    assert html.count("data-zoom") == 3 and 'class="gallery"' in html  # the cover and two screenshots, plain links without JS
    assert 'target="_blank" rel="noopener noreferrer"' in html  # its site opens in a new tab


def test_old_addresses_redirect(portfolio):
    r = portfolio.get("/pt/projects/ba-manager", follow_redirects=False)
    assert r.status_code == 301 and r.headers["location"] == "/pt/projects/abr-system"
    for old, new in {"/sobre": "/about", "/projetos": "/projects", "/servicos": "/services", "/contato": "/contact"}.items():
        r = portfolio.get(old, follow_redirects=False)
        assert r.status_code == 301 and r.headers["location"] == "/pt" + new


def test_export_then_forget_a_person(engine, settings, capsys):
    import json
    from argparse import Namespace

    from app.__main__ import export, forget
    from app.models import Delivery, Subscriber

    with Session(engine) as s:  # stored as the forms store them: lowercase
        s.add(Lead(**{**GOOD, "email": "ana@example.com"}))
        s.add(Lead(**{**GOOD, "email": "other@x.dev"}))
        s.add(sub := Subscriber(email="ana@example.com", confirmed_at="2026-01-01T00:00:00Z"))
        s.flush()
        s.add(Delivery(slug="a-post", subscriber_id=sub.id or 0))
        s.commit()
    me = Namespace(email=" Ana@Example.com")  # as typed in a request: case and spaces don't matter
    export(settings, me, engine)
    data = json.loads(capsys.readouterr().out)
    assert [x["subject"] for x in data["contact"]] == [GOOD["subject"]] and len(data["newsletter"]) == 1
    assert [x["slug"] for x in data["posts_sent"]] == ["a-post"]
    forget(settings, me, engine)
    assert capsys.readouterr().out == "2 rows removed\n"
    with Session(engine) as s:
        assert [x.email for x in s.exec(select(Lead))] == ["other@x.dev"]
        assert not s.exec(select(Subscriber)).all() and not s.exec(select(Delivery)).all()
