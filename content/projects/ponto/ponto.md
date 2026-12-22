---
title: ponto
kind: open_source
category: ai
updated: 2026-09-11
summary: Unofficial command-line client for Secullum Ponto Web.
tags: [python, cli, typer, httpx, rich]
repo: https://github.com/oornnery/ponto
---

ponto is a command-line client for Secullum's Central do Funcionário, a Brazilian time-clock portal. The goal is to
read the timesheet, send adjustments and file justifications without opening the browser.

## What it delivers

- `status` shows the timesheet for a period
- `adjust` builds the plan of adjustments and sends it, with `--dry-run` to check first
- `justify` files the justification for a date
- `requests` lists the requests already sent

## Architecture

Python with Typer for the commands, Rich for the tables and httpx for the API.

## Challenges

It is an unofficial client: I read the API contract in the portal's public JavaScript, and it can break when
Secullum changes it. The tests run against a fake version of the API.
