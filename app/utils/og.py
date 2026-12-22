"""Share images: 1200×630 PNGs drawn with Pillow in the site's dark theme (tokens.css), from the site's own fonts.

`card(...)` is a pure function of what it draws, so `lru_cache` holds each distinct card once: a changed title,
summary or cover is a different key. The route is in app.api.routes.seo (/og/<kind>/<slug>.png)."""

import hashlib
import io
from functools import lru_cache
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

from ..core.config import STATIC

W, H, PAD = 1200, 630, 72
FONTS = STATIC / "assets" / "fonts"
# tokens.css, dark values
BG, FG, TEXT, MUTED, FAINT, LINE, EMBER, GREEN = "#09090b", "#fafafa", "#d4d4d8", "#a1a1aa", "#8e8e98", "#27272a", "#fb923c", "#34d399"
SIGNALS = (GREEN, "#7dd3fc", "#fbbf24", "#f97316")
ELLIPSIS = "…"


@lru_cache(maxsize=32)
def _font(name: str, size: int, *axes: int) -> ImageFont.FreeTypeFont:
    """A variable WOFF2 of the site at `size`, on its axes (Fraunces: optical size, weight; Geist: weight)."""
    font = ImageFont.truetype(FONTS / f"{name}.woff2", size)
    font.set_variation_by_axes(list(axes))
    return font


def serif(size: int) -> ImageFont.FreeTypeFont:
    return _font("fraunces-opsz-normal", size, 96, 480)


def sans(size: int) -> ImageFont.FreeTypeFont:
    return _font("geist-wght-normal", size, 400)


def mono(size: int, weight: int = 450) -> ImageFont.FreeTypeFont:
    return _font("geist-mono-wght-normal", size, weight)


def wrap(text: str, font: ImageFont.FreeTypeFont, width: int, lines: int) -> list[str]:
    """`text` in at most `lines` lines of `width` pixels; what does not fit ends in an ellipsis at a word boundary."""
    out: list[str] = []
    words = text.split()
    while words and len(out) < lines:
        line = words.pop(0)
        while words and font.getlength(f"{line} {words[0]}") <= width:
            line += " " + words.pop(0)
        out.append(line)
    if words:
        last = out[-1].split() + words
        while len(last) > 1 and font.getlength(" ".join(last) + ELLIPSIS) > width:
            last.pop()
        out[-1] = " ".join(last).rstrip(",;:.-") + ELLIPSIS
        while font.getlength(out[-1]) > width and len(out[-1]) > 2:  # one very long word
            out[-1] = out[-1][:-2] + ELLIPSIS
    return out


def _wordmark(d: ImageDraw.ImageDraw, domain: str) -> None:
    """The status LED and `~/<domain>`, as in the header."""
    cx, cy, f = PAD + 14, PAD + 16, mono(30)
    d.ellipse((cx - 14, cy - 14, cx + 14, cy + 14), fill="#0f2a22")
    d.ellipse((cx - 7, cy - 7, cx + 7, cy + 7), fill=GREEN)
    x = PAD + 44
    d.text((x, cy), "~/", font=f, fill=FAINT, anchor="lm")
    d.text((x + f.getlength("~/"), cy), domain, font=f, fill=FG, anchor="lm")


def _cover(img: Image.Image, path: Path, box: tuple[int, int, int, int]) -> None:
    """A screenshot fitted inside `box` without distortion, centered, with a hairline."""
    try:
        with Image.open(path) as src:
            shot = src.convert("RGB")
    except (OSError, ValueError):  # not a raster image: the card goes without it
        return
    x0, y0, x1, y1 = box
    shot.thumbnail((x1 - x0, y1 - y0), Image.Resampling.LANCZOS)
    x, y = x0 + (x1 - x0 - shot.width) // 2, y0 + (y1 - y0 - shot.height) // 2
    mask = Image.new("L", shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle((0, 0, *shot.size), radius=10, fill=255)
    img.paste(shot, (x, y), mask)
    ImageDraw.Draw(img).rounded_rectangle((x, y, x + shot.width - 1, y + shot.height - 1), radius=10, outline=LINE, width=1)


def _fit(title: str, summary: str, width: int, height: int, sizes: range, lines: int) -> tuple[ImageFont.FreeTypeFont, list[str], list[str]]:  # noqa: E501
    """The largest title size whose lines (at most 3) and summary (at most `lines`) fit in `height`."""
    for size in sizes:
        f, g = serif(size), sans(max(24, min(30, size // 2 - 4)))
        head, body = wrap(title, f, width, 3), wrap(summary, g, width, lines)
        need = len(head) * round(size * 1.12) + (28 + len(body) * round(g.size * 1.45) if body else 0)
        if need <= height and head[-1][-1:] != ELLIPSIS:
            return f, head, body
    return f, head, body


@lru_cache(maxsize=256)
def card(title: str, summary: str, label: str, domain: str, cover: str = "", cover_mtime: float = 0) -> tuple[bytes, str]:
    """(PNG bytes, ETag) of a 1200×630 card. `label`: the small line above the title ("Project · VoIP & Telecom").
    `cover`: the path of a screenshot to show on the right; `cover_mtime` only makes a replaced file a new key."""
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)
    _wordmark(d, domain)
    shot = bool(cover)
    width = 470 if shot else W - 2 * PAD
    top, bottom = 168, H - PAD if shot else H - PAD - 44  # room for the LEDs
    d.text((PAD, top), label.upper(), font=mono(22, 500), fill=EMBER, anchor="ls")
    f, head, body = _fit(title, summary, width, bottom - top - 28, range(60, 43, -2) if shot else range(80, 51, -2), 3 if shot else 2)
    y = top + 28
    for line in head:
        d.text((PAD, y), line, font=f, fill=FG, anchor="lt")
        y += round(f.size * 1.12)
    y += 28
    g = sans(max(24, min(30, int(f.size) // 2 - 4)))
    for line in body:
        d.text((PAD, y), line, font=g, fill=MUTED, anchor="lt")
        y += round(g.size * 1.45)
    if not shot:  # the four signal LEDs of the previous card, bottom left
        for i, color in enumerate(SIGNALS):
            d.ellipse((PAD + i * 36, H - PAD - 14, PAD + i * 36 + 14, H - PAD), fill=color)
    if shot:
        _cover(img, Path(cover), (PAD + width + 48, 150, W - PAD, H - PAD))
    out = io.BytesIO()
    img.save(out, "PNG", optimize=True)
    data = out.getvalue()
    return data, f'"{hashlib.sha256(data).hexdigest()[:20]}"'
