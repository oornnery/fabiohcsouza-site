# Building Python interfaces with Ardor

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Building Python interfaces with Ardor |
| Working title (PT) | Construindo interfaces em Python com o Ardor |
| Slug | `ardor-python-interfaces` |
| Category | `web` (Web & Systems) |
| Tags | ardor, python, ui, pywebview, desktop |
| Series | `building-sonare`, part 2 |
| Project | `ardor` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A Python developer who wants a desktop UI without writing JavaScript: after reading, they can build a small stateful app with Ardor and know how it works inside.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why another UI toolkit when Qt, Textual, NiceGUI and Flet exist? What did each cost you?
- Question: What did you build with it besides Sonare?
- Question: What does a developer lose by keeping all state in Python?

## Outline

1. The model: frozen state, event handlers returning a new state, a `view(state)` that yields components, a diff by `key=` that sends patches.
1. Transport: pywebview in native mode with no port, the `--web` mode with SSE and POST on localhost, a token per run.
1. A first app step by step: state, a handler, a view, a list with keys.
1. Tables with slices for large data; theme through CSS variables; t-strings for escaped HTML (Python 3.14, PEP 750).: 
1. Testing without a window, because state lives in Python.: 
1. Measurements: the README quotes timings for the diff; re-run them on your machine before quoting.
1. Limits: pre-1.0 API, Python 3.14 only, public docs only in the repo.

## Material to collect

- A minimal app (about 40 lines) that you ran, with screenshots in native and `--web` mode.
- A re-run of the README's diff timing and of a table with many rows, with the commands.
- Why a rejected alternative was rejected, with a short test if you have one.

## References to check

- PyPI: https://pypi.org/project/pyardor/
- Repository: https://github.com/oornnery/ardor
- PEP 750: https://peps.python.org/pep-0750/

## Risks: what not to publish

- The README's comparisons with other projects (Pinga) that are not in this repo: only quote what you can reproduce.
