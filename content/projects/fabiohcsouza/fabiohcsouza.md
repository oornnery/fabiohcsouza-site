---
title: fabiohcsouza.dev
kind: open_source
category: web
updated: 2026-12-21
summary: This portfolio and its blog, in English and Portuguese, from one FastAPI app rendered on the server.
tags: [python, fastapi, jinja, sqlite, docker, cloudflare]
cover: assets/home-light.png
cover_alt: The portfolio home in the light theme, with my name and role, three lines about my work and the first project cards beside the latest posts.
gallery:
  - image: assets/projects.png
    alt: The Projects catalog filtered to Libraries & Tools, with a search field, category filters and project cards.
  - image: assets/lab.png
    alt: The subnet calculator, a tool inside a blog post, after typing 192.0.2.0/24, with the network, mask, broadcast and host range below the field.
  - image: assets/blog-post.png
    alt: A blog post with a captioned code block and its copy button, and the start of a SIP ladder diagram.
repo: https://github.com/oornnery/fabiohcsouza-site
site: https://fabiohcsouza.dev
---

The site you are on, and the blog next to it. I wrote both in Python, and the code is open.

## What is on it

The home starts with the work: projects with a gallery of screenshots on their own pages and the Services I take as
a freelancer. The blog sorts posts by category and groups long topics into series; a post can point to the project it
is about, and that page links back.

## Architecture

One Python 3.14 codebase in four parts: `api` (routes and pages of both sites), `core` (settings, database, security,
translation), `content` (reads the Markdown) and `utils` (rendering, e-mail, structured data). It builds one Docker
image, and an environment variable picks the site each container serves; in development one process serves both. The
`Host` header routes each request to its site, and a `/pt` prefix switches the language without duplicating any route.

FastAPI renders every page on the server with Jinja2. A page is declared once, in one line, and that line creates the
route, the sitemap entry with its hreflang alternates, the menu link and the test that opens it in both languages.
Pages carry an ETag, so an unchanged page answers 304.

Posts, projects and pages are Markdown folders with a front matter checked by Pydantic at start: a broken file
stops the app with its name in the error. markdown-it-py renders them with raw HTML off, Pygments highlights the code,
and images get their size and WebP copies. Interface text goes through gettext (Babel), and dates come from CLDR.

The CSS and JavaScript are plain files, with self-hosted fonts and no build step. Pages read fine without JavaScript;
the scripts add the tools, the image viewer and the theme switch. There is no inline script or style, so the
Content-Security-Policy allows only the site itself.

## Data and e-mail

SQLite in WAL mode through SQLModel, one database file per site. The contact form saves the message and e-mails it
after the response, over SMTP to my own mail server (Stalwart). The newsletter confirms each address by e-mail, signs
its links with HMAC, supports one-click unsubscribe (RFC 8058) and sends each post with a command that resumes where it
stopped. Posts have likes: only the total per post is stored. Old data is deleted every day.

## Security

An ASGI middleware checks every request before it reaches a route: known host, CSRF by Origin and Sec-Fetch-Site,
rate limits per IP, a body size cap, and the security headers, HSTS included. The forms add a honeypot and Cloudflare
Turnstile, which refuses the post when Cloudflare can't be reached. In production the app refuses to start with an
insecure setting.

## Deploy and tests

Docker Compose on a VPS, behind a Cloudflare Tunnel. pytest opens every page in both languages and covers the forms,
the newsletter, the likes, the content loader and the security rules; the logic of each browser tool has its own tests on
Node's test runner. CI runs them with ruff, ty, bandit, djlint and pip-audit on every push.
