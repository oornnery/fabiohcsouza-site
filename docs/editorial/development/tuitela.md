# Tuitela: terminal UIs in pure Python

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Tuitela: terminal UIs in pure Python |
| Working title (PT) | Tuitela: interfaces de terminal em Python puro |
| Slug | `tuitela` |
| Category | `web` (Web & Systems) |
| Tags | tuitela, python, tui, elm-architecture, terminal |
| Series | `python-libraries-and-clis`, part 3 |
| Project | `tuitela` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A Python developer who wants terminal apps: after reading, they can write a model, an update and a view, and understand the diff renderer and the test driver.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why not Textual, Rich or prompt-toolkit? What did you want that they do not give?
- Question: What was the hardest part of rendering (diffing cells, input handling, Unicode width)?
- Question: How do you test a TUI, and what did the test driver catch?

## Outline

1. The model: an immutable `Model`, an `update` from messages to a new model, a `view` returning widgets.
1. Widgets that wire themselves: an `Input(m.draft)` found by identity, no binding code.
1. The render loop: events to message to model to view to diff to changed cells, synchronized output, a frame cap under floods.
1. Large lists and tables (the README says 100,000 rows) and dialogs as screens.: 
1. Testing: the driver that runs an app without a terminal; the numbers from the suite run on your machine.
1. Honest status: pre-alpha, API may change between minors, zero dependencies.

## Material to collect

- A 30-line app and a screen recording or screenshots.
- The test run: command and result on your machine.
- A measurement of a large table in your terminal if you quote performance.

## References to check

- PyPI: https://pypi.org/project/tuitela/
- Repository: https://github.com/oornnery/tuitela
- The Elm architecture: https://guide.elm-lang.org/architecture/

## Risks: what not to publish

- Claims copied from the README (comparisons with Textual, Ratatui, Bubble Tea) without your own tests.
