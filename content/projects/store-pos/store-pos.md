---
title: Store POS
kind: open_source
category: software
updated: 2025-12-22
summary: Desktop point of sale for a small shop, in Python and Flet.
tags: [python, flet, sqlmodel, sqlite]
repo: https://github.com/oornnery/Store-POS
---

Store POS is a point of sale for a small shop, written in Python with Flet. The goal is to run on a single computer,
with no server.

## What it delivers

- A checkout with product search, a cart, sales on hold and payment in cash, debit, credit or PIX
- Opening and closing the register, with cash withdrawals
- Stock with CSV import and export
- Customers, sales history and a dashboard with charts
- Admin and Cashier users, in Portuguese and English

## Architecture

Each screen is a view, the rules for sales, cash, stock and login live in services and the data in SQLite, with
SQLModel. It becomes a Windows executable with `flet pack`.
