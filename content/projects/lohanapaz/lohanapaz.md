---
title: Lohana Paz website
kind: work
category: web
updated: 2026-12-09
summary: A one-page portfolio for Lohana Paz, who works in advertising and audiovisual in São Paulo, built to start a WhatsApp conversation. Static Astro on Cloudflare.
tags: [astro, typescript, css, cloudflare]
site: https://lohanapaz.com
featured: true
priority: 30
cover: assets/home.png
cover_alt: The top of lohanapaz.com on a desktop, a dark section with the headline in a serif face, two buttons and three tilted video stills of her work.
gallery:
  - image: assets/mobile.png
    alt: The same headline on a phone, with the menu button at the top and the green WhatsApp button floating at the bottom right.
  - image: assets/services.png
    alt: The services section on a desktop, the heading on the left and three numbered services on the right, social strategy, visual direction and photo and audiovisual, above a card about event coverage.
---

Lohana Paz works in advertising, communication and audiovisual in São Paulo. Her site is a single page in Portuguese
that presents who she is, what she offers, her work and how a project goes, and every path on it ends in a WhatsApp
conversation. I built it and keep it running: the code, the Cloudflare account and the deploys. The content, the
videos and the ad account are hers.

## The page

The look is editorial: dark ink sections alternate with warm paper ones, headings in Bodoni Moda with an italic turn
in the hero, body text in Montserrat, colors around violet. In order: the hero with a reel of stills from her
projects, a strip of expertise, a statement band, about, services with an offer, the work, the process in steps and
the contact. The work section is a row of projects; each opens a modal with its gallery and the embedded video, and
a list of brands she has worked with sits below.

On a phone the type scales fluidly with `clamp()`, the menu folds into a button and a WhatsApp button floats over the
page. With reduced motion set in the system, the animations stay off.

## How it is built

Astro builds every page to static HTML. Each section is a component with its own CSS, kept in cascade layers, and a
small TypeScript script only where something moves: the menu, the project row, the modal and the reveal on scroll.
The copy and the projects are JSON content collections validated with zod, so a missing field or image fails the
build. There is no Tailwind and no front-end framework. The design tokens live in CSS and are mirrored in a JSON file;
a test fails if the two drift apart.

At build time the site also reads her latest public Vimeo uploads and adds them to the work, skipping videos that do
not allow embedding. The list refreshes on each deploy.

## Cloudflare

The files are served as static assets of a Cloudflare Worker. The only server code is one route that records clicks
(WhatsApp, Instagram, a project opened, a section reached) in Analytics Engine, with an origin check and a rate limit.
It stores the kind of click, the country and whether the visit came from a phone, with no cookie, IP or user id.
Visits are counted by Cloudflare Web Analytics, which uses no cookies. Each push runs type checks, tests and the build
on GitHub Actions, and Cloudflare deploys the Worker.

## Consent, speed and search

The Google Ads tag loads only after the visitor accepts cookies in the site's own banner, with Consent Mode defaults
set to denied. The choice can be changed from the footer, and a privacy page explains what is collected.

Images go through Astro's image pipeline: WebP in several widths with `srcset`, lazy below the fold. The variable
fonts are self-hosted, preloaded and paired with metric-matched fallbacks, and hashed assets are cached for a year.
For search there is a canonical URL, an Open Graph image, JSON-LD for a Person, a sitemap, robots.txt and an
`llms.txt` generated from the content.
