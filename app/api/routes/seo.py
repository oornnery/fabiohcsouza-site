"""robots.txt, sitemap.xml (with hreflang alternates and the images of projects and posts), security.txt, the share
images (/og.png and /og/<kind>/<slug>.png), the icons and /media (the images in each content folder's assets/): the same
routes on every site. The blog adds rss.xml and atom.xml (`feed`)."""

import re
from datetime import UTC, datetime, time, timedelta
from email.utils import format_datetime
from html import escape  # writing XML only: & < > " ' escaped
from pathlib import Path

from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import FileResponse, PlainTextResponse, Response

from ...content import Content, posts, projects
from ...core import i18n
from ...core.config import DOMAINS, STATIC, Settings
from ...utils import markdown, og
from ...utils.schema import TAGLINE
from ..deps import ContentDep, SettingsDep
from ..pages import Pages

router = APIRouter()
feed = APIRouter()  # the blog only

DAY = {"Cache-Control": "public, max-age=86400"}  # fixed URLs (no ?v=): crawlers and browsers ask for them by name


def security_txt(settings: Settings, site: str, email: str) -> str:
    """RFC 9116. Expires must be under a year away: computed on each request."""
    expires = (datetime.now(UTC) + timedelta(days=180)).strftime("%Y-%m-%dT00:00:00Z")
    return (f"Contact: mailto:{email}\nExpires: {expires}\nPreferred-Languages: en, pt\n"
            f"Canonical: {settings.site_url(site)}/.well-known/security.txt\n")


def robots(settings: Settings, site: str) -> str:
    return f"User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: {settings.site_url(site)}/sitemap.xml\n"


def _images(settings: Settings, site: str, c: Content, template: str, params: dict) -> str:
    """<image:image> of a project's cover or a post's own share image (Google's image sitemap extension)."""
    match template:
        case "portfolio/project.html" if (w := c.project_page(params["slug"])) and w.cover:
            src = w.cover.src
        case "blog/post.html" if (post := c.blog.by_slug.get(params["slug"])) and post.image:
            src = post.image
        case _:
            return ""
    return f"<image:image><image:loc>{escape(settings.site_url(site) + src)}</image:loc></image:image>"


def sitemap(settings: Settings, pages: Pages, c: Content, langs: tuple[str, ...] = i18n.LANGS) -> str:
    base = settings.site_url(pages.site)
    rows = []
    for page, path, params in pages.urls(c):
        if not page.sitemap or (page.flag and not getattr(settings, page.flag)):
            continue
        have = [lang for lang in langs if not page.langs or lang in page.langs(c, **params)]  # a post's own languages
        day = page.lastmod(c, **params) if page.lastmod else None
        mod = f"<lastmod>{day.isoformat()}</lastmod>" if day else ""
        alts = "".join(f'<xhtml:link rel="alternate" hreflang="{i18n.HTML_LANG[a]}" href="{escape(base + i18n.prefix(a) + path)}"/>'
                       for a in have if len(have) > 1)
        img = _images(settings, pages.site, c, page.template, params)
        rows.extend(f"<url><loc>{escape(base + i18n.prefix(lang) + path)}</loc>{mod}{alts}{img}</url>" for lang in have)
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" '
        'xmlns:xhtml="http://www.w3.org/1999/xhtml" '
        'xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + "\n".join(rows) + "\n</urlset>\n"
    )


def _site(request: Request) -> str:
    return request.app.state.site


@router.get("/robots.txt")
def robots_txt(request: Request, settings: SettingsDep):
    return PlainTextResponse(robots(settings, _site(request)))


@router.get("/.well-known/security.txt")
def security_txt_route(request: Request, settings: SettingsDep, c: ContentDep):
    return PlainTextResponse(security_txt(settings, _site(request), c.site["email"]))


@router.get("/sitemap.xml")
def sitemap_xml(request: Request, settings: SettingsDep, c: ContentDep):
    return Response(sitemap(settings, request.app.state.pages, c), media_type="application/xml")


def _png(request: Request, card: tuple[bytes, str]) -> Response:
    """A share image: cached for a day, with an ETag (an unchanged card is a 304)."""
    data, etag = card
    headers = {**DAY, "ETag": etag}
    if etag in request.headers.get("if-none-match", ""):
        return Response(status_code=304, headers=headers)
    return Response(data, media_type="image/png", headers=headers)


@router.get("/og.png")
def og_site(request: Request, c: ContentDep):
    """The site's own card: the name and what I do (the blog: its name and tagline), in the request's language."""
    site, lang = _site(request), request.state.lang
    title, summary, label = ((c.site["name"], c.site["intro"][lang], c.site["role"][lang]) if site == "portfolio"
                             else ("Blog", i18n.t(TAGLINE, lang), c.site["name"]))
    return _png(request, og.card(title, summary, label, DOMAINS[site]))


OG_SITE = {"projects": "portfolio", "posts": "blog"}  # kind -> the site that has them


def _cover(settings: Settings, slug: str, w: projects.Project) -> tuple[str, float]:
    """The file of a project's cover (content/projects/<slug>/assets/<name>) and its mtime, or none."""
    if not w.cover:
        return "", 0
    folder = (settings.content_dir / "projects" / slug / "assets").resolve()
    file = (folder / Path(w.cover.src).name).resolve()
    return (str(file), file.stat().st_mtime) if file.is_relative_to(folder) and file.is_file() else ("", 0)


def card_text(kind: str, slug: str, lang: str, c: Content) -> tuple[str, str, str] | None:
    """(title, summary, label) of a project or post, in `lang`; none when it does not exist."""
    t = i18n.t
    if kind == "projects" and (w := c.project_page(slug)):
        return w.title(lang), w.desc[lang], f"{t('Project', lang)} · {t(projects.CATEGORIES[w.category], lang)}"
    if kind == "posts" and (post := c.blog.by_slug.get(slug)):
        v = post.v(lang)
        return v.title, v.summary, f"{t('Post', lang)} · {t(posts.CATEGORIES[post.category], lang)}" if post.category else t("Post", lang)
    return None


@router.get("/og/{kind}/{slug}.png")
def og_card(request: Request, kind: str, slug: str, settings: SettingsDep, c: ContentDep):
    """The share image of a project or post (1200×630). Nothing of a draft in production: the content
    is loaded without drafts there."""
    site, lang = _site(request), request.state.lang
    if OG_SITE.get(kind) != site or not NAME.match(slug) or (text := card_text(kind, slug, lang, c)) is None:
        raise HTTPException(404)
    cover, mtime = _cover(settings, slug, w) if kind == "projects" and (w := c.project_page(slug)) else ("", 0)
    return _png(request, og.card(*text, DOMAINS[site], cover, mtime))


@router.get("/favicon.ico")
def favicon():
    return FileResponse(STATIC / "assets" / "img" / "favicon.svg", media_type="image/svg+xml", headers=DAY)


@router.get("/apple-touch-icon.png")
def touch_icon():  # iOS asks for this path when the site goes to the home screen (it ignores SVG icons)
    return FileResponse(STATIC / "assets" / "img" / "touch-icon.png", media_type="image/png", headers=DAY)


NAME = re.compile(r"^[\w-][\w.-]*$")
MEDIA = ("pages", "posts", "projects")


@router.get("/media/{kind}/{slug}/{name}")
def media(kind: str, slug: str, name: str, settings: SettingsDep, c: ContentDep):
    """An image from a page, post or project's assets folder. Images only, nothing outside that
    folder, and nothing of a draft post in production."""
    if kind not in MEDIA or not (NAME.match(slug) and NAME.match(name)):
        raise HTTPException(404)
    item = settings.content_dir / kind / slug
    if kind == "posts":
        if (post := c.blog.by_slug.get(slug)) is None:
            raise HTTPException(404)
        item = post.folder
    folder = (item / "assets").resolve()
    file = (folder / name).resolve()
    if not (file.is_relative_to(folder) and file.suffix.lower() in markdown.IMAGES and file.is_file()):
        raise HTTPException(404)
    return FileResponse(file, headers=DAY)


def _url(settings: Settings, p: posts.Post, lang: str) -> str:
    return f"{settings.blog_url}{i18n.prefix(lang if p.translated(lang) else p.source)}/posts/{p.slug}"


def _categories(p: posts.Post, lang: str) -> list[str]:
    """The post's category (translated) and its tags."""
    return [*([i18n.t(posts.CATEGORIES[p.category], lang)] if p.category else []), *p.tags]


def _noon(day) -> datetime:  # noqa: ANN001 — a date; posts have a day, not a time
    return datetime.combine(day, time(12), UTC)


def rss(settings: Settings, c: Content, lang: str = "en", limit: int = 30) -> str:
    posts_ = c.blog.posts
    base = settings.blog_url + i18n.prefix(lang)
    items = []
    for p in posts_[:limit]:
        v, url = p.v(lang), _url(settings, p, lang)
        cats = "".join(f"<category>{escape(t)}</category>" for t in _categories(p, lang))
        items.append(
            f"<item><title>{escape(v.title)}</title><link>{escape(url)}</link>"
            f'<guid isPermaLink="true">{escape(url)}</guid><pubDate>{format_datetime(_noon(p.created))}</pubDate>'
            f"<description>{escape(v.summary)}</description>"
            f"<content:encoded>{escape(v.html)}</content:encoded>{cats}</item>"  # the whole post: readers stay in the feed
        )
    title = f"Blog · {c.site['name']}"
    newest = max((p.updated for p in posts_), default=None)
    built = f"<lastBuildDate>{format_datetime(_noon(newest))}</lastBuildDate>" if newest else ""
    return (
        '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" '
        'xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>'
        f"<title>{escape(title)}</title><link>{escape(base)}/</link>"
        f"<description>{escape(i18n.t(TAGLINE, lang))}</description>"
        f"<language>{i18n.HTML_LANG[lang].lower()}</language>{built}"
        f'<atom:link href="{escape(base)}/rss.xml" rel="self" type="application/rss+xml"/>' + "".join(items) + "</channel></rss>\n"
    )


def atom(settings: Settings, c: Content, lang: str = "en", limit: int = 30) -> str:
    """The same posts as `rss`, as Atom 1.0 (RFC 4287)."""
    posts_ = c.blog.posts
    base = settings.blog_url + i18n.prefix(lang)
    stamp = "%Y-%m-%dT%H:%M:%SZ"
    entries = []
    for p in posts_[:limit]:
        v, url = p.v(lang), _url(settings, p, lang)
        cats = "".join(f'<category term="{escape(t)}"/>' for t in _categories(p, lang))
        entries.append(
            f"<entry><id>{escape(url)}</id><title>{escape(v.title)}</title>"
            f'<link rel="alternate" type="text/html" href="{escape(url)}"/>'
            f"<published>{_noon(p.created).strftime(stamp)}</published><updated>{_noon(p.updated).strftime(stamp)}</updated>"
            f"<summary>{escape(v.summary)}</summary><content type=\"html\">{escape(v.html)}</content>{cats}</entry>"
        )
    newest = max((p.updated for p in posts_), default=None)
    updated = (_noon(newest) if newest else datetime.now(UTC)).strftime(stamp)
    name = escape(c.site["name"])
    title = f"Blog · {c.site['name']}"
    return (
        f'<?xml version="1.0" encoding="UTF-8"?>\n<feed xmlns="http://www.w3.org/2005/Atom" xml:lang="{i18n.HTML_LANG[lang]}">'
        f"<id>{escape(base)}/</id><title>{escape(title)}</title>"
        f"<subtitle>{escape(i18n.t(TAGLINE, lang))}</subtitle><updated>{updated}</updated>"
        f'<link rel="self" type="application/atom+xml" href="{escape(base)}/atom.xml"/>'
        f'<link rel="alternate" type="text/html" href="{escape(base)}/"/>'
        f"<author><name>{name}</name><uri>{escape(settings.portfolio_url)}</uri></author>" + "".join(entries) + "</feed>\n"
    )


@feed.get("/rss.xml")
def rss_xml(request: Request, settings: SettingsDep, c: ContentDep):
    return Response(rss(settings, c, request.state.lang), media_type="application/xml")  # browsers download rss+xml; this opens in a tab


@feed.get("/atom.xml")
def atom_xml(request: Request, settings: SettingsDep, c: ContentDep):
    return Response(atom(settings, c, request.state.lang), media_type="application/xml")
