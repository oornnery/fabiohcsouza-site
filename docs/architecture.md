# Architecture

The layout follows the [full-stack-fastapi-template](https://github.com/fastapi/full-stack-fastapi-template):
`api/` for routes, `core/` for settings and security, `models.py` and `crud.py` for the data.

## A request

```
visitor → Cloudflare → Tunnel → the site's container → Guard (app/core/security.py) → the site's FastAPI app
                                                                                     ├─ /assets   CSS, JS, fonts, icons
                                                                                     └─ routers   app/api/main.py
```

| Site | Routers (`app/api/routes/`) |
| --- | --- |
| portfolio | `portfolio.py` (pages, redirects, the old `/labs` addresses), `contact.py` (`/api/contact`), `seo.py` (sitemap, robots, share images, /media) |
| blog | `blog.py` (pages, `/api/posts/<slug>/like`), `newsletter.py` (`/api/subscribe`, confirm, unsubscribe), `seo.py` (+ rss.xml, atom.xml) |

- One image, one container per site (`SITE=portfolio` or `blog`); in development one process serves both. The
  `Host` header picks the site.
- `/pt/…` is Portuguese: the Guard strips the prefix, so both languages share the routes.
- The Guard also checks the host, the origin of writes, the rate limit and the body size, and adds the security
  headers to every answer.
- Pages answer with an ETag (an unchanged page is a 304); `/assets` with a content hash in the URL is cached for a
  year.
- Once a day the app deletes old data (`crud.purge`, see [rules](business-rules.md)).

## Code

```
app/
  main.py          create_app(): the Guard, one sub-app per site, /healthz, the daily purge
  __main__.py      the command line
  models.py        tables (Lead, Subscriber, Delivery, PostLike, RateLimit) and form input (ContactIn, SubscribeIn)
  crud.py          reads and writes of those tables, and the data retention rules
  api/
    main.py        the routers of each site
    deps.py        settings, database, content, render_page, Submit (the gate every form post goes through)
    pages.py       Pages: the page registry (route + sitemap + menu)
    errors.py      JSON under /api, the error page elsewhere
    routes/        portfolio, blog, contact, newsletter, seo
  core/            config (Settings), db (engine), security (Guard, rate limits, Turnstile, signed links), i18n
  content/         reads content/ once (reloads in development): pages, projects.py, posts.py
  utils/           markdown (with the ladder diagrams), mail (SMTP), web (Page, render), schema (JSON-LD), og (share images)
  templates/       layout/, ui/ (one component per file, `ui.<name>(…)`), portfolio/, blog/, labs/tools/ (the tools' forms), email/, error.html
  locales/         pt_BR/LC_MESSAGES/messages.po
```

Routes are plain `def` functions at module level that take what they need from FastAPI dependencies.

Outside `app/`: `content/` (the sources), `tests/` (pytest; `tests/js/` holds the tools' logic tests, run by
`tests/test_labs.py` through `node --test`) and `docs/`.

## Pages

A page is declared once on its site's router:

```python
router.add("/projects/{slug}", "portfolio/project.html", nav="/projects", context=_project, each=…, lastmod=…)
```

That gives the GET route, the sitemap entry with its hreflang links (and the image of a project's cover or a post), the
menu link (with `menu=`) and the test that opens every page in both languages. `tests/test_seo.py` audits all of them: one h1, no skipped heading level, alt text, canonical, unique title and description, share
image, valid JSON-LD and internal links that resolve.

## Browser tools

A tool (the series `sip-voip-network-tools` on the blog) is a post that names it with `tool: <slug>`; the post shows the tool under its
header and its documentation as the body. Four files carry the slug:

| File | What |
| --- | --- |
| `content/posts/sip-voip-network-tools/<slug>/<slug>.md`, `.pt.md` | the post: `tool: <slug>`, `part:`, and the documentation |
| `app/templates/labs/tools/<slug>.html` | its form and result markup, included by `blog/post.html` |
| `app/static/assets/js/labs/<slug>.js` | its logic and its binding to the form; loaded on that post only (`page_js`) |
| `tests/js/<slug>.test.js` | its logic tests (the script exports its pure functions for them) |

`css/labs/kit.css` is the shared kit; a tool adds `css/labs/<slug>.css` only when the kit is not enough. A post naming
a tool without its form or script stops the app at start. The tool runs in the browser; the server only serves the
page and the files. The portfolio's old `/labs` and `/labs/<slug>` redirect to the blog's series post and tool post
while that post is published, and answer 404 before.

## Images

An image in a content folder is served at `/media/<kind>/<slug>/<file>` with its width and height. `python -m app images` writes
a WebP copy and the 640 and 1280 px widths next to each PNG or JPEG (`app/utils/markdown.py`, `sources`); pages
then use the WebP with a `srcset`. The copies are not in git: the Docker `prod` stage runs the command while building.
A project's cover and gallery are `Picture`s (`src`, size, `srcset`, alt per language).

Share images are drawn on request with Pillow (`app/utils/og.py`): `/og.png` for the site and `/og/<kind>/<slug>.png`
(1200×630; `kind` is `projects` or `posts`) in the language of the request, with the project's cover when it
has one. Each distinct card is cached in memory; the route answers with an ETag. A post's own `image:` takes
precedence in `og:image`.

## Templates and translation

Jinja2 with autoescape and `StrictUndefined` (a missing variable fails loudly). `p` builds every link, asset URL and
date; `c` is the content; `me` is `content/site.yml`. Interface strings are English in the code and Portuguese in the
`.po` (Babel); dates and month names come from CLDR. Strings used by JavaScript (`FS.t("…")`) reach the page in a
`<meta name="fs:strings">`, limited to the scripts that page loads (`i18n.js_dict`).

## Data and e-mail

SQLite in WAL mode, one file per site. E-mail goes over SMTP to the mail server on the VPS, which keeps its own queue
and retries. A contact is saved, then e-mailed after the answer; if the server is down, the log says so and the
message is in `leads`. Newsletter posts go out with `send-post`, one message per subscriber, each recorded as it
leaves, so a second run continues where the first stopped.
