---
title: Store POS
kind: open_source
category: software
updated: 2025-12-22
summary: "A desktop point of sale for a small Brazilian shop, in Python and Flet: checkout with PIX and installments, cash sessions, stock and a sales dashboard."
tags: [python, flet, sqlmodel, sqlite]
repo: https://github.com/oornnery/Store-POS
---

A point of sale for a small shop, written in Python with Flet, which draws the interface with Flutter. It runs on one
computer, keeps its data in a local SQLite file and packs into a Windows executable with `flet pack`. The interface is
in Portuguese and English.

## What works

At the checkout you search products, build the cart, put an order on hold and resume it later, and take cash, debit,
credit with installments or PIX. The cash register opens and closes sessions and records cash drops (sangria). The
dashboard charts the sales trend and splits sales by payment method.

Stock has products and categories, with CSV import and export from a template. There are screens for customers and
for the sales history, and settings for the theme, the language, the users and the company's details. Users are
Admin or Cashier, and passwords are hashed with bcrypt.

## How it is built

Each screen is a view; the rules for sales, cash, stock and login live in services; the tables are SQLModel models over
SQLite.

## Limits

There is no receipt printing and no fiscal invoice (NF-e). Held orders live in a JSON file, not in the database. There
are no tests and no CI, and the history is a single commit. Printer and barcode scanner support, reports and cloud
sync are on the roadmap, not in the code.
