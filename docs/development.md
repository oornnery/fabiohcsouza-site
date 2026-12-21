# Development

```bash
uv sync
```

```bash
uv run task dev
```

http://portfolio.localhost:8000 and http://blog.localhost:8000, Portuguese under `/pt/`; one process serves both
sites. For another port, run `PORT=8141 PORTFOLIO_URL=http://portfolio.localhost:8141
BLOG_URL=http://blog.localhost:8141 BLOG=true uv run python -m app serve` (the URLs must match the port, or the host
check answers 421). `BLOG=true` makes the portfolio link to the blog and list its latest posts
on the home; `.env.example` has it off. Settings are optional: to change one, put that line in a `.env` (`.env.example` lists them all). Without `SMTP_HOST` nothing is sent and
the log shows the e-mail, with the newsletter's confirm link. The local database is `.local/app.sqlite`; delete it to start over.

With Docker, `docker compose -f docker/compose.dev.yml up --build` builds the `dev` target, mounts the code and
reloads on changes, on the same addresses.

## Tests and checks

```bash
uv run task check
```

That is Ruff, ty, Bandit, djLint and pytest, the same as CI; each one also runs alone (`uv run task test`, `lint`,
`types`, `sec`, `templates`).

The logic of the browser tools is JavaScript, tested with Node's own runner: `tests/test_labs.py` runs
`node --test tests/js/*.test.js` as one pytest test. The tests use `node:test`, so a current Node.js must be installed; without it
that test is skipped (the CI runner ships with Node). To run only those: `node --test tests/js/`.

| File | Covers |
| --- | --- |
| `test_portfolio.py` | every portfolio page in both languages, the project catalog, cover and gallery, redirects, the contact form, `BLOG` on and off |
| `test_blog.py` | every blog page, categories, series, related posts, tags, feeds, images, ladder diagrams, code blocks, the newsletter |
| `test_labs.py` | every tool has its script, its test file and a post that shows it in both languages; a draft tool post stays out of sight in production; the old `/labs` redirects; the JavaScript logic tests pass |
| `test_seo.py` | the audit of every registered page (one h1, headings, alt, canonical, JSON-LD, share image), unique titles, internal links, share images, feeds and sitemaps |
| `test_core.py` | errors, assets and caching, dates, the SMTP message |
| `test_security.py` | headers, CSRF, limits, input validation, production settings, Turnstile |
| `test_i18n.py` | the Portuguese catalog is complete and keeps placeholders and markup |

The tests read `content/` plus the sample posts in `tests/sample/posts/`. CI runs `task check` and `pip-audit`, then
builds and publishes the image.

## Images

`uv run python -m app images` writes, next to each PNG or JPEG in `content/`, a WebP copy and the 640 and 1280 px
widths. The pages use them when they exist and the originals when they don't, so you only need the command to see
what production serves. The copies are ignored by git; the `prod` stage of the Dockerfile runs the command.

## Translations

1. Write the string in English where it is used: `{{ _("Posts") }}` in templates, `N_("Projects")` or
   `i18n.t("…", lang)` in Python, `FS.t("Sending…")` in JavaScript (a page only receives the strings of the scripts it
   loads). A string cannot contain a literal `%`.
2. `uv run python -m app i18n` updates `app/locales/pt_BR/LC_MESSAGES/messages.po`.
3. Fill in the empty `msgstr` lines and restart the server: the catalog is read at start.

## A new page

One line on the site's router, `app/api/routes/portfolio.py` or `app/api/routes/blog.py`:

```python
router.add("/uses", "portfolio/uses.html", menu=N_("Uses"))
```

and the template, extending `layout/base.html`. That line gives the route, the sitemap entry, the menu link and the
test that opens it in both languages.

## A new browser tool

A post, three files and a test: see [content](content.md#browser-tools).

## When something is off

| Symptom | Cause |
| --- | --- |
| The app doesn't start | a broken front matter (the error names the file) or, in production, an insecure setting |
| 421 "unknown host" | the address doesn't match `PORTFOLIO_URL` / `BLOG_URL`, or `SITE` serves the other site |
| 403 "forbidden origin" | a form posted from another origin |
| "Too many tries" on a form | 5 posts per 10 minutes per IP |
| A string in English on a Portuguese page | missing from the `.po`: run `i18n` and translate |
| No blog links on the portfolio | `BLOG=false` |

