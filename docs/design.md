# Design

Both sites share one design. Every value lives in `app/static/assets/css/tokens.css`.

## Principles

- The work comes first: the home opens on three lines about me and then the projects, with real screenshots.
- No boxes: type, space, alignment and images organize the page. No borders around cards, no shadows, no badges or
  pills, no separators between list rows, no decorative icons.
- Each piece of information appears once per page. The long text about me is on About; career history is on LinkedIn.
- Neutral colors for almost everything; one accent (ember) for what is current or asks for an action; the signal
  colors only for status.
- AA contrast (text 4.5:1; focus ring, field lines and other UI 3:1), touch targets ≥ 24px (icon buttons 32px, 44px on
  touch screens), keyboard navigation, skip link, `prefers-reduced-motion`, nothing moves for more than 5 seconds
  on its own, hover colors only where a pointer can hover.

## Color

Neutral base: **zinc**. Accent: **ember**. Each color has a **text** variant (≥ 4.5:1 on the background) and a **ui**
variant (dots, underlines, focus).

| Color | Means | Where |
| --- | --- | --- |
| ember (`--accent`) | current / action | current nav item and filter, focus ring, hovers of links and titles, "open to work" dot, table of contents, text selection |
| green | the site is up | the wordmark LED (like the link light of network gear), sent messages |
| blue | information | language note, 503 pages |
| amber | attention | form errors, 4xx pages |
| red | errors of a browser tool, the like heart | |

Rules: color is never a block background; at most one color per element; the smallest text is `--faint`
(5.1:1 light, 6.0:1 dark). Ember text is 4.96:1 on the light background, 8.8:1 on the dark one.

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#fafafa` | `#09090b` | page |
| `--fg` | `#18181b` | `#fafafa` | titles, strong text |
| `--text` | `#3f3f46` | `#d4d4d8` | body |
| `--muted` | `#52525b` | `#a1a1aa` | secondary text, quiet links |
| `--faint` | `#6b6b74` | `#8e8e98` | meta, labels |
| `--line` / `--line-strong` | `#e4e4e7` / `#d4d4d8` | `#27272a` / `#3f3f46` | footer rule / underlines |
| `--code-bg` | `#f4f4f5` | `#18181b` | code, image placeholders |
| `--ember` / `-ui` | `#c2410c` / `#ea580c` | `#fb923c` / `#f97316` | also `--accent` / `--accent-ui` |
| `--green` / `-ui` | `#047857` / `#10b981` | `#34d399` | |
| `--blue` / `-ui` | `#0369a1` / `#7cc4ec` | `#7dd3fc` | |
| `--amber` / `-ui` | `#a16207` / `#f59e0b` | `#fcd34d` / `#fbbf24` | |

Each token is written once with `light-dark(light, dark)`. The scheme follows the system; the sun/moon toggle sets
`data-theme` and a cookie on the parent domain, so the portfolio and the blog share the choice.

## Type

| Use | Font | Size (token) |
| --- | --- | --- |
| headings, item and card titles | Fraunces (serif) | 38–44 the name on the home · 30–44 h1 · 20 h2 · 18 card titles |
| body | Geist | 16 base · 18 lead |
| nav, buttons, footer | Geist | 14 |
| dates, tags, project links, labels | Geist Mono | 12–13 |

Fonts are self-hosted (Fontsource, latin subset, OFL): no request leaves the domain. Two tokens pick the pairing:
`--font-heading` and `--font-body`. Labels are sentence case, never uppercase.

## Space and layout

- 4px grid: `--space-1` (4) … `--space-24` (96).
- Frame: `--page-max` 66rem (1056px, 960px of content), 48px side padding (24px on phones). Header, main and footer
  share it on every page, so all pages have the same width and the same edges. From
  1800px wide the root font grows to 17px and from 2400px to 19px, so the frame grows on big monitors without longer lines.
- Running text beside a side column keeps `--measure` (42rem, about 70 characters); everything else uses the whole frame.
- Breakpoints: **sm 560px**, **lg 1100px** (plain numbers: CSS can't use variables in `@media`).

| Layout (`main_class`) | Pages | Rule |
| --- | --- | --- |
| `front` | portfolio home | intro across; then projects (7fr) and the side column (3fr: latest posts) from lg; the side column sticks when the screen is at least 820px tall; without posts the projects take the whole width |
| `catalog` | /projects | search and category filters; one section per category, its cards and rows in one grid |
| `project` | /projects/<slug> | head at the measure; the cover up to the frame; text + a side column (tags, related tools and posts) from lg |
| `doc` | about, services, privacy | one column, the width of the frame, each h2 above its text; on About the photo sits beside the name, lead and place |
| `home` | blog home, posts (a post's tool sits under its header, at the measure) | the text at the measure + a side column on the right, from lg (below it, the bar under the header holds the table of contents) |
| `page` | the blog's lists, the newsletter, errors (the default) | one column, the width of the frame |

- Menus: the portfolio shows Home, Projects, Blog, About, Contact; the blog shows Home, Posts, Series, Tags,
  Archive (the `/timeline` page) and a link to the Portfolio. Services and Privacy are in the footer, and Services
  from the home's "open to work" line. RSS, language and theme close each header.
- Header below 800px (the widest nav, the blog in Portuguese, needs it): wordmark and a menu button; the links, then
  RSS / language / theme, open below (Esc or a tap outside closes). Without JavaScript everything stays visible.

## Components

| Component | Rule |
| --- | --- |
| **Wordmark** | green LED + `~/` + domain + `_`. On load the LED pulses a dotted ring twice and the caret (ember) blinks four times, then both rest; hover or focus lights `~/` and pulses the LED until the pointer leaves. On the first page of a visit the name is typed key by key (`wordmark.js`, once per tab session, skipped with reduced motion). The footer copy is still |
| **Project card** (`ui.project_card`) | a project with a cover: the image (whole, inside a 16:10 box, never cropped; hairline edge so a white screenshot does not melt into the page) → name → summary → category · Work · year and its links → tags. The title's link covers the card; links and tags stay clickable. Lazy except the first row of the home |
| **Project row** (`ui.project_row`) | a project without a cover (libraries, tools): meta on top, name, summary, tags and links; rows flow in columns like the cards |
| **Project links** (`ui.project_links`) | site, demo, docs, repo, PyPI, post, in that order, as mono text labels, each with its icon (`ui.out_link`). Links that leave the site open in a new tab |
| **Work** | professional or client work is marked by the word "Work" in the meta line, not a badge |
| **Item** (posts, tools) | meta → title [series] → summary → tags + links; rows are kept apart by space |
| **Section head** | title left, link right (`All →`) |
| **Category filters** | on /projects: links to the sections without JavaScript; with it they filter in place, keep `?c=<category>` in the address (back works) and mark the current one with `aria-current` and an ember underline |
| **Search** | underline field, ember ring on focus, result count, × to clear; filters as you type, `Esc` clears; sections left empty hide. Respects the category filter |
| **Lightbox** | a project's cover and gallery, and any image in a text (posts included) that is not already a link: a `<dialog>` with the image fitted to the screen, the alt text as caption, "2 / 5", ← → (keys, buttons or a swipe), × or Esc or a click outside to close, focus back on the thumbnail. Without JavaScript a thumbnail is a link to the full image |
| **Code block** | `<figure class="code">`: a caption bar with the file name (left) and the language, then the code on `--code-bg`; Pygments tokens use `--hl-*` colors in `code.css`, at least 4.5:1 on `--code-bg` in both themes. `code.js` adds a "Copy" button (not rendered without the clipboard API; "Copied" is announced in a live region) and makes anything wider than its box keyboard-scrollable, with a faded edge until the end is in view |
| **Ladder diagram** | the blog's `ladder` fence: an inline SVG on `--code-bg`, lifelines dashed, arrows in `--fg`, notes and media bands across all participants, 1xx labels muted, 2xx green, 4xx–6xx red, a lost message ends in a red ✕. It scrolls inside its box on narrow screens, and an `sr-only` list repeats the steps for screen readers |
| **Image caption** | an image alone in a paragraph with a title is a `<figure class="image">`; the title is the `<figcaption>` (mono, `--faint`) |
| **Gallery** | thumbnails at a fixed height (12rem, 9rem on phones) in their own proportions |
| **Forms** | underlined fields, mono labels, ember focus ring, amber error under the field that says how to fix it, "Sending…" state, honeypot; once sent, the message takes the focus. The contact form is on /contact and at the end of /services |
| **Tags** | mono, `#tag`. Blog tags open the Tags page; project tags open the Projects search |
| **Icons** | Lucide, stroke 1.75, in icon buttons (theme, language, menu, close), the search field, the back link, and before the label of a link that leaves the page: project links, the contact links of the home, About and Contact, the footer's Elsewhere column; icon-only controls carry `aria-label` and `title` |
| **Status dot** | the "open to work" line (home, About) and the code on error pages pulse twice with the LED's ring |

Templates: one component per file in `app/templates/ui/`, called as `ui.<name>(…)` from any template.

## Motion

150ms color transitions; the lightbox fades in over 150ms; LED pulse 2s (twice); caret blink 1s (four times).
Nothing loops on its own (WCAG 2.2.2). Everything stops under `prefers-reduced-motion`.

## Error pages

One template for every status. The code dot, the footer LED and the favicon take the status color: amber 4xx,
ember 5xx, blue 503 (maintenance). The header LED stays green.

## Labs kit

`css/labs/kit.css` styles every tool, shown under the header of its post (`tool:` in the front matter, loaded only
there); a tool adds its own `css/labs/<slug>.css` only for what the kit lacks. Wide results (tables, ladder diagrams)
scroll inside their wrap at the post's measure.

| Class | Use |
| --- | --- |
| `.lab` | the tool's `<section data-lab="<slug>">` |
| `.lab-form`, `.lab-field`, `.full` | a grid of underlined fields with a mono label; `.full` spans the row; `<small>` is the hint |
| `.lab-check` | a checkbox with its label |
| `.lab-actions` (with `.quiet`) | plain text buttons under the form |
| `.lab-out` | the result block, usually `aria-live="polite"` |
| `.lab-kv` | key and value rows (`dl`): a parsed URI, the fields of a subnet |
| `.lab-table`, `.lab-table-wrap`, `td.num` | tables of results and references, scrolling inside their wrap |
| `.lab-stats`, `.lab-stat` | a big number with its unit |
| `.lab-pre` | generated text, a command |
| `.lab-note`, `.lab-warn`, `.lab-ok`, `.lab-error` | a note, an amber warning, a green result, an amber error with `role="alert"` |
| `.lab-privacy` | the line under the tool saying it runs in the browser |

Colors come from the tokens; red is for the errors of a tool (see Color).

## Share images and icons

- **Open Graph:** 1200×630, drawn by `app/utils/og.py` in the dark theme from the site's own fonts: the site's card at
  `/og.png` (name and role; the blog: its name and tagline) and one per project and post at
  `/og/<kind>/<slug>.png` (label, title, summary, domain; a project's cover as an image on the right). They come
  in the language of the page. A post with `image: assets/cover.png` (1200×630) is shared with that image instead.
- **Favicon:** `~/` on a dark tile with the status LED; one file per status (`favicon.svg`, `-warn`, `-error`, `-maint`).
  `touch-icon.png` (180×180, square: iOS rounds it) is `favicon.svg` rendered for the iOS home screen, at `/apple-touch-icon.png`.

## Copy

Direct and specific, first person, short sentences: say what, with what. No stock phrases ("from design to
production", "passionate about…") and no punchlines built to sound clever. Portuguese is written, not translated
word for word.
