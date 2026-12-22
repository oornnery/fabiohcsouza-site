---
title: ABR System
kind: work
category: voip
updated: 2026-11-09
summary: Internal app that syncs a carrier's interconnection tickets with ABR Telecom, Jira and Slack.
tags: [python, fastapi, preact, typescript, automation]
featured: true
priority: 50
aliases: [ba-manager]
cover: assets/dashboard.png
cover_alt: The dashboard over the last 30 days, with ticket counts by side and by SLA, a line chart of tickets opened per day and the latest tickets. All data is fictional.
gallery:
  - image: assets/tickets.png
    alt: The list of tickets opened against the operator, each with its status, whether it is inside or outside the SLA, the type, the other operator and the linked Jira issue.
  - image: assets/ticket-detail.png
    alt: The page of a closed ticket, with its fields, the SLA state and the status history from open to resolved to closed.
  - image: assets/automation-editor.png
    alt: The visual automation editor with a rule of three nodes, a trigger when a ticket leaves the SLA, a filter for tickets with a linked Jira issue and an action that comments on that issue.
---

ABR System is an internal application for the interconnection BAs (change tickets) of
[ABR Telecom](https://www.abrtelecom.com.br/servicos/outras-solucoes/ba%27s-de-interconexao). The goal is for an
operations team to handle in one place the BAs it opened and the ones it received, with the deadlines in view.

## What it delivers

- Open, change, reopen and close BAs, one at a time or in bulk
- Integration with Jira, e-mail and Slack
- SLA tracking with escalation
- Automations drawn in a visual editor, with a trigger, conditions and actions
- A dashboard with charts, permissions per resource and an audit log

## Architecture

The backend is Python, with FastAPI, SQLModel and Alembic. It reads the BAs through ABR's SOAP web service, keeps a
local copy and records each change as an event. Pages are rendered on the server; Preact with TypeScript is used only
in the charts, the dialogs and the automation editor.

## Challenges

Testing without touching a real BA: in development the application runs offline against simulated ABR, Jira and
Slack. An automation rule runs once per event, and an action that fails is retried a limited number of times.
