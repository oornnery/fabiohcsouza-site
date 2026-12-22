---
title: icmpx
kind: open_source
category: networks
year: 2025
updated: 2026-12-21
summary: Ping and traceroute in Python, with a terminal UI and a desktop UI.
tags: [python, icmp, raw-sockets, tuitela, ardor]
featured: true
priority: 90
cover: assets/gui.png
cover_alt: The icmpx desktop UI in the dark theme after 40 pings to 1.1.1.1, with sent, loss, average and min/max cards and a latency chart.
gallery:
  - image: assets/gui-light.png
    alt: The same ping page in the light theme, with the latency chart in orange.
  - image: assets/gui-settings.png
    alt: The settings page of the desktop UI, with timeout, payload size and ping interval, the hops and probes of traceroute and MTR, the theme and the keyboard shortcuts.
repo: https://github.com/oornnery/icmpx
pypi: https://pypi.org/project/icmpx/
labs: [subnet-calculator, ip-converter]
---

icmpx does ping and traceroute over ICMP in Python, on Linux, Windows and macOS. The goal is to use the same library
in a script, in the terminal and in a window.

## What it delivers

- `icmpx.ping`, `icmpx.traceroute` and `icmpx.probe` for scripts, and a `Client` that keeps the socket open
- A command line: `uvx icmpx@latest ping 1.1.1.1`
- A terminal UI and a desktop UI with Ping, Multi-ping, Traceroute and MTR

## Architecture

The library returns `Reply`, `Hop` and `Stats`. The terminal UI is made with [tuitela](/projects/tuitela) and the
desktop one with [Ardor](/projects/ardor), both on top of the same library.

## Challenges

Each system opens ICMP its own way. Windows uses the system's ICMP API and macOS the unprivileged socket. On Linux it
tries the unprivileged ping socket and falls back to the raw socket, which needs root or `CAP_NET_RAW`.
