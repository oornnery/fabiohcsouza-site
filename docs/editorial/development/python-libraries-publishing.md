# Developing and publishing Python libraries

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Developing and publishing Python libraries |
| Working title (PT) | Desenvolvendo e publicando bibliotecas Python |
| Slug | `python-libraries-publishing` |
| Category | `automation` (Automation) |
| Tags | python, packaging, pypi, uv, ci |
| Series | `python-libraries-and-clis`, part 1 |
| Project | `sipx` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer with a script worth sharing: after reading, they can structure a library, version it, test it, build a wheel and publish to PyPI from CI.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which of your libraries (sipx, icmpx, tuitela, simple-phone, pyardor) taught you the most about publishing?
- Question: What did you get wrong in a release (a missing licence, a wheel with the wrong files, a yanked version)?
- Question: What is your release routine?

## Outline

1. Layout: `src/` or flat, `pyproject.toml` with `[project]`, the build backend (hatchling, setuptools), `py.typed`, zero dependencies as a choice.
1. Versioning and a CHANGELOG; Python version policy and what a 3.14-only library costs you.: 
1. Quality gates: ruff, a type checker, tests, coverage as a signal only.
1. Building and checking: `uv build`, `twine check`, installing the wheel in a clean environment.
1. Publishing: TestPyPI first, then PyPI; trusted publishing from GitHub Actions (OIDC) instead of tokens.
1. Native wheels: when you need cibuildwheel (simple-phone ships PJSIP inside).
1. A licence is part of the release: note that one of your libraries has none yet.

## Material to collect

- A release you did from scratch for a throwaway package, with the CI log lines.
- Your real `pyproject.toml` excerpt for one project.
- The licence decision for the libraries that lack one.

## References to check

- Python Packaging User Guide: https://packaging.python.org/
- uv: https://docs.astral.sh/uv/
- PyPI trusted publishers: https://docs.pypi.org/trusted-publishers/

## Risks: what not to publish

- API tokens in logs or screenshots; private package indexes.
