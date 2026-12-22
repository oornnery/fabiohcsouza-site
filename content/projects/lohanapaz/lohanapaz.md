---
title: Lohana Paz website
kind: work
category: web
updated: 2026-12-09
summary: Portfolio of Lohana Paz, who works in advertising and video in São Paulo.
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

The site of Lohana Paz, who works in advertising, communication and audiovisual in São Paulo. The goal is to present
her work and lead the visitor to a conversation on WhatsApp. I built the site and maintain the code and the deploys.

## What it delivers

- One page with the presentation, services, work, process and contact
- Each piece of work opens a modal with a gallery and video
- Her latest Vimeo videos come in on each deploy

## Architecture

Astro builds static HTML, served by a Cloudflare Worker. Each section is a component with its own CSS, and the texts
are content collections validated with zod. There is no Tailwind and no front-end framework.

## Challenges

Measuring clicks without a cookie: a route records the kind of click, the country and whether it came from a phone,
with no IP or identifier. The Google Ads tag loads only after the visitor accepts cookies.
