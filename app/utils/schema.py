"""Structured data (schema.org JSON-LD): the person, the portfolio and the blog. Templates call
`schema.<page>(p, c, …)`; head.html writes the result with the json_ld filter.
Built here, not in Jinja: plain dicts, testable, one place per type. Only facts the site already states: nothing
is invented (no offers, prices, ratings or operating systems)."""

from typing import TYPE_CHECKING

from ..content import Content
from ..content.posts import CATEGORIES
from ..core import i18n
from ..core.i18n import N_

if TYPE_CHECKING:
    from ..content.posts import Post
    from ..content.projects import Project
    from .web import Page  # app.utils.web imports this module (the `schema` template global)

CONTEXT = "https://schema.org"
TAGLINE = N_("Writing on VoIP, networks, automation, development and AI.")  # the blog's (and its feeds')
LANGUAGES = {"python": "Python", "typescript": "TypeScript", "javascript": "JavaScript", "go": "Go", "rust": "Rust", "lua": "Lua",
             "bash": "Bash", "shell": "Shell", "c": "C"}  # a tag that names the language of a project's code


def _me(p: Page) -> str:
    return p.settings.portfolio_url + "/#me"


def _site(p: Page) -> dict:
    return {"@id": f"{p.settings.site_url(p.site)}/#site"}


def _blog(p: Page) -> dict:
    return {"@id": p.settings.blog_url + "/#blog"}


def author(p: Page, c: Content) -> dict:
    return {"@type": "Person", "@id": _me(p), "name": c.site["name"], "url": p.settings.portfolio_url}


def person(p: Page, c: Content) -> dict:
    """The full Person: the home's and the About page's main entity."""
    me, url = c.site, p.settings.portfolio_url
    return {
        **author(p, c), "image": f"{url}/assets/{me['avatar']}", "email": f"mailto:{me['email']}", "jobTitle": me["role"][p.lang],
        "description": me["intro"][p.lang], "worksFor": {"@type": "Organization", "name": me["company"]},
        "address": {"@type": "PostalAddress", "addressLocality": me["city"], "addressCountry": me["country"]},
        "knowsAbout": me["knows_about"], "sameAs": [me["socials"]["github"], me["socials"]["linkedin"]],
    }


def website(p: Page, c: Content) -> dict:
    """The WebSite of the site this page is on."""
    return {"@type": "WebSite", "@id": _site(p)["@id"], "url": p.settings.site_url(p.site), "name": p.domain,
            "inLanguage": list(i18n.HTML_LANG.values()), "publisher": {"@id": _me(p)}}


def crumbs(*items: tuple[str, str]) -> dict:
    """A BreadcrumbList from (name, absolute url) pairs; the last one is the current page."""
    return {"@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "item": url} for i, (name, url) in enumerate(items, 1)]}


def _graph(*nodes: dict) -> dict:
    return {"@context": CONTEXT, "@graph": list(nodes)}


def _page(p: Page, kind: str, name: str, **more) -> dict:
    return {"@type": kind, "name": name, "url": p.canonical(), "inLanguage": p.html_lang, "isPartOf": _site(p), **more}


def _list(items: list[tuple[str, str]]) -> dict:
    """An ItemList of (name, absolute url)."""
    return {"@type": "ItemList", "numberOfItems": len(items), "itemListElement": [
        {"@type": "ListItem", "position": i, "name": name, "url": url} for i, (name, url) in enumerate(items, 1)]}


def _home(p: Page, site: str = "portfolio") -> tuple[str, str]:
    return p.t("Home") if site == "portfolio" else "Blog", p.url("/", site=site, absolute=True)


# ---- the portfolio

def portfolio_home(p: Page, c: Content) -> dict:
    return _graph(person(p, c), website(p, c))


def about(p: Page, c: Content) -> dict:
    return _graph(_page(p, "ProfilePage", p.t("About"), mainEntity=person(p, c)),
                  crumbs(_home(p), (p.t("About"), p.canonical())), website(p, c))


def contact(p: Page, c: Content) -> dict:
    return _graph(_page(p, "ContactPage", p.t("Contact"), mainEntity={**author(p, c), "email": f"mailto:{c.site['email']}"}),
                  crumbs(_home(p), (p.t("Contact"), p.canonical())))


def _projects(p: Page, c: Content) -> list[tuple[str, str]]:
    return [(w.title(p.lang), p.url(f"/projects/{w.slug}", absolute=True)) for w in c.projects if w.slug]


def page(p: Page, c: Content, title: str) -> dict:
    """Any other page of the portfolio (privacy…)."""
    return _graph(_page(p, "WebPage", title, author=author(p, c)), crumbs(_home(p), (title, p.canonical())))


def projects(p: Page, c: Content, title: str) -> dict:
    return _graph(_page(p, "CollectionPage", title, mainEntity=_list(_projects(p, c)), author=author(p, c)),
                  crumbs(_home(p), (title, p.canonical())))


def _kind(w: Project) -> str:
    """The schema.org type of a project: an application, a library (source code) or a case study without code."""
    if w.kind == "work" and not {"repo", "site", "demo"} & w.links.keys():
        return "CreativeWork"
    if w.category in ("software", "web") or {"site", "demo"} & w.links.keys():
        return "SoftwareApplication"
    return "SoftwareSourceCode" if "repo" in w.links else "CreativeWork"


def project(p: Page, c: Content, w: Project) -> dict:
    kind = _kind(w)
    data: dict = {
        "@type": kind, "name": w.title(p.lang), "description": w.desc[p.lang], "url": p.canonical(), "inLanguage": p.html_lang,
        "mainEntityOfPage": p.canonical(), "author": author(p, c), "keywords": ", ".join(w.tags),
    }
    if w.cover:
        data["image"] = p.settings.portfolio_url + w.cover.src
    if w.updated:
        data["dateModified"] = w.updated.isoformat()
    if kind == "SoftwareSourceCode":
        data["codeRepository"] = w.links["repo"]
        if language := next((LANGUAGES[t] for t in w.tags if t in LANGUAGES), None):
            data["programmingLanguage"] = language
    elif kind == "SoftwareApplication":
        if w.category == "web":
            data["applicationCategory"] = "WebApplication"
        if "pypi" in w.links:
            data["downloadUrl"] = w.links["pypi"]
    same = [w.links[k] for k in ("repo", "pypi", "docs") if k in w.links and (kind != "SoftwareSourceCode" or k != "repo")]
    if same:
        data["sameAs"] = same
    trail = crumbs(_home(p), (p.t("Projects"), p.url("/projects", absolute=True)), (w.title(p.lang), p.canonical()))
    return _graph(data, trail)


def services(p: Page, c: Content, title: str) -> dict:
    return _graph(_page(p, "WebPage", title, about={"@id": _me(p)}, author=author(p, c)),
                  crumbs(_home(p), (title, p.canonical())))


# ---- the blog

def blog_home(p: Page, c: Content) -> dict:
    blog = {"@type": "Blog", "@id": _blog(p)["@id"], "name": "Blog", "description": p.t(TAGLINE),
            "url": p.settings.blog_url + i18n.prefix(p.lang) + "/",
            "inLanguage": p.html_lang, "author": author(p, c), "isPartOf": _site(p)}
    return _graph(blog, website(p, c))


def _blog_page(p: Page, name: str, *trail: tuple[str, str]) -> dict:
    return _graph(_page(p, "CollectionPage", name, about=_blog(p)), crumbs(_home(p, "blog"), *trail, (name, p.canonical())))


def posts(p: Page, title: str) -> dict:
    return _graph(_page(p, "CollectionPage", title, about=_blog(p)), crumbs(_home(p, "blog"), (title, p.canonical())))


def tag(p: Page, name: str) -> dict:
    """A page of the posts with one tag (or the list of tags, when `name` is empty)."""
    tags = (p.t("Tags"), p.url("/tags", absolute=True))
    return _blog_page(p, f"#{name}", tags) if name else _blog_page(p, p.t("Tags"))


def post(p: Page, c: Content, post: Post) -> dict:
    v = post.v(p.lang)
    series = post.series
    article = {
        "@type": "BlogPosting", "headline": v.title, "description": v.summary, "url": p.canonical(),
        "datePublished": post.created.isoformat(), "dateModified": post.updated.isoformat(),
        "inLanguage": p.html_lang if post.translated(p.lang) else i18n.HTML_LANG[post.source], "keywords": ", ".join(post.tags),
        "wordCount": v.words, "mainEntityOfPage": p.canonical(), "author": author(p, c), "publisher": {"@id": _me(p)},
        "image": p.og_image(post.image) if post.image else p.og_card("posts", post.slug),
        "isPartOf": [_blog(p)] + ([{"@type": "CreativeWorkSeries", "name": series.v(p.lang).title,
                                    "url": p.url(f"/posts/{series.slug}", absolute=True)}] if series else []),
    }
    if post.category:
        article["articleSection"] = p.t(CATEGORIES[post.category])
    if series and post.order:
        article["position"] = post.order
    if post.tool:  # the tool at the top of the post
        article["hasPart"] = {"@type": "WebApplication", "name": v.title, "applicationCategory": "DeveloperApplication",
                              "browserRequirements": "Requires JavaScript", "isAccessibleForFree": True}
    trail = crumbs(_home(p, "blog"), (p.t("Posts"), p.url("/posts", absolute=True)), (v.title, p.canonical()))
    return _graph(article, trail)

