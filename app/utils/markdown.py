"""Markdown -> safe HTML for posts.

Raw HTML in Markdown is disabled (no XSS through content), links are limited to http(s)/mailto/relative,
h2/h3 get stable ids (for the table of contents), code blocks are highlighted by Pygments with CSS classes.
A fence like ```python run.py renders the file name above the code (and the language); a fence `ladder` draws a SIP
ladder / sequence diagram as inline SVG (see `ladder`). A paragraph with only an image that has a title is a figure with
that title as its caption. Images of this site get their width and height
(no layout shift) and, once `python -m app images` has written them next to the original, a WebP copy and the
smaller widths in `srcset` (sources)."""

import re
import unicodedata
from dataclasses import dataclass, field
from pathlib import Path

from markdown_it import MarkdownIt
from markdown_it.common.utils import escapeHtml
from mdit_py_plugins.footnote import footnote_plugin
from PIL import Image
from pydantic import BaseModel, ConfigDict, Field
from pygments import highlight
from pygments.formatters.html import HtmlFormatter
from pygments.lexers import get_lexer_by_name
from pygments.util import ClassNotFound

from ..core.config import STATIC

_FORMATTER = HtmlFormatter(nowrap=True, classprefix="hl-")


def slugify(text: str) -> str:
    text = unicodedata.normalize("NFKD", text).encode("ascii", "ignore").decode().lower()
    return re.sub(r"[^a-z0-9]+", "-", text).strip("-")[:80] or "section"


def _highlight(code: str, lang: str, _attrs: str) -> str:
    try:
        return highlight(code, get_lexer_by_name(lang), _FORMATTER) if lang else escapeHtml(code)
    except ClassNotFound:
        return escapeHtml(code)


def _validate_link(url: str) -> bool:
    url = url.strip().lower()
    return url.startswith(("http://", "https://", "mailto:", "/", "#", "./", "../")) or ":" not in url.split("/")[0]


@dataclass
class Rendered:
    html: str
    toc: list[tuple[int, str, str]] = field(default_factory=list)  # (level, id, text)
    words: int = 0


class _Markdown(MarkdownIt):
    def validateLink(self, url: str) -> bool:  # noqa: N802 — markdown-it's name
        return _validate_link(url)


def _table_open(renderer, tokens, idx, options, env) -> str:  # noqa: ANN001
    """A wide table scrolls inside a wrapper: `display: block` on the table itself would drop its table semantics."""
    return '<div class="table-wrap">' + renderer.renderToken(tokens, idx, options, env)


def _table_close(renderer, tokens, idx, options, env) -> str:  # noqa: ANN001
    return renderer.renderToken(tokens, idx, options, env) + "</div>"


def _code_figure(lang: str, name: str, code: str) -> str:
    """A code block: the file name and the language above it (a caption), the code in a <pre> that code.js makes
    keyboard-scrollable and gives a copy button."""
    label = "".join(
        f'<span class="{cls}">{escapeHtml(text)}</span>' for cls, text in (("code-file", name), ("code-lang", lang or "text")) if text
    )
    head = f'<figcaption class="code-name">{label}</figcaption>'
    cls = f' class="language-{escapeHtml(lang)}"' if lang else ""
    return f'<figure class="code">{head}<pre><code{cls}>{_highlight(code, lang, "")}</code></pre></figure>\n'


def _figure_image(tokens, idx):  # noqa: ANN001
    """The image of a paragraph that holds only an image with a title: `![alt](assets/x.png "Caption")`."""
    inline = tokens[idx + 1] if idx + 1 < len(tokens) else None
    kids = inline.children if inline is not None and inline.type == "inline" else None
    return kids[0] if kids and len(kids) == 1 and kids[0].type == "image" and kids[0].attrGet("title") else None


def _paragraph_open(renderer, tokens, idx, options, env) -> str:  # noqa: ANN001
    if (img := _figure_image(tokens, idx)) is None:
        return renderer.renderToken(tokens, idx, options, env)
    tokens[idx].meta = {"caption": str(img.attrGet("title"))}
    img.attrs.pop("title", None)
    return '<figure class="image">'


def _paragraph_close(renderer, tokens, idx, options, env) -> str:  # noqa: ANN001
    if idx >= 2 and tokens[idx - 2].type == "paragraph_open" and (meta := tokens[idx - 2].meta):
        return f"<figcaption>{escapeHtml(meta['caption'])}</figcaption></figure>\n"
    return renderer.renderToken(tokens, idx, options, env)


def _md() -> MarkdownIt:
    md = _Markdown("commonmark", {"html": False, "linkify": False, "typographer": True, "highlight": _highlight})
    md.enable("table").enable("strikethrough").use(footnote_plugin)

    def fence(renderer, tokens, idx, options, env):  # noqa: ANN001
        tok = tokens[idx]
        info = tok.info.strip().split(maxsplit=1)
        lang = info[0] if info else ""
        if lang == "ladder" and (diagram := ladder(tok.content)):
            return diagram
        return _code_figure(lang, info[1] if len(info) > 1 else "", tok.content)

    md.add_render_rule("fence", fence)

    def heading_open(renderer, tokens, idx, options, env):  # noqa: ANN001
        tok = tokens[idx]
        if tok.tag in ("h2", "h3"):
            inline = tokens[idx + 1]
            text = "".join(c.content for c in (inline.children or []) if c.type in ("text", "code_inline")) or inline.content
            base, n = slugify(text), 2
            hid = base
            while hid in env["ids"]:
                hid, n = f"{base}-{n}", n + 1
            env["ids"].add(hid)
            env["toc"].append((int(tok.tag[1]), hid, text))
            tok.attrSet("id", hid)
        return renderer.renderToken(tokens, idx, options, env)

    md.add_render_rule("heading_open", heading_open)

    def link_open(renderer, tokens, idx, options, env):  # noqa: ANN001
        tok = tokens[idx]
        if (tok.attrGet("href") or "").startswith(("http://", "https://")):
            tok.attrSet("rel", "noopener noreferrer")
        return renderer.renderToken(tokens, idx, options, env)

    md.add_render_rule("link_open", link_open)

    def image(renderer, tokens, idx, options, env):  # noqa: ANN001
        # images sit below the fold of a post: fetched when the reader gets near them, decoded off the main thread
        tok = tokens[idx]
        tok.attrSet("loading", "lazy")
        tok.attrSet("decoding", "async")
        src = str(tok.attrGet("src") or "")
        if file := _local_image(src, env.get("media")):
            url, width, height, srcset = sources(file, src.rsplit("/", 1)[0] if src.startswith("/") else env["media"][1])
            tok.attrSet("src", url)
            tok.attrSet("width", str(width))
            tok.attrSet("height", str(height))
            if srcset:
                tok.attrSet("srcset", srcset)
                tok.attrSet("sizes", SIZES)
        return renderer.image(tokens, idx, options, env)

    md.add_render_rule("image", image)

    def cell_open(renderer, tokens, idx, options, env):  # noqa: ANN001
        # table alignment comes as style="text-align:…"; the CSP forbids inline styles, so it becomes a class
        tok = tokens[idx]
        style = tok.attrGet("style") or ""
        if "text-align:" in style:
            tok.attrs.pop("style", None)
            tok.attrSet("class", "ta-" + style.split(":", 1)[1].strip().rstrip(";"))
        return renderer.renderToken(tokens, idx, options, env)

    md.add_render_rule("paragraph_open", _paragraph_open)
    md.add_render_rule("paragraph_close", _paragraph_close)
    md.add_render_rule("table_open", _table_open)
    md.add_render_rule("table_close", _table_close)
    md.add_render_rule("th_open", cell_open)
    md.add_render_rule("td_open", cell_open)
    return md


_MD = _md()
IMAGES = (".png", ".jpg", ".jpeg", ".webp", ".gif", ".svg", ".avif")


def media(folder: Path, kind: str) -> tuple[Path, str]:
    """A content folder's assets/ and the URL they are served at (app.api.routes.seo.media): /media/<kind>/<slug>."""
    return folder / "assets", f"/media/{kind}/{folder.name}"


def _local_image(src: str, media: tuple[Path, str] | None) -> Path | None:
    """The file behind an image of this site: /assets/… in static/, or `assets/<name>` in the content folder being
    rendered (served at its media URL). Nothing outside those folders is opened."""
    name = src.removeprefix("assets/")
    if src.startswith("/assets/"):
        root, file = STATIC, (STATIC / src.lstrip("/")).resolve()
    elif media and src.startswith("assets/") and "/" not in name and ":" not in name:
        root, file = media[0], (media[0] / name).resolve()
    else:
        return None
    ok = file.is_relative_to(root) and file.suffix.lower() in IMAGES and file.is_file()
    return file if ok else None


WIDTHS = (640, 1280)  # the smaller copies `python -m app images` writes next to an image: <name>.<width>.webp
SIZES = "(min-width: 48rem) 44rem, 100vw"  # an image in running text: the column's width, or the screen's on phones


def sources(file: Path, url: str) -> tuple[str, int, int, str]:
    """(src, width, height, srcset) of an image served under `url`: its WebP copy and the smaller widths when
    `python -m app images` has written them, the original alone otherwise."""
    best = webp if (webp := file.with_suffix(".webp")).is_file() else file
    with Image.open(best) as im:
        width, height = im.size
    size = best.stat().st_size
    small = [(n, f) for n in WIDTHS if n < width and (f := file.with_suffix(f".{n}.webp")).is_file() and f.stat().st_size < size]
    srcset = ", ".join(f"{url}/{f.name} {n}w" for n, f in [*small, (width, best)]) if small else ""
    return f"{url}/{best.name}", width, height, srcset


@dataclass(frozen=True)
class Picture:
    """An image of a content folder, ready for an <img>: a project's cover, a shot of its gallery."""

    src: str
    width: int
    height: int
    srcset: str  # empty until `python -m app images` has run
    alt: dict[str, str]  # lang -> text


def picture(folder: Path, kind: str, image: str, alt: dict[str, str]) -> Picture | None:
    """`image` ("assets/<file>") of the content folder `folder`, or None when it is not a file there."""
    assets, url = media(folder, kind)
    if (file := _local_image(image, (assets, url))) is None:
        return None
    return Picture(*sources(file, url), alt)


# ---- ```ladder: a SIP ladder / sequence diagram, drawn on the server as inline SVG
#
#     UA Alice | Proxy | UA Bob          first line: the participants, left to right, separated by `|` (2 to 8)
#     title: Call setup                  optional, anywhere: the caption (and the diagram's accessible name)
#     Alice -> Proxy: INVITE (SDP)       a message; `A <- B` is B sending to A; `A -x B` is lost on the way
#     Proxy -x Bob: INVITE
#     note: Timer A fires               a note across all participants
#     ...: RTP (PCMA)                   a band across all participants: media, a long wait
#     # a comment (also after a space at the end of a line)
#
# A participant is named by its whole label or by its last word ("Alice" for "UA Alice") when that is unambiguous.
# Anything else (an unknown name, a message to itself, more than 8 participants or 60 lines) is not a diagram: the
# fence renders as a plain code block.

LADDER_MAX_PARTICIPANTS, LADDER_MAX_LINES, LADDER_MAX_TEXT = 8, 60, 90
_CHAR, _ROW = 8, {"msg": 46, "note": 40, "band": 38}  # px per character of the label font; height of each kind of row
_STEP = re.compile(r"^(?P<a>.+?)\s+(?P<arrow>->|<-|-x)\s+(?P<b>.+?)\s*(?::\s*(?P<text>.*))?$")
_SIDE = re.compile(r"^(?P<kind>\.\.\.|note|title)\s*:\s*(?P<text>.*)$", re.IGNORECASE)
_STATUS = re.compile(r"^([1-6])\d\d\b")


@dataclass
class _Step:
    kind: str  # "msg" | "lost" | "note" | "band"
    text: str
    sender: int = 0
    receiver: int = 0


def _ladder_who(name: str, names: list[str]) -> int:
    """Index of the participant a message names: its whole label, or its last word when only one ends with it."""
    key = name.strip().lower()
    exact = [i for i, n in enumerate(names) if n.lower() == key]
    last = [i for i, n in enumerate(names) if n.lower().split()[-1] == key]
    if len(exact) == 1 or (not exact and len(last) == 1):
        return (exact or last)[0]
    raise ValueError(f"unknown or ambiguous participant: {name!r}")


def _ladder_parse(source: str) -> tuple[list[str], str, list[_Step]]:
    lines = [ln for raw in source.splitlines() if (ln := re.sub(r"(^|\s)#.*$", "", raw).strip())]
    if not lines or len(lines) > LADDER_MAX_LINES:
        raise ValueError("empty or too long")
    titled = [m for ln in lines if (m := _SIDE.match(ln)) and m["kind"].lower() == "title"]  # may come first
    title = titled[0]["text"].strip() if titled else ""
    lines = [ln for ln in lines if not (m := _SIDE.match(ln)) or m["kind"].lower() != "title"]
    names = [n.strip() for n in lines[0].split("|")]
    if not 2 <= len(names) <= LADDER_MAX_PARTICIPANTS or not all(names) or any(":" in n for n in names):
        raise ValueError("the first line lists 2 to 8 participants separated by |")
    steps = []
    for ln in lines[1:]:
        if m := _SIDE.match(ln):
            steps.append(_Step("band" if m["kind"] == "..." else "note", m["text"].strip()))
        elif m := _STEP.match(ln):
            a, b = _ladder_who(m["a"], names), _ladder_who(m["b"], names)
            if a == b:
                raise ValueError("a message needs two different participants")
            sender, receiver = (b, a) if m["arrow"] == "<-" else (a, b)
            steps.append(_Step("lost" if m["arrow"] == "-x" else "msg", (m["text"] or "").strip(), sender, receiver))
        else:
            raise ValueError(f"not a step: {ln!r}")
    if not steps or any(len(x.text) > LADDER_MAX_TEXT for x in [*steps, _Step("", title), *(_Step("", n) for n in names)]):
        raise ValueError("no steps, or a text too long")
    return names, title, steps


def _ladder_columns(names: list[str], steps: list[_Step]) -> list[int]:
    """The x of each lifeline: wide enough for the names and for the longest label that spans each stretch."""
    width = [_ladder_width(n) for n in names]
    gaps = [max(150, (width[i] + width[i + 1]) // 2 + 16) for i in range(len(names) - 1)]
    for s in steps:
        lo, hi = (0, len(names) - 1) if s.kind in ("note", "band") else sorted((s.sender, s.receiver))
        short = len(s.text) * _CHAR + 48 - sum(gaps[lo:hi])
        for i in range(lo, hi):
            gaps[i] += max(0, -(-short // (hi - lo)))
    xs = [max(width[0] // 2, 24) + 8]
    for g in gaps:
        xs.append(xs[-1] + g)
    return xs


def _ladder_width(name: str) -> int:
    return max(100, len(name) * _CHAR + 28)


def _ladder_status(text: str) -> str:
    """A SIP response colors its label: 1xx quiet, 2xx green, 4xx to 6xx red (the text carries the meaning too)."""
    return {"1": " ladder-prov", "2": " ladder-ok", "4": " ladder-err", "5": " ladder-err", "6": " ladder-err"}.get(
        m[1] if (m := _STATUS.match(text)) else "", ""
    )


def _ladder_row(s: _Step, xs: list[int], y: int) -> str:
    """The SVG of one step whose row starts at `y`."""
    text = escapeHtml(s.text)
    left, right = xs[0], xs[-1]
    if s.kind == "note":
        return (f'<rect class="ladder-note" x="{left}" y="{y + 6}" width="{right - left}" height="28" rx="3"/>'
                f'<text class="ladder-text" x="{(left + right) // 2}" y="{y + 24}" text-anchor="middle">{text}</text>')
    if s.kind == "band":
        return (f'<line class="ladder-band" x1="{left}" x2="{right}" y1="{y + 6}" y2="{y + 6}"/>'
                f'<line class="ladder-band" x1="{left}" x2="{right}" y1="{y + 32}" y2="{y + 32}"/>'
                f'<text class="ladder-text" x="{(left + right) // 2}" y="{y + 24}" text-anchor="middle">{text}</text>')
    a, b = xs[s.sender], xs[s.receiver]
    sign, line_y = (1 if b > a else -1), y + 32
    label = f'<text class="ladder-text{_ladder_status(s.text)}" x="{(a + b) // 2}" y="{y + 22}" text-anchor="middle">{text}</text>'
    if s.kind == "lost":
        end = a + sign * (abs(b - a) * 3 // 4)
        mark = f'<path class="ladder-cross" d="M{end - 5} {line_y - 5}l10 10m0 -10l-10 10"/>'
        return f'<line class="ladder-arrow" x1="{a}" x2="{end}" y1="{line_y}" y2="{line_y}"/>{mark}{label}'
    head = f'<path class="ladder-head" d="M{b} {line_y}l{-sign * 9} -4.5v9z"/>'
    return f'<line class="ladder-arrow" x1="{a}" x2="{b - sign * 8}" y1="{line_y}" y2="{line_y}"/>{head}{label}'


def ladder(source: str) -> str | None:
    """The `<figure class="ladder">` for the text of a ```ladder fence, or None when it is not a valid diagram."""
    try:
        names, title, steps = _ladder_parse(source)
    except ValueError:
        return None
    xs = _ladder_columns(names, steps)
    top = 46
    rows, spoken, y = [], [], top
    for s in steps:
        rows.append(_ladder_row(s, xs, y))
        who = f"{names[s.sender]} {'→' if s.kind == 'msg' else '→ ✕'} {names[s.receiver]}: " if s.kind in ("msg", "lost") else ""
        spoken.append(f"<li>{escapeHtml(who + s.text)}</li>")
        y += _ROW["msg" if s.kind == "lost" else s.kind]
    width, height = xs[-1] + _ladder_width(names[-1]) // 2 + 8, y + 8
    actors = "".join(
        f'<line class="ladder-life" x1="{x}" x2="{x}" y1="34" y2="{height - 4}"/>'
        f'<rect class="ladder-actor" x="{x - _ladder_width(n) // 2}" y="6" width="{_ladder_width(n)}" height="28" rx="3"/>'
        f'<text class="ladder-name" x="{x}" y="25" text-anchor="middle">{escapeHtml(n)}</text>'
        for x, n in zip(xs, names, strict=True)
    )
    name = escapeHtml(title or " ↔ ".join(names))
    caption = f"<figcaption>{escapeHtml(title)}</figcaption>" if title else ""
    return (f'<figure class="ladder"><div class="ladder-scroll"><svg viewBox="0 0 {width} {height}" width="{width}" height="{height}" '
            f'role="img" aria-label="{name}"><title>{name}</title>{actors}{"".join(rows)}</svg></div>'
            f'<ol class="sr-only">{"".join(spoken)}</ol>{caption}</figure>\n')


def render(text: str, media: tuple[Path, str] | None = None) -> Rendered:
    """`media`: (the content folder's assets/, its URL) when the text has images of its own: `![alt](assets/x.png)`."""
    env: dict = {"toc": [], "ids": set(), "media": media}
    html = _MD.render(text, env)
    return Rendered(html=html, toc=env["toc"], words=len(re.findall(r"\w+", text)))


def render_inline(text: str) -> str:
    """One line of Markdown (links, emphasis, code) without a wrapping <p>."""
    return _MD.renderInline(text)



# ---- what posts and projects share in their front matter

SLUG = re.compile(r"^[a-z0-9-]{1,80}$")  # a folder name in content/: the address of the page

# old posts use Portuguese tag names: one tag vocabulary for both languages
TAG_ALIASES = {
    "projetos": "projects", "componentes": "components", "acessibilidade": "accessibility",
    "aprendizado": "learning", "notas": "notes", "redes": "networking", "seguranca": "security",
}  # fmt: skip


def tag(t: str) -> str:
    t = slugify(str(t))
    return TAG_ALIASES.get(t, t)


class Translation(BaseModel):
    """The frontmatter of <slug>.en.md: the English texts of a post or work written in Portuguese."""

    model_config = ConfigDict(extra="ignore", frozen=True)
    title: str = Field(min_length=1, max_length=200)
    summary: str = ""
    goal: str = ""
    cover_alt: str = ""  # a post's cover
