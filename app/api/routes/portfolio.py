"""fabiohcsouza.dev: its pages. Each `router.add` is a route, a sitemap entry and, with `menu`, a menu link."""

from fastapi import Depends, HTTPException, Request
from fastapi.responses import RedirectResponse

from ...content import Content
from ...core import i18n
from ...core.i18n import N_
from ..deps import ContentDep, SettingsDep, maintenance, render_page
from ..pages import Pages

router = Pages("portfolio", dependencies=[Depends(maintenance)])


def _project(c: Content, slug: str) -> dict:
    if (project := c.project_page(slug)) is None:
        raise HTTPException(404)
    return {"project": project}


def project_page(request: Request, slug: str, c: ContentDep):
    """A project's page; an old slug (`aliases` in its front matter) moves to the current one."""
    if c.project_page(slug) is None and (now := next((p for p in c.project_pages if slug in p.aliases), None)):
        return RedirectResponse(f"{i18n.prefix(request.state.lang)}/projects/{now.slug}", 301)
    return render_page(request, "portfolio/project.html", nav="/projects", **_project(c, slug))


def labs_moved(request: Request, c: ContentDep, settings: SettingsDep, slug: str = ""):
    """The tools moved to the blog as the series `labs`: /labs goes to the series post, /labs/<slug> to the post that
    shows the tool, once the post is published and the blog is linked (404 before)."""
    if not settings.blog or (post := c.blog.tool(slug) if slug else c.blog.by_slug.get("labs")) is None:
        raise HTTPException(404)
    return RedirectResponse(f"{settings.blog_url}{i18n.prefix(request.state.lang)}/posts/{post.slug}", 301)


def contact_page(request: Request, sent: bool = False):
    return render_page(request, "portfolio/contact.html", sent=sent)


class Moved:
    """A permanent redirect: the Portuguese names of the pages lead to the pages in Portuguese."""

    def __init__(self, to: str):
        self.to = to

    def __call__(self) -> RedirectResponse:
        return RedirectResponse(self.to, 301)


router.add("/", "portfolio/home.html", menu=N_("Home"))
router.add("/projects", "portfolio/projects.html", menu=N_("Projects"))
router.add("/projects/{slug}", "portfolio/project.html", endpoint=project_page, nav="/projects", context=_project,
           each=lambda c: [{"slug": p.slug} for p in c.project_pages],
           lastmod=lambda c, slug: c.project_page(slug).updated)
router.link(N_("Blog"), "/", site="blog", footer=False)  # shown only with BLOG=true (Page.shows)
router.add("/about", "portfolio/about.html", menu=N_("About"))
router.add("/privacy", "portfolio/privacy.html", menu=N_("Privacy"), header=False)
router.add("/contact", "portfolio/contact.html", endpoint=contact_page, menu=N_("Contact"))

for old, new in {"/projetos": "/projects", "/sobre": "/about", "/servicos": "/contact", "/contato": "/contact"}.items():
    router.add_api_route(old, Moved("/pt" + new), methods=["GET"], include_in_schema=False)
router.add_api_route("/services", Moved("/contact"), methods=["GET"], include_in_schema=False)  # the page is gone
for old in ("/labs", "/labs/{slug}"):
    router.add_api_route(old, labs_moved, methods=["GET"], include_in_schema=False)
