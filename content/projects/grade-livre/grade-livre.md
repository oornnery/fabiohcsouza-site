---
title: Grade Livre
kind: open_source
category: web
updated: 2026-12-13
summary: A catalog of free university and teacher courses on YouTube, sorted by subject into study trails, with review cards. In Portuguese.
tags: [python, fastapi, astro, javascript, d3]
featured: true
priority: 60
cover: assets/home.png
cover_alt: The Grade Livre home page in the light theme, with the search box, the catalog counts and the first study trails.
gallery:
  - image: assets/map-dark.png
    alt: The subject map in the dark theme, a graph where each line links a subject to the next one in study order.
  - image: assets/trail-dark.png
    alt: The trail "Programação do zero" in the dark theme, its steps laid out in four modules, with a progress bar.
  - image: assets/phone-review.png
    alt: The review page on a phone, listing card decks for Calculus I, data structures and economics.
site: https://gradelivre.dev
repo: https://github.com/oornnery/grade-livre
---

USP, Unicamp, Univesp, UFMG, MIT, Stanford and many teachers have published complete courses on YouTube, and they
are scattered across channels and playlists. Grade Livre puts them in order: by subject, and into study trails where
each step points to a course. The site only indexes; the videos stay on YouTube and belong to their authors.

On 2026-12-13 the catalog had 2,826 resources in 11 groups, 46 trails and 17 review decks with 442 cards. Books,
repositories and practice platforms are in it as complements to the courses. The interface is in Portuguese.

## What a visitor can do

Search the whole catalog, with accents and typos tolerated, and filter the results. Follow a trail step by step and
mark progress. Open the subject map, a graph where each line links a subject to the next one in study order. Review
cards with spaced repetition, or download a deck for Anki. Suggest a course through a form that writes the text of a
GitHub issue.

## How it is built

The catalog is YAML: one file per resource, plus the trails and the decks, all checked against JSON Schema. A
validation script looks for broken schemas, duplicate ids and dead links, and another writes the data file the browser
downloads once. Search, filters, the map (d3) and the trails run in the browser on that file.

Astro builds a static page for each trail, subject and resource, with title, description, canonical URL, Open Graph
and a sitemap, so search engines see the catalog without JavaScript. FastAPI serves the result and handles only what
needs a server. If the YAML is invalid, the build keeps the last good site.

The code also has sign-in with Google or GitHub (OAuth with PKCE) to keep progress on the server, with account export
and deletion, and a study assistant that answers with read-only access to the catalog. Both stay off until they are
configured.

Pages carry a strict CSP with no inline script or style. The container runs as a non-root user on a read-only file
system, and CI runs bandit, pip-audit and npm audit, plus a weekly link check.

## Limits

It depends on videos that other people publish and can delete. Part of the interface is still a single-page app that
is moving to Astro, and some trail steps have no resource yet.

The code is MIT; the catalog data (catalog, trails and decks) is CC BY 4.0. Those licenses do not cover the indexed
courses.
