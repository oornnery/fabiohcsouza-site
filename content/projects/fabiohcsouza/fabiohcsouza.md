---
title: fabiohcsouza.dev
kind: open_source
category: web
updated: 2026-12-21
summary: This site and the blog, in FastAPI.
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

This site and the blog. The goal is to have the portfolio and the blog in the same code, in Portuguese and English.
The code is open.

## What it delivers

- A portfolio with projects and a gallery of screenshots
- A blog with categories, series and tools that run in the browser
- A contact form and a newsletter with e-mail confirmation

## Architecture

FastAPI with Jinja2, with the pages rendered on the server. The content is Markdown with front matter validated by
Pydantic. The data lives in SQLite. CSS and JavaScript are plain files, with no build step. It runs in Docker on a
VPS, behind a Cloudflare Tunnel.

## Challenges

Two sites and two languages without duplicating a route: the `Host` header picks the site and the `/pt` prefix the
language. A page is declared in one line, which creates the route, the sitemap entry, the menu link and the test.
There is no inline script or style, so the Content-Security-Policy allows only the site itself.
