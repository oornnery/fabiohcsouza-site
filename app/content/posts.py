"""content/posts/: the blog's posts, read with the rest of content/ (app.content). One folder per post:

    <slug>/<slug>.md      in English (the default): front matter + body
    <slug>/<slug>.pt.md   in Portuguese. Next to <slug>.md it holds only title, summary, goal + body; alone, the post
                          is written in Portuguese only and this file has the whole front matter
    <series>/<slug>/     folder of a series part, with the same files as a standalone post

Front matter: title, summary, goal, created, updated (the last edit), status (`published` goes live; `draft`, the
default, shows only in development), tags, read, repo,
cover + cover_alt (an image under the title), image (the share image, 1200x630, a file in the folder),
type (`project` also lists it under Projects > Open Source), series + part (this post is part <part> of the post
<series>), category (a key of CATEGORIES), project (the slug of a project it is about), tool (the browser tool
shown at the top of the post: its form app/templates/labs/tools/<tool>.html, its script static/assets/js/labs/<tool>.js
and, when the kit in css/labs/kit.css is not enough, css/labs/<tool>.css), labs (the tools of other posts it uses or
explains: linked while their posts are published).
Images go in the post's folder, next to the .md, and are written by name: ![alt](shot.png)."""

import datetime as dt
from dataclasses import dataclass, field
from pathlib import Path
from typing import Literal

import frontmatter
from pydantic import BaseModel, ConfigDict, Field

from ..core.config import APP, STATIC
from ..core.i18n import LANGS, N_
from ..utils import markdown
from ..utils.markdown import SLUG, Picture, Translation, tag
from .projects import Project

# category -> its English label (translated where shown); the order of the blog's category list
CATEGORIES = {
    "voice": N_("Voice & SIP"),
    "networks": N_("Networks"),
    "automation": N_("Automation"),
    "observability": N_("Observability"),
    "security": N_("Security"),
    "web": N_("Web & Systems"),
    "ai": N_("Artificial Intelligence"),
    "til": N_("TIL"),
}
TOOLS = APP / "templates" / "labs" / "tools"  # <tool>.html: the form of each tool a post can show (`tool:`)
ASSETS = STATIC / "assets"  # js/labs/<tool>.js, its script; css/labs/<tool>.css, its own CSS when it has one


class Front(BaseModel):
    model_config = ConfigDict(extra="ignore", frozen=True)
    title: str = Field(min_length=1, max_length=200)
    created: dt.date
    updated: dt.date | None = None
    status: Literal["published", "draft"] = "draft"
    type: str = "post"
    summary: str = ""
    goal: str = ""
    tags: list[str] = []
    read: int | None = None
    repo: str | None = None
    image: str | None = None  # share image (1200x630) in the post's assets/: `assets/share.png`
    cover: str | None = None  # an image in assets/ shown under the title: `assets/cover.png`
    cover_alt: str = ""  # what it shows (the title when empty); <slug>.pt.md may translate it
    series: str | None = None  # the slug of the post this one is a part of
    part: int = 0  # its position in that series
    project: str | None = None  # the slug of a project (content/projects/) this post is about
    category: Literal["voice", "networks", "automation", "observability", "security", "web", "ai", "til"] | None = None
    tool: str | None = None  # the tool shown at the top of the post (a form in TOOLS)
    labs: list[str] = []  # the tools (of other posts) it uses or explains


@dataclass
class Version:
    title: str
    summary: str
    goal: str
    html: str
    toc: list[tuple[int, str, str]]
    words: int


@dataclass
class Post:
    slug: str
    created: dt.date
    updated: dt.date
    status: str
    type: str
    tags: list[str]
    read: int
    repo: str | None
    versions: dict[str, Version]
    folder: Path
    series: Post | None = field(default=None, repr=False, compare=False)  # the series index this post is a part of
    order: int = 0
    image: str | None = None
    cover: Picture | None = None
    thumbnail: Picture | None = None
    parts: list[Post] = field(default_factory=list)
    source: str = "en"  # the language it was written in
    project: str | None = None
    category: str | None = None  # a key of CATEGORIES
    tool: str | None = None
    tool_css: bool = False  # its tool has css/labs/<tool>.css
    labs: list[str] = field(default_factory=list)

    def v(self, lang: str) -> Version:
        return self.versions.get(lang) or self.versions[self.source]

    def translated(self, lang: str) -> bool:
        return lang in self.versions

    @property
    def published(self) -> bool:
        return self.status == "published"


@dataclass
class Posts:
    posts: list[Post]  # published (or all in dev), newest first, without the `type: project` ones
    project_posts: list[Post]
    by_slug: dict[str, Post]
    tags: list[tuple[str, int]]  # (tag, count), most used first

    def neighbors(self, post: Post) -> dict[str, Post | None]:
        """{"prev": older, "next": newer} around a post in the timeline; none for `type: project` posts.
        A part of a series gets the part before and the part after instead."""
        line = post.series.parts if post.series else self.posts[::-1]
        i = line.index(post) if post in line else -1
        return {"prev": line[i - 1] if i > 0 else None, "next": line[i + 1] if 0 <= i < len(line) - 1 else None}

    def about(self, project: str) -> list[Post]:
        """The posts about a project, newest first."""
        return [p for p in self.posts if p.project == project]

    def tool(self, slug: str) -> Post | None:
        """The post that shows a tool; none while it is a draft in production."""
        return next((p for p in self.posts if p.tool == slug), None)

    def tools(self, slugs: list[str]) -> list[Post]:
        """The posts of these tools (a `labs:` list), leaving out those not reachable."""
        return [p for slug in slugs if (p := self.tool(slug))]

    def in_category(self, category: str) -> list[Post]:
        """The posts of a category, newest first."""
        return [p for p in self.posts if p.category == category]

    def categories(self) -> list[tuple[str, int]]:
        """(category, count) of the categories that have posts, in the order of CATEGORIES."""
        return [(k, n) for k in CATEGORIES if (n := len(self.in_category(k)))]

    def related(self, post: Post, limit: int = 3) -> list[Post]:
        """Up to `limit` posts to read next: the most tags in common first, then the same category, then the newest.
        A post needs a tag or the category in common; the post itself and its series (the series navigation
        covers it) are never related."""
        series = [post.series, *post.series.parts] if post.series else []
        own = {x.slug for x in [post, *post.parts, *series]}
        best = []
        for p in self.posts:
            n, same = len(set(post.tags) & set(p.tags)), bool(post.category) and p.category == post.category
            if p.slug not in own and (n or same):
                best.append((n, same, p))
        best.sort(key=lambda t: (t[0], t[1], t[2].created, t[2].slug), reverse=True)
        return [p for _, _, p in best[:limit]]

    def years(self) -> dict[int, list[Post]]:
        out: dict[int, list[Post]] = {}
        for p in self.posts:
            out.setdefault(p.created.year, []).append(p)
        return out


def _version(front: Front | Translation, body: str, folder: Path) -> Version:
    r = markdown.render(body, markdown.media(folder, "posts"))
    return Version(front.title, front.summary, front.goal, r.html, r.toc, r.words)


def load(root: Path, include_drafts: bool = False) -> Posts:
    by_slug: dict[str, Post] = {}
    parent: dict[str, str] = {}  # part slug -> slug of its series
    posts_dir = root / "posts"
    folders = [*posts_dir.glob("*"), *posts_dir.glob("*/*")]
    for folder in sorted(p for p in folders if p.is_dir() and p.name != "assets"):
        slug = folder.name
        if slug in by_slug:
            raise ValueError(f"{folder}: duplicate post slug {slug!r}")
        if not SLUG.match(slug):
            raise ValueError(f"{folder}: bad folder name (use a-z, 0-9 and -)")
        en, pt = folder / f"{slug}.md", folder / f"{slug}.pt.md"
        if not (main := en if en.exists() else pt if pt.exists() else None):
            raise ValueError(f"{folder}: needs {slug}.md (English) or {slug}.pt.md (Portuguese)")
        doc = frontmatter.loads(main.read_text(encoding="utf-8"))
        front = Front.model_validate(doc.metadata)
        source = "en" if main == en else "pt"
        versions = {source: _version(front, doc.content, folder)}
        cover_alt = dict.fromkeys(LANGS, front.cover_alt or front.title)
        if source == "en" and pt.exists():
            tr = frontmatter.loads(pt.read_text(encoding="utf-8"))
            tr_front = Translation.model_validate(tr.metadata)
            versions["pt"] = _version(tr_front, tr.content, folder)
            cover_alt["pt"] = tr_front.cover_alt or tr_front.title
        if front.cover and (cover := markdown.picture(folder, "posts", front.cover, cover_alt)) is None:
            raise ValueError(f"{folder}: cover {front.cover!r} is not a file in the post's assets/")
        if front.image and not (front.image.startswith("assets/") and (folder / front.image).is_file()):
            raise ValueError(f"{folder}: image {front.image!r} is not in the post's assets/")
        if (tool := front.tool) and not ((TOOLS / f"{tool}.html").is_file() and (ASSETS / "js" / "labs" / f"{tool}.js").is_file()):
            raise ValueError(f"{folder}: tool {tool!r} needs labs/tools/{tool}.html and js/labs/{tool}.js")
        by_slug[slug] = Post(
            slug=slug, created=front.created, updated=max(front.updated or front.created, front.created),
            status=front.status, type=front.type, tags=sorted({tag(t) for t in front.tags} - {"projects"}),
            read=front.read or max(1, round(versions[source].words / 220)), repo=front.repo, versions=versions, folder=folder,
            cover=cover if front.cover else None, thumbnail=markdown.picture(folder, "posts", "assets/thumbnail.png", {}),
            order=front.part, image=front.image and f"{markdown.media(folder, 'posts')[1]}/{front.image.removeprefix('assets/')}",
            source=source, project=front.project, category=front.category, labs=front.labs, tool=tool,
            tool_css=bool(tool) and (ASSETS / "css" / "labs" / f"{tool}.css").is_file(),
        )
        if front.series:
            parent[slug] = front.series
        elif folder.parent != posts_dir:
            parent[slug] = folder.parent.name
    for slug, series in parent.items():
        if series not in by_slug:
            raise ValueError(f"posts/{slug}: series {series!r} is not a post")

    visible = [p for p in by_slug.values() if p.published or include_drafts]
    for p in visible:
        index = by_slug.get(parent.get(p.slug, ""))
        if index in visible:  # a draft index in production: its parts are plain posts
            p.series = index
            index.parts.append(p)
    for p in by_slug.values():
        p.parts.sort(key=lambda x: x.order)
    newest = sorted(visible, key=lambda p: (p.created, p.slug), reverse=True)
    posts = [p for p in newest if p.type != "project"]
    project_posts = [p for p in newest if p.type == "project"]

    counts: dict[str, int] = {}
    for p in posts:
        for t in p.tags:
            counts[t] = counts.get(t, 0) + 1
    return Posts(posts=posts, project_posts=project_posts, by_slug={p.slug: p for p in visible},
                 tags=sorted(counts.items(), key=lambda kv: (-kv[1], kv[0])))


def as_project(p: Post) -> Project:
    """A post with `type: project`, listed with the portfolio's open-source projects."""
    return Project(name=p.v("en").title, desc={lang: p.v(lang).summary for lang in LANGS}, tags=p.tags,
                links={"post": p.slug, **({"repo": p.repo} if p.repo else {})}, year=p.created.year,
                titles={lang: p.v(lang).title for lang in LANGS}, updated=p.updated)
