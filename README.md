# fabiohcsouza.dev

**English** · [Português](README.pt-BR.md)

My portfolio and blog posts.

| Site | Domain |
| --- | --- |
| Portfolio | [fabiohcsouza.dev](https://fabiohcsouza.dev) |
| Blog: writing on VoIP, networks, automation, development and AI | [blog.fabiohcsouza.dev](https://blog.fabiohcsouza.dev) |

![The portfolio home](docs/screenshots/home-light.png)

<p>
  <img src="docs/screenshots/home-dark.png" alt="The home in the dark theme" width="49%">
  <img src="docs/screenshots/projects.png" alt="The projects catalog, filtered by category" width="49%">
</p>
<p>
  <img src="docs/screenshots/project-light.png" alt="A project's page, with its cover" width="49%">
  <img src="docs/screenshots/lab.png" alt="A browser tool with its result" width="49%">
</p>
<p>
  <img src="docs/screenshots/blog-home-dark.png" alt="The blog home, with the newsletter and categories" width="49%">
  <img src="docs/screenshots/blog-post-light.png" alt="A post with a code block and a SIP ladder diagram" width="49%">
</p>
<p>
  <img src="docs/screenshots/home-mobile.png" alt="The home on a phone" width="24%">
</p>

The blog screenshots use the sample posts from `tests/sample/`.

## What is on the sites

| Portfolio | |
| --- | --- |
| `/` | the work first: featured projects (a card for each with a cover, a row for the rest), the latest posts beside them (with `BLOG=true`) |
| `/projects`, `/projects/<slug>` | the catalog, with search and category filters; each project has its cover, gallery and a lightbox |
| `/about`, `/services`, `/contact`, `/privacy` | who I am, what I take as freelance work (with the contact form), contact, privacy |

| Blog | |
| --- | --- |
| `/`, `/posts` | the latest posts; every post, filterable by month |
| `/category/<key>`, `/series`, `/tags`, `/timeline` | by category, by series, by tag, and the archive by year |
| `/posts/<slug>` | a post: table of contents, code with a copy button, SIP ladder diagrams, related posts, likes; the series `labs` is eleven posts, each with a VoIP or network tool that runs in the browser (nothing typed is sent to the server) |
| `/subscribe`, `/rss.xml`, `/atom.xml` | newsletter and feeds |

Both sites also serve `/sitemap.xml` (with hreflang and images), `/robots.txt` and generated share images
(`/og.png`, `/og/<kind>/<slug>.png`). Portuguese is under `/pt/`. The Portuguese names `/projetos`, `/sobre`,
`/servicos` and `/contato`, and the old slug of a project (`/projects/ba-manager`), redirect to the current page; the portfolio's old `/labs`
addresses redirect to the tools' posts once they are published.

Python 3.14 and FastAPI render every page on the server with Jinja2. Pages, projects and posts are
Markdown folders in `content/`. SQLite keeps the contact messages and the newsletter, and e-mail goes out over SMTP.

## Run it

```bash
uv sync
```

```bash
uv run task dev
```

Open http://portfolio.localhost:8000 and http://blog.localhost:8000 (`*.localhost` points to your machine); Portuguese
is under `/pt/`. To change a setting, put that line in a `.env` (`.env.example` lists them all, with the development values). With Docker:
`docker compose -f docker/compose.dev.yml up --build`.

## Commands

`uv run python -m app <command>`

| Command | What it does |
| --- | --- |
| `serve [--reload]` | run the sites |
| `leads [--last N]`, `stats` | contact messages |
| `subscribers` | newsletter subscribers |
| `export <email>`, `forget <email>` | everything kept about an address, as JSON; delete it |
| `send-post <slug> [--send]` | e-mail a published post to the subscribers (a dry run without `--send`) |
| `projects-dates` | set each project's `updated` to the date of its last commit on GitHub |
| `images` | WebP copies of the PNG/JPEG images in `content/`, in full size and at 640 and 1280 px (not in git; the production image builds them) |
| `i18n` | collect the interface strings into the Portuguese catalog |
| `purge` | apply the data retention rules now |

## Tasks

`uv run task <task>` (taskipy; `uv run task --list` shows them all)

| Task | What it does |
| --- | --- |
| `dev` | run both sites with reload |
| `check` | everything CI checks: `lint`, `types`, `sec`, `templates`, `test` (the tools' logic tests need Node.js) |
| `lint`, `types`, `sec`, `templates`, `test` | Ruff, ty, Bandit, djLint and pytest, one at a time |
| `audit` | known vulnerabilities in the installed packages |
| `i18n` | collect the interface strings into the Portuguese catalog |

## Layout

```
app/main.py     the app: middleware, one sub-app per site, the daily purge
app/api/        routes (portfolio, blog, contact, newsletter, seo), dependencies, the page registry
app/core/       settings, database, security (middleware, rate limits, Turnstile), i18n
app/models.py   tables and form input        app/crud.py   reads and writes
app/content/    reads content/: pages, projects, posts
app/utils/      Markdown (with the ladder diagrams), e-mail, rendering, JSON-LD, share images
app/templates/  Jinja templates (labs/tools/ has the tools' forms); app/locales/ the Portuguese catalog
content/        pages, projects and posts, one folder each, images in its assets/; site.yml
app/static/     CSS, JavaScript (js/labs/ has the tools' scripts), fonts, icons
docker/         Dockerfile, compose.yml (production), compose.dev.yml
.env.example    every setting, with the development values
tests/          pytest, with sample posts in tests/sample/; tests/js/ has the tools' logic tests (Node)
docs/           the documentation; docs/editorial/ is the backlog of posts to write
```

## Documentation

- [Content](docs/content.md): writing pages, projects and posts (browser tools included), with images
- [Deploy](docs/deploy.md): production, one site or both, updates, backups
- [Development](docs/development.md): tests (Node for the tools), translations, images, debugging
- [Architecture](docs/architecture.md): how a request is served and where the code is
- [Rules](docs/business-rules.md): contact, newsletter, data retention, limits
- [Privacy](docs/privacy.md): the LGPD register, data requests, incidents
- [Security](docs/security.md) · [Design](docs/design.md)
- [Editorial backlog](docs/editorial/README.md): outlines of the posts still to write
- [Changelog](CHANGELOG.md)
- [TODO](TODO.md): what may come later (webhook, send queue, observability)
