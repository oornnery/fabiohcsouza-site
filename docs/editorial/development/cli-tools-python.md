# Writing CLI tools in Python

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Writing CLI tools in Python |
| Working title (PT) | Escrevendo ferramentas de linha de comando em Python |
| Slug | `cli-tools-python` |
| Category | `automation` (Automation) |
| Tags | cli, python, argparse, uv, unix |
| Series | `python-libraries-and-clis`, part 2 |
| Project | `simple-phone` |
| Labs tools | none |
| State | outline |

## Reader and outcome

A developer writing a command others will script: after reading, they can design arguments, exit codes, output formats and distribution.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which of your CLIs (simple-phone, icmpx, `dots` in your dotfiles) is best designed, and which would you redo?
- Question: Why do exit codes matter in your VoIP tests?
- Question: argparse, click or typer: what do you use and why?

## Outline

1. Design: subcommands, flags, defaults that are safe, `--json` for machines, human output for people.
1. Exit codes as a contract: simple-phone's `call` returns 0 only when answered with audio, other codes for no media, failure and interruption.
1. stdout versus stderr, no output on success where Unix expects it, `--quiet`, `--verbose`.: 
1. Errors: one clear line, no traceback for expected failures.
1. Config: flags over environment over file, profiles (simple-phone uses account profiles).
1. Distribution: `[project.scripts]`, `uvx` to run without installing, shell completion.
1. Testing a CLI: invoking `main()` with arguments and checking output and codes.

## Material to collect

- Three real runs with output and exit codes from your tools.
- The `--help` output of one tool, as a design example.
- A small test for exit codes.

## References to check

- Python `argparse`: https://docs.python.org/3/library/argparse.html
- uv tools: https://docs.astral.sh/uv/
- Repository: https://github.com/oornnery/simple-phone

## Risks: what not to publish

- Examples that include real accounts or addresses; the `dots` internals with machine-specific paths.
