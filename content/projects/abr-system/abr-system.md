---
title: ABR System
kind: work
category: voip
updated: 2026-11-09
summary: An internal web app that keeps a carrier's interconnection tickets with ABR Telecom in sync, tracks each deadline and links the tickets to Jira and Slack.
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

Brazilian carriers report faults and changes on the interconnection between their networks through a ticketing
service run by [ABR Telecom](https://www.abrtelecom.com.br/servicos/outras-solucoes/ba%27s-de-interconexao). Each
ticket is a BA (boletim de alteração), and each has a deadline. An operations team works two queues there: the BAs it
opened against other carriers and the BAs other carriers opened against it.

I built this application so a team can work both queues in one place, see every deadline and follow up in the tools it
already uses. It is an internal tool for one team, not a product.

## What it does

It reads the tickets from ABR's official SOAP web service, keeps a local copy and records each change as an event.
Operators open, update, reopen and close BAs from it, one at a time or in bulk, and can import tickets that were
already closed. Templates fill in the text of a new BA, and each user can keep their own.

A BA can open an issue in Jira and stay linked to it: comments go both ways, and when the BA reopens, the issue moves
back through its workflow. Notices go out by e-mail and to Slack. The SLA of each ticket is tracked, and when
escalation is turned on, e-mails go out at each level as the deadline gets closer.

## Automations

Rules are drawn in a visual editor as a graph: a trigger, conditions with if/else branches, and actions such as
commenting on the Jira issue or posting to Slack. A rule fires on a ticket event, on a schedule or on a system event.
It runs once per event, a failed action is retried a limited number of times, and every run is kept in a log with its
result. Rules and message templates export to YAML and import back, which makes them easy to review and copy.

## Dashboard and administration

The dashboard charts tickets and SLA over 7, 30 or 90 days, and a wall-display mode puts it on a screen in the
operations room. Lists filter and sort, copy as a table and export to CSV or Excel.

Admins manage users and decide, feature by feature, who can use what. Actions go to an audit log that can be exported,
and the application logs mask credentials.

## How it is built

The backend is Python with FastAPI, SQLModel and Alembic. Pages are rendered on the server; Preact with TypeScript
runs only where the page needs it: the charts in ECharts, dialogs, table controls and the automation editor, built on
React Flow. Most of the interface is plain HTML, so there is less JavaScript to ship and to test.

For development it runs offline against simulated ABR, Jira and Slack services, so a change can be tried without
touching a real ticket.

## Limits

It was made for one team; it is not multi-tenant. It needs ABR credentials to be of any use, and some of ABR's own
rules limit what the web service allows.
