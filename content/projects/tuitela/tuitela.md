---
title: tuitela
kind: open_source
category: libraries
state: experimental
updated: 2026-11-28
summary: A pure-Python library for terminal UIs where the app is one immutable model, an update function and a view that widgets wire to on their own.
tags: [python, tui, terminal, elm-architecture]
featured: true
priority: 70
cover: assets/gallery-form.png
cover_alt: The tuitela component gallery on its Form page, with a name field, a notes area, a switch, a select and a checkbox, in the tokyo-night theme.
gallery:
  - image: assets/monitor.png
    alt: The monitor example, with gauges for CPU, cores, memory, network, disks and system, and a filtered process table with simulated data.
  - image: assets/editor.png
    alt: The modal editor example open on counter.py with syntax highlighting and a :%s substitution typed in command mode.
  - image: assets/pipeline.png
    alt: The pipeline example, a node editor with Number, Add, Negate, Multiply and Result boxes wired into a dataflow.
  - image: assets/stress.png
    alt: The stress example running a 100,000-row table, a log at 5,000 lines per second, charts and a Markdown panel, with the frame meter at the top.
repo: https://github.com/oornnery/tuitela
pypi: https://pypi.org/project/tuitela/
---

In tuitela the state of an app is one frozen dataclass. A key, a click, a timer or a finished job becomes a message,
`update` turns it into the next model, and `view` draws that model as a tree of widgets. Only the terminal cells that
changed are written. It runs on Python 3.10+ with the standard library and nothing else.

```python counter.py
from tuitela import App, Button, Center, Col, Footer, Model, Panel, Row, markup


class Counter(Model):
    count: int = 0


def inc(m: Counter) -> Counter:
    """add"""
    return m.set(count=m.count + 1)


def dec(m: Counter) -> Counter:
    """subtract"""
    return m.set(count=m.count - 1)


def view(m: Counter):
    color = "$success" if m.count >= 0 else "$error"
    with Center(grow=1), Panel(title="Counter", padding=(1, 3)), Col(gap=1):
        yield markup(f"value: [bold {color}]{m.count}[/]")
        with Row(gap=2):
            yield Button("−", on_click=dec)
            yield Button("+", on_click=inc, variant="primary")
    yield Footer()


if __name__ == "__main__":
    final = App(Counter(), {"+": inc, "-": dec}, view).run()
    print(f"ended at {final.count}")
```

![The counter example: a panel with the value and − and + buttons, changing as they are pressed](assets/counter.gif)

## Widgets that wire themselves

`Input(m.draft)` gets its state straight from the model. The App finds where that state lives, sends it the keys and
writes the new value back, so there is no binding code. Callbacks are named functions, and an action on one item of a
list passes `value=` instead of a lambda. Dialogs (confirm, choose, prompt, find, pickers for files, dates and colors)
are effects that call a function with the answer. Background jobs report progress and can be cancelled.

![The todo example: a task list with an input for a new task and the keys in the footer](assets/todo.gif)

## What is in it

The catalog has layout containers, form inputs, a Vim-like modal editor, lists, tables and trees that draw only the
visible rows, Markdown, charts, gauges, a canvas, images, QR codes, diagrams and a node editor. There are 13 themes,
mouse with drag and selection, bracketed paste, the kitty keyboard protocol and inline apps that don't take the whole
screen. `uvx tuitela` opens a gallery of 63 pages, one per part of the catalog.

`Tester` runs the whole app without a terminal, which is how the test suite and the snapshots work:

```python
t = Tester(App(Signup(), signup_view), (60, 12))
t.click("name").type("Ada").press("enter")
assert t.model.saved == ("Ada",) and "saved" in t.toasts
```

The GIFs and screenshots on this page come from the project's own recordings of the examples.

## Status

Version 0.3.2, marked pre-alpha: the API can change in any minor version before 1.0. Scroll regions, the kitty
keyboard and images, focus events and the OSC 52 clipboard were tested in tmux and a VT emulator, not yet in kitty,
WezTerm, iTerm2 or GNOME Terminal. A Windows console driver exists but still needs testing on real Windows terminals,
and the embedded terminal widget runs only on Linux and macOS. MIT license.
