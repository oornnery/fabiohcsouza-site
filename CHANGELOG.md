# Changelog

Format: [Keep a Changelog](https://keepachangelog.com/en/1.1.0/). Earlier versions are in the git tags (`git tag`,
`v1.20.4` and before); this file starts with the redesign.

## [Unreleased]

### Added

- Blog: a post may have a `cover` (an image in its `assets/`, with `cover_alt` per language) shown under the
  title; the eleven tool posts have one, a code block drawn in the site's dark theme.
- Blog: eleven browser tools (SIP URI parser, SIP message parser, SIP flow, SIP response codes, SDP inspector, codec
  calculator, VoIP bandwidth, VoIP quality, SIPp scenarios, subnet calculator, IP converter), each shown at the top of
  a post that names it with `tool:`; the posts are the parts of the series `labs`, all drafts for now. The tools run
  in the browser and send nothing to the server. Each has its form in `app/templates/labs/tools/`, its script in
  `js/labs/` and its logic tests in `tests/js/` (run by `node --test` through `tests/test_labs.py`). The portfolio's
  `/labs` and `/labs/<slug>`, where the tools first lived, redirect to those posts once they are published (404
  before).
- Blog: six more browser tools in the `sip-tools` series (Erlang B, SIP timers, DTMF events, digest calculator, dial
  plan tester, E.164 normalizer), and the SIP flow tool opens `.pcap` and `.pcapng` files, read in the browser.
- Blog: nine more guides in the series (registration, NAT and one-way audio, TLS and SRTP, hold, transfer and early
  media, caller ID headers, RTCP, codec negotiation, PBX logs, command-line clients); the older posts gained example
  input and output, and the series index lists everything by symptom.
- Portfolio: a rewritten `/about`.
- Projects: a catalog at `/projects` with search and category filters; cards for projects with a cover, rows for
  the rest; project pages with cover, gallery and a keyboard-navigable lightbox (`js/lightbox.js`). New front matter:
  `category`, `state`, `featured`, `priority`, `cover`, `cover_alt`, `gallery`, `labs`, `aliases`, and the
  `docs`, `demo` and `pypi` links. Six projects added: ardor, grade-livre, self-hosted, simple-phone, sonare, tuitela.
- Redirects: `/projetos`, `/sobre`, `/servicos` and `/contato` to the Portuguese pages, and `aliases` of a project
  (`/projects/ba-manager` to `/projects/abr-system`).
- Images: `python -m app images` writes WebP copies at 640 and 1280 px next to each content image; pages serve them in
  a `srcset`. The copies are git-ignored and built in the Docker `prod` stage.
- Blog: categories (`category:` in a post, `/category/<key>`), `/series`, related posts ("Keep reading"), `labs:` in a
  post (links to the published posts of those tools), the posts a project is mentioned in, a copy button and caption bar on code blocks (`js/code.js`),
  captioned images, and the `ladder` fence that draws a SIP ladder diagram as SVG.
- SEO: generated share images (`/og.png`, `/og/<kind>/<slug>.png`), an Atom feed at `/atom.xml`, project and post
  images in the sitemap, JSON-LD for the new pages and types, and a page audit in `tests/test_seo.py`.
- Docs: `CHANGELOG.md`, `docs/editorial/` (the backlog of posts to write) and new screenshots.

### Changed

- The home shows the work first (featured projects, with the latest posts in a side column); the long text
  about me moved to About.
- Design: new color tokens, type scale and layouts (`front`, `catalog`, `project`, `doc`), borders, boxes and
  badges removed, code highlight tokens with AA contrast; `docs/design.md` rewritten.
- The blog menu is Home, Posts, Series, Tags, Archive and Portfolio; `/timeline` is labeled "Archive".
- The role in `content/site.yml` is "Network & VoIP Engineer, Software Developer", with an `intro` for the home.
- `ba-manager` is now `abr-system`.
- The strings JavaScript needs reach a page scoped to the scripts it loads (`js_dict(lang, scripts)`).
- Screenshots in `docs/screenshots/` and in the `fabiohcsouza` project retaken.

### Removed

- The fixed `og-portfolio.png` and `og-blog.png` images (replaced by generated cards).
- Old templates (`portfolio/_about.html`, `ui/project_item.html`) and the project screenshots of the previous design.

### Fixed

- The `theme-color` set by `theme-init.js` matches the page background in both themes.
- Searching on `/projects` hides the sections left empty and ignores rows hidden by a filter.
