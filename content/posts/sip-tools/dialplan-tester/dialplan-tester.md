---
title: Dialplan pattern tester
summary: Tests a dialed number against Asterisk patterns and regular expressions.
cover: assets/cover.png
cover_alt: "Extension 2001 matches the Asterisk pattern _2XXX."
created: 2026-12-22
status: published
category: voice
tags: [SIP, Asterisk]
part: 17
tool: dialplan-tester
---

## What it does

You enter a number and one pattern per line. The tool says which patterns match and marks the most specific one. It runs in the browser.

## What it checks

- A line starting with `_` is an Asterisk pattern: `X` is 0 to 9, `Z` is 1 to 9, `N` is 2 to 9, `[1-5]` is a set, `.` is one or more characters, `!` is zero or more
- A line with only digits, `*`, `#` or a leading `+` is an extension, matched whole
- Any other line is a regular expression (JavaScript syntax), matched anywhere unless you use `^` and `$`
- The most specific match: an extension first, then the longest literal prefix, then the narrower set
- Numbers up to 64 characters and up to 200 lines

## How I use it

Before changing a dialplan, I paste the patterns of a context and try the numbers I care about. It shows me when a short pattern also catches a number meant for another route.

## References

- [Asterisk documentation, pattern matching](https://docs.asterisk.org/Configuration/Dialplan/Pattern-Matching/)
- [MDN, regular expressions](https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Regular_expressions)
