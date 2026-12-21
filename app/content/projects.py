"""content/projects/<slug>/: the projects on the portfolio, each with its own page at /projects/<slug>.

    <slug>/<slug>.md      in English (the default): front matter + the page's text
    <slug>/<slug>.pt.md   in Portuguese (optional): title, summary + the page's text
    <slug>/assets/        its images, written as ![alt](assets/x.png)

Front matter: title, summary (the short description, in lists), kind (work | open_source), category, updated (the date
of the last commit: `python -m app projects-dates`), year, tags, state, the links (repo, site, docs, pypi, demo, post),
cover + cover_alt and gallery (images in assets/), featured + priority (the home), labs (the browser tools it relates
to: their posts are linked while published) and aliases (old slugs, redirected here). docs/content.md has the whole list.
Order: by `priority` (lower first), then last updated, then name."""

import datetime as dt
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

import frontmatter
from pydantic import BaseModel, ConfigDict, Field

from ..core.i18n import LANGS, N_
from ..utils import markdown
from ..utils.markdown import SLUG, Picture, Translation, picture, tag

# category -> its English label (translated where shown); the order of the Projects page
CATEGORIES = {
    "voip": N_("VoIP & Telecom"),
    "networks": N_("Networks & Infrastructure"),
    "software": N_("Software & Applications"),
    "libraries": N_("Libraries & Tools"),
    "web": N_("Web"),
    "ai": N_("AI & Automation"),
}
STATES = {"active": N_("In development"), "stable": N_("Stable"), "experimental": N_("Experimental"), "archived": N_("Archived")}
LINKS = ("site", "demo", "docs", "repo", "pypi", "post")  # the order they are shown in


@dataclass
class Project:
    name: str  # English title
    desc: dict[str, str]
    tags: list[str]
    links: dict[str, str]
    year: int | None = None
    kind: Literal["open_source", "work"] = "open_source"
    titles: dict[str, str] = field(default_factory=dict)
    slug: str | None = None  # its page, /projects/<slug> (None: a blog post with `type: project`, which links to the post)
    updated: dt.date | None = None
    html: dict[str, str] = field(default_factory=dict)  # lang -> the page's text
    category: str = "software"  # a key of CATEGORIES
    state: str | None = None  # a key of STATES
    featured: bool = False  # shown on the home
    priority: int = 100  # lower comes first
    cover: Picture | None = None  # with one, lists show the project as a visual card
    gallery: list[Picture] = field(default_factory=list)  # screenshots shown on its page, zoomable
    labs: list[str] = field(default_factory=list)  # the browser tools it relates to (posts with `tool:`)
    aliases: list[str] = field(default_factory=list)  # old slugs: /projects/<alias> redirects to this page

    def title(self, lang: str) -> str:
        return self.titles.get(lang) or self.name


class Shot(BaseModel):
    """An image of the gallery: a file in assets/ and its alt text."""

    model_config = ConfigDict(extra="forbid", frozen=True)
    image: str
    alt: str = Field(min_length=1, max_length=300)


class ProjectText(Translation):
    """What <slug>.pt.md may translate besides title and summary: the alt texts (same images, same order)."""

    cover_alt: str = ""
    gallery: list[Shot] = []


class ProjectFront(ProjectText):
    title: str = Field(min_length=1, max_length=120)
    kind: Literal["open_source", "work"] = "open_source"
    category: Literal["voip", "networks", "software", "libraries", "web", "ai"] = "software"
    state: Literal["active", "stable", "experimental", "archived"] | None = None
    year: int | None = None
    updated: dt.date | None = None
    status: Literal["published", "draft"] = "published"
    tags: list[str] = []
    featured: bool = False
    priority: int = 100
    cover: str | None = None  # assets/<file>
    repo: str | None = None
    site: str | None = None
    docs: str | None = None
    pypi: str | None = None
    demo: str | None = None
    post: str | None = None
    labs: list[str] = []
    aliases: list[str] = []


def newest(projects: list[Project]) -> list[Project]:
    """By priority, then last updated first; projects without a date after the others."""
    return sorted(projects, key=lambda p: (p.priority, p.updated is None, -(p.updated or dt.date.min).toordinal(), p.name.lower()))


def _picture(folder: Path, image: str, alt: dict[str, str]) -> Picture:
    if (pic := picture(folder, "projects", image, alt)) is None:
        raise ValueError(f"{folder}: image {image!r} is not a file in the project's assets/")
    return pic


def _render(body: str, folder: Path) -> str:
    return markdown.render(body, markdown.media(folder, "projects")).html if body.strip() else ""


def _read(folder: Path, include_drafts: bool) -> Project | None:
    slug = folder.name
    if not SLUG.match(slug):
        raise ValueError(f"{folder}: bad folder name (use a-z, 0-9 and -)")
    doc = frontmatter.loads((folder / f"{slug}.md").read_text(encoding="utf-8"))
    front = ProjectFront.model_validate(doc.metadata)
    if front.status != "published" and not include_drafts:
        return None
    body = _render(doc.content, folder)
    titles, desc, html = dict.fromkeys(LANGS, front.title), dict.fromkeys(LANGS, front.summary), dict.fromkeys(LANGS, body)
    cover_alt = dict.fromkeys(LANGS, front.cover_alt or front.title)
    shot_alt = [dict.fromkeys(LANGS, shot.alt) for shot in front.gallery]
    pt = folder / f"{slug}.pt.md"
    if pt.exists():  # the Portuguese version; what it leaves out stays in English
        pt_doc = frontmatter.loads(pt.read_text(encoding="utf-8"))
        tr = ProjectText.model_validate(pt_doc.metadata)
        titles["pt"], desc["pt"] = tr.title, tr.summary or front.summary
        html["pt"] = _render(pt_doc.content, folder) or html["pt"]
        cover_alt["pt"] = tr.cover_alt or cover_alt["pt"]
        if [shot.image for shot in tr.gallery] not in ([], [shot.image for shot in front.gallery]):
            raise ValueError(f"{pt}: gallery must list the same images as {slug}.md, in the same order")
        for alt, shot in zip(shot_alt, tr.gallery, strict=False):
            alt["pt"] = shot.alt
    links = {k: v for k in LINKS if (v := getattr(front, k))}
    return Project(
        name=front.title, desc=desc, tags=[tag(t) for t in front.tags], links=links, year=front.year, kind=front.kind,
        titles=titles, slug=slug, updated=front.updated, html=html, category=front.category, state=front.state,
        featured=front.featured, priority=front.priority, labs=front.labs, aliases=front.aliases,
        cover=_picture(folder, front.cover, cover_alt) if front.cover else None,
        gallery=[_picture(folder, shot.image, alt) for shot, alt in zip(front.gallery, shot_alt, strict=True)],
    )


def folders(root: Path) -> list[Path]:
    return sorted(p for p in (root / "projects").iterdir() if p.is_dir())


def load(root: Path, include_drafts: bool = False) -> list[Project]:
    """Every project, newest first. A draft shows only in development."""
    return newest([p for folder in folders(root) if (p := _read(folder, include_drafts))])


# ---- the `updated` date (python -m app projects-dates)

GITHUB = re.compile(r"^repo:\s*https://github\.com/([\w.-]+/[\w.-]+?)/?\s*$", re.M)


def set_updated(text: str, day: str) -> str:
    """`text` (a project's .md) with `updated: <day>` in its front matter, replaced or added."""
    head, sep, body = text.removeprefix("---\n").partition("\n---\n")
    lines = [line for line in head.split("\n") if not line.startswith("updated:")]
    return "---\n" + "\n".join([*lines, f"updated: {day}"]) + sep + body
