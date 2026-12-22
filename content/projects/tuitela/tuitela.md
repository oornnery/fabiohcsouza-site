---
title: tuitela
kind: open_source
category: libraries
state: experimental
updated: 2026-11-28
summary: Terminal UI library in pure Python.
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

tuitela is a Python library for terminal interfaces. The goal is to write a terminal app with a model, an `update`
and a `view`, on the standard library alone.

## What it delivers

- Layout, forms, lists, tables and trees, Markdown, charts, canvas, images and diagrams
- A modal editor in the style of Vim and a node editor
- Dialogs, background jobs with progress and cancel, mouse and 13 themes
- A `Tester` that runs the app without a terminal and a gallery with 63 pages: `uvx tuitela`

## Architecture

The state is a frozen dataclass. A key, a click, a timer or a finished job becomes a message, `update` returns the
next model and `view` draws the model as a tree of widgets.

## Challenges

Only the terminal cells that changed are written, and lists and tables draw only the visible rows. A widget such as
`Input(m.draft)` takes its state straight from the model: the App finds where that state lives and writes the value
back, with no binding code.

The terminal UI of [icmpx](/projects/icmpx) is made with tuitela.
