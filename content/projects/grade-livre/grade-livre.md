---
title: Grade Livre
kind: open_source
category: web
updated: 2026-12-13
summary: Catalog of free YouTube courses, organized into study tracks.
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

Grade Livre is a curation of open courses on YouTube, from USP, Unicamp, Univesp, UFMG, MIT, Stanford and others. The
goal is to put in order courses that are scattered across channels and playlists. The site only indexes; the videos
stay on YouTube and belong to their authors. The interface is in Portuguese.

It has 2,826 materials, 46 tracks and 442 review cards.

## What it delivers

- Search across the whole catalog, with filters
- Study tracks with progress, where each step points to a course
- A map of subjects in study order
- Review with spaced repetition and decks for Anki

## Architecture

The catalog is YAML validated with JSON Schema, one file per material. Astro builds a static page for each track,
subject and material, and FastAPI serves the result. Search, filters and the map run in the browser.

## Challenges

The catalog depends on videos other people can delete, so CI checks the links every week. If the YAML is invalid,
the build keeps the last good site.
