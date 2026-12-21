---
title: Ardor
kind: open_source
category: libraries
state: experimental
updated: 2026-12-21
summary: A Python library for desktop apps with the shadcn look, where the state and the view are Python and a pywebview window only draws.
tags: [python, pywebview, javascript, desktop, shadcn]
featured: true
priority: 20
cover: assets/showcase.png
cover_alt: The Ardor component showcase in the dark theme, with the component list on the left and the Kanban page showing its import line, Preview and Code tabs and a three-column board.
gallery:
  - image: assets/admin.png
    alt: Aurora, the store admin example, in the light theme, with revenue, orders, average order and cancellation cards, an area chart of revenue by channel and a list of recent orders with sample names.
  - image: assets/projects.png
    alt: Pillar, the project manager example, in the dark theme, with a Kanban board of four columns, an assignee filter and a Tour button.
  - image: assets/datatable.png
    alt: A DataTable of 5,000 sample orders with a filter field, a column picker, checkboxes, sortable headers, status badges and pagination.
  - image: assets/charts.png
    alt: The charts example, with an area chart of visitors, a line chart of revenue and cost, a bar chart and horizontal bars of browser share.
  - image: assets/panel.png
    alt: The Panel example in the dark compact mode, with request, response, error and latency counters and a list of five servers on private addresses with their status.
repo: https://github.com/oornnery/ardor
pypi: https://pypi.org/project/pyardor/
---

With Ardor I write a desktop app as a Python `State` and a `view` function. The window comes from pywebview and
nothing listens on a port; the same app opens in the browser with `--web`. The package on PyPI is `pyardor`, the
import is `ardor`, and it needs Python 3.14.

```python counter.py
from ardor import App, Button, Column, Row, State, Switch, Text, toast


class Counter(State):
    count: int = 0
    dark: bool = False

    def inc(self) -> None:
        self.count += 1  # inside a handler the state accepts assignment

    def reset(self) -> None:
        self.count = 0
        toast("Reset")  # effects are plain functions


def view(s: Counter):
    with Column(align="center", gap=4):
        yield Text(str(s.count), size="xl")
        with Row():
            yield Button("Reset", on_click=Counter.reset, variant="ghost")
            yield Button(icon="plus", on_click=Counter.inc, tooltip="Increase")
        yield Switch(Counter.dark, "Dark")  # bound to the field: reads and writes by itself


App(Counter(), view, title="Counter").run()  # --web opens in the browser
```

`uvx --from "pyardor[qt]" ardor-demo` opens the showcase: every component with a preview, its
variations, the code and a property table, searchable with Ctrl+K, and a panel that changes the theme live.

## How it works

A `State` is a frozen dataclass. Each event gets a draft, the handler changes it and it is frozen again; an error
in the handler throws the draft away, so the state is never half written. Events run one at a time on a worker
thread, `async def` handlers run on their own loop, and `background()` sends slow work to a thread pool.

After each event the whole view runs again and Python diffs the new tree against the old one by `key=`. Only the
patches go to the window as JSON: in native mode through pywebview's `js_api` and `evaluate_js`, in web mode
through Server-Sent Events and POST on 127.0.0.1 with a token per run, using only the standard library. The renderer
is plain JavaScript with no framework. Large tables stay out of the tree: the JavaScript asks Python for the slice of
rows on screen.

The decisions behind it, recorded with the measurements in `docs/design.md`:

- Diffing the whole view is simpler than per-field reactivity, and it measured 0.6 ms for about 300 nodes and 7 ms
  for about 3,000. `lazy()` skips expensive subtrees.
- With the diff done in Python, React or signals in the WebView would repeat the same work.
- Select, Combobox, menus and the command palette are my own JavaScript on the native `<dialog>` and `popover`, one
  dependency less than Zag.js and Floating UI.
- `Html(t"<p>{name}</p>")` escapes each value by context (text, attribute, URL, `on*=`). Those t-strings (PEP 750)
  are why it requires Python 3.14.
- The theme is CSS variables with shadcn's names, generated in Python. A contrast below AA shows up as a warning in
  the log.

## What it has

Layout, inputs, overlays, a DataTable with virtual rows, charts drawn as SVG in Python, a chat, a block editor and a
Markdown editor, a whiteboard, a flow editor, Kanban, Gantt and calendars, plus Mermaid, Leaflet, xterm.js and
CodeMirror bundled. Apps can have several pages with a shared layout, several windows on the same state, a frameless
window with its own title bar and a native menu with shortcuts. `ardor.testing.Tester` drives an app without a
window. Any app accepts `--dev` for hot reload that keeps the state, and `--screenshot` to save a PNG. The images on this page
come from the repository's screenshot script.

```python
from ardor.testing import Tester

t = Tester(App(Todo(), view))
t.type("entry", "Bread")  # by key= or by text
t.click("Add")
assert t.state.tasks[-1].title == "Bread"
```

## Limits

Version 0.0.38, and minor versions still break the API. It is developed on Linux with Qt WebEngine (`pyardor[qt]`),
which makes the install heavy: the README measures 571 to 616 MB of memory for an app with 500 servers, and a PyInstaller
build, tested only on Linux, comes to 639 MB. On Windows and macOS the window opens and the click tests pass in CI,
but file drop, a second window and packaging are untested there. There is no system tray, no system notifications and
no mobile mode. Web mode serves one user per process with no login, so it is not a way to publish a site. No test with
a screen reader has been done yet.

[Sonare](/projects/sonare), my SIP softphone, is built on Ardor.
