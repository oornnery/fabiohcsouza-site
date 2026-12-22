# FastAPI with server-side rendering

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | FastAPI with server-side rendering |
| Working title (PT) | FastAPI com renderização no servidor |
| Slug | `fastapi-ssr` |
| Category | `web` (Web & Systems) |
| Tags | fastapi, jinja2, ssr, csp, i18n |
| Series | none |
| Project | `fabiohcsouza` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer who wants a fast site without a front-end build: after reading, they can build pages with FastAPI and Jinja2, with a strict CSP, translations and plain forms.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why SSR and plain CSS and JavaScript, no build step, for this site?
- Question: What did strict CSP (no inline script or style) force you to change?
- Question: What would make you add a front-end framework?

## Outline

1. The shape: one FastAPI app, two sites chosen by an environment variable, Markdown content in `content/`.
1. Templates: Jinja2 with autoescape and `StrictUndefined`, one macro per file under `ui/`.
1. A page registry: one line gives the route, the sitemap entry, the menu link and the page test.
1. Security: a middleware that guards requests, strict CSP, rate limits, Turnstile on forms, signed links.
1. i18n with gettext and a test that fails when a string has no translation.: 
1. Forms with a plain POST and SQLite.: 
1. Progressive enhancement: small JS files that improve pages that already work.

## Material to collect

- Excerpts from the site repo (page registry, a template, the middleware) chosen so they do not reveal secrets.
- A before/after of the CSP header and a console error when you break it.
- Lighthouse or timing numbers you measured.

## References to check

- FastAPI: https://fastapi.tiangolo.com/
- Jinja: https://jinja.palletsprojects.com/
- MDN on Content-Security-Policy: https://developer.mozilla.org/docs/Web/HTTP/CSP
- The site's `docs/architecture.md` and `docs/security.md`

## Risks: what not to publish

- Settings, keys and anything in `.env`.
