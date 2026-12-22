# Content

Everything the sites show lives in `content/`, one folder per page, project or post (a browser tool is a post). English is the
default language; the Portuguese version sits next to it, and the images in the folder's `assets/`.

```
content/
  site.yml                    name, role, intro, e-mail, socials, city
  pages/about/                about.md, about.pt.md
  pages/privacy/              privacy.md, privacy.pt.md
  projects/<slug>/            <slug>.md, <slug>.pt.md, assets/
  posts/<slug>/               <slug>.md, <slug>.pt.md, assets/
```

The folder name is the slug: the address of the page (`/projects/sipx`, `/posts/link-or-button`).
Use `a-z`, `0-9` and `-`. A broken front matter stops the app at start, and the error names the file.

Writing rules: short sentences, first person, each one adds a fact; Portuguese is written, not translated word for
word (see [design](design.md#copy)).

## Images

Put the image in the item's `assets/` folder and write it with that path:

```markdown
![The ping view](assets/ping-tui.png)
```

It is served at `/media/projects/icmpx/ping-tui.png`, with its width and height. `python -m app images` writes a
WebP copy and 640 and 1280 px widths next to each PNG or JPEG. Pages offer a smaller width in `srcset` when its file
is lighter than the full-size image. A post can have an `assets/thumbnail.png` in a 16:10 aspect ratio for lists,
where it takes the place of the cropped cover. Post covers and thumbnails named `cover.png` and `thumbnail.png`
use lossless WebP to keep text and code sharp. Keep the
PNG or JPEG in git; the copies are ignored and the production image builds them. The images of a draft post stay
private in production.

An image alone in a paragraph with a title becomes a figure with a caption:

```markdown
![A call refused with 488](assets/ladder.png "The SBC passes the 488 back")
```

Any image in a text that is not already a link opens in the lightbox.

## Projects

`content/projects/<slug>/<slug>.md`:

```markdown
---
title: Sonare
summary: One sentence for lists, the lead of the page and the share card.
kind: open_source            # or work (professional: at work or for a client; the code is not public)
category: voip               # voip | networks | software | libraries | web | ai
state: active                # optional: active | stable | experimental | archived
year: 2026                   # optional, shown when there is no updated
updated: 2026-12-21          # the last commit; `python -m app projects-dates` reads it from GitHub
tags: [python, sip, pjsip]
featured: true               # shown on the home
priority: 10                 # lower comes first (default 100); orders the home and the lists
cover: assets/main.png       # optional: with a cover, lists show a visual card
cover_alt: What the cover shows.
gallery:                     # optional: screenshots on its page, zoomable
  - image: assets/ladder.png
    alt: What this one shows.
repo: https://github.com/oornnery/sonare
site:                        # optional links: site, demo, docs, pypi, post (a blog post slug)
labs: [sip-message-parser]   # optional: the browser tools it relates to; their posts are listed while published
aliases: [old-slug]          # optional: /projects/old-slug redirects here
status: draft                # optional: a draft shows only in development
---

The full description, shown on /projects/sonare. Markdown, with images.
```

- `category` picks the section of `/projects` and the filter; `kind: work` is marked with the word "Work" in the meta
  line. Lists order by `priority`, then `updated`.
- With a `cover`, the home and the catalog show a card (16:10 crop of the image); without one, a row. Use a
  screenshot at least 1280 px wide, with fictitious data and nothing that identifies a client or an employer. The
  cover and the gallery images open in the lightbox, where the `alt` text is the caption; each gallery image needs one.
- The links show in this order: site, demo, docs, repo, PyPI, post. `labs` lists the posts of the tools it relates
  to (only the published ones), `post:` links the post that explains it; posts name the project back with `project:`.
- `aliases` keeps old addresses alive (a 301 to the current page).

`<slug>.pt.md` has `title`, `summary`, optional `cover_alt` and `gallery` (the same images in the same order, with
Portuguese `alt`; a different list fails at start) and the Portuguese text. What it leaves out stays in English.

## Browser tools

A tool is a small program that runs in the visitor's browser; nothing typed is sent to the server. Each one is a blog
post that shows the tool under its header, with the documentation as the body; the posts are parts of the series
`sip-tools` (`content/posts/sip-tools/`). Take `ip-converter` as the model. To add `my-tool`:

1. `content/posts/sip-tools/my-tool/my-tool.md`: the post, with `tool:` naming the tool, and its documentation.

   ```markdown
   ---
   title: My tool
   summary: One sentence for the lists and the share card.
   created: 2026-12-21
   status: draft          # publish it when it is ready
   category: voice        # voice for SIP and VoIP, networks for IP
   tags: [sip]
   part: 12               # its position in the series
   tool: my-tool
   ---

   ## What it accepts
   ```

   Then `my-tool.pt.md` with `title`, `summary` and the Portuguese text.
2. `app/templates/labs/tools/my-tool.html`: the form and the result markup, using the kit classes (`lab-form`,
   `lab-field`, `lab-out`, `lab-kv`, `lab-table`, `lab-error`, see [design](design.md#labs-kit)). Labels in `_("…")`.
   Fields the script fills carry `data-f="name"`.
3. `app/static/assets/js/labs/my-tool.js`: a pure function that turns the input into the result, exported for
   Node, and the binding that runs in the browser:

   ```javascript
   (function (root) {
     "use strict";
     function compute(text) { /* … */ return { ok: true }; }
     var api = { compute: compute };
     if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }
     FS.on(function () {
       var lab = document.querySelector('[data-lab="my-tool"]');
       if (!lab) return;
       // read the fields, call compute, write the [data-f] elements; strings go through FS.t("…")
     });
   })(typeof self !== "undefined" ? self : this);
   ```

   Plain ES5-style code, no inline script or style (the CSP forbids both), no network request.
4. `tests/js/my-tool.test.js`: tests of the pure function with `node:test` (see any file in `tests/js/`). A test
   fails while a tool has no test file.
5. Only if the kit is not enough: `app/static/assets/css/labs/my-tool.css`, using the tokens.
6. `uv run task i18n`, translate the new strings, `uv run task check` (it runs the JavaScript tests with Node).

The post loads `labs/kit` and the tool's own CSS and script; other pages don't. A post naming a tool without its form
or script stops the app at start, and a test fails while a form has no post that shows it in both languages. Projects
and posts point at a tool with `labs: [my-tool]`: the link goes to its post, and only once that post is published.
The portfolio's old `/labs/my-tool` redirects to the post on the same condition.

## Posts

`content/posts/hello-world/` is the template: copy the folder and follow the comments in its front matter.
`content/posts/<slug>/<slug>.md`:

```markdown
---
title: A form with a plain POST
summary: One sentence for lists and the share card.
created: 2026-10-05
updated: 2026-10-20          # optional: shown as "Updated" when later than created
status: published            # without it, a draft: shown only in development
category: web                # voice | networks | automation | observability | security | web | ai | til
tags: [python, fastapi]
cover: assets/cover.png      # optional: an image shown under the title, before the tool and the text
cover_alt: What the cover shows.   # optional (the title when empty); <slug>.pt.md may have its own
image: assets/share.png      # optional share image, 1200x630; without it the post gets a generated card
series: python-meets-the-web # optional for older parts outside the series folder
part: 2                      # its position in the series
project: sipx                # optional: the project it is about; both pages link to each other
tool: sip-flow               # optional: the browser tool shown under the header (see Browser tools)
labs: [sip-flow]             # optional: the tools of other posts it uses; linked while those posts are published
---
```

- `category` groups the post at `/category/<key>` and in the share card; a post without one is only in the lists.
  The home of the blog lists the categories that have posts.
- A series index lives at `content/posts/<series>/<series>.md`. Put each part in
  `content/posts/<series>/<slug>/<slug>.md` with its translation and assets beside it. Older parts in standalone
  folders can still name the index with `series:`. The post URL stays `/posts/<slug>`. Each part
  links to the one before and the one after. In production a draft part is left out of the index and of those links,
  and the parts of a draft index read as plain posts.
- The page ends with up to three related posts: first those with the most tags in common, then the same category,
  then the newest. The post itself and its own series are left out.
- Code: a fence with a name shows a caption bar with the file and the language, and a copy button:

  ````markdown
  ```python hello.py
  print("hello")
  ```
  ````

- SIP diagrams: a `ladder` fence draws a ladder as SVG. A bad diagram (an unknown name, a message to itself, more
  than 8 participants or 60 lines, a text over 90 characters) falls back to a plain code block.

  ````markdown
  ```ladder
  UA Alice | Proxy | UA Bob
  title: A call refused with 488
  Alice -> Proxy: INVITE (SDP)
  Proxy <- Bob: 488 Not Acceptable Here
  Proxy -x Bob: INVITE
  note: text across all participants
  ...: RTP (PCMA)
  ```
  ````

  `A -> B` is a message, `A <- B` is B sending to A, `-x` is a message lost on the way. A participant is named by its
  whole label or its last word. 1xx labels are muted, 2xx green, 4xx to 6xx red.
- Images with a title are captioned (see above).

`<slug>.pt.md` holds `title`, `summary` and `goal` in Portuguese, with the text. A post written only in Portuguese
has just `<slug>.pt.md`, with the whole front matter. A post shows on the portfolio (home and project pages) only
when `BLOG=true`.

The posts still to write are outlined in [editorial](editorial/README.md): one file each, with the questions only I
can answer and the material to collect. Move an outline to `content/posts/` only when that material exists.

## Pages

`content/pages/about/about.md` and `privacy/privacy.md`, with their `.pt.md`. The front
matter holds the short texts the template shows (`title`, `lead`; About also `short`, the line in the blog's side
column, and `open_to`); the Markdown below it is the body, one `##` heading per block. In their text, `(/contact)`
links to the portfolio and `(blog:/posts)` to the blog, right in both languages.

## Interface text

Menus, buttons and messages are written in English in the templates (`{{ _("Posts") }}`) and translated in
`app/locales/pt_BR/LC_MESSAGES/messages.po`. After changing one, run `python -m app i18n`, fill in the empty
`msgstr` lines and restart the server. A test fails while a string has no translation. A string cannot contain a
literal `%`.
