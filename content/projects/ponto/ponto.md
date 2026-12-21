---
title: ponto
kind: open_source
category: ai
updated: 2026-09-11
summary: "An unofficial command-line client for the Secullum Ponto Web employee portal: the timesheet, bulk adjustments and absence justifications from the terminal."
tags: [python, cli, typer, httpx, rich]
repo: https://github.com/oornnery/ponto
---

ponto reads the timesheet, sends adjustments and files justifications on the Secullum employee portal (Central do
Funcionário) without opening the browser. It is an unofficial client: it talks to the portal's own web API, whose contract I read from the
portal's public JavaScript, so it can break when Secullum changes that API.

## Commands

- `status` shows the timesheet for a period. A request still waiting for approval is marked with `*`, so it is not
  mistaken for a recorded punch, and an unknown punch label is listed below the table instead of being dropped.
- `adjust` plans the adjustments for a period and sends them. It skips filled days, days off the schedule, weekends,
  holidays and days that already have a request. If one submission fails, the batch stops.
- `justify` lists the absence reasons, searches them and files a justification for a date.
- `requests` lists the requests already sent, with their reason and note.
- `setup` writes the settings file. `status` and `requests` also print JSON with `--json`.

Always look at the plan first:

```bash
uv run ponto --env .env adjust \
  --start 2026-07-28 \
  --end 2026-08-24 \
  --note "Ajuste" \
  --dry-run
```

## How it is built

Python with Typer for the commands, Rich for the tables and httpx for the API. Settings come from flags, `--env`, the
environment, a local `.env` or `~/.config/ponto/settings.toml`, in that order. The tests run against a fake of the API,
and CI runs pytest, ruff and ty on Python 3.13 and 3.14.

The credentials sit in plain text in `.env` or the TOML file. The README is in Portuguese only.
