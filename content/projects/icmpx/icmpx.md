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

icmpx is ICMP ping and traceroute for Python, on Linux, Windows and macOS. It has plain functions for scripts, a
`Client` for loops, and a command line with a terminal UI and a desktop UI.

```python
import icmpx

for reply in icmpx.ping("1.1.1.1", count=3):
    print(reply)

for hop in icmpx.traceroute("1.1.1.1"):
    print(hop)
```

## The library

`icmpx.ping`, `icmpx.traceroute` and `icmpx.probe` each open their own socket and close it when they return. For
several calls I use `Client`, which keeps one socket open until the `with` block ends.

- `Reply` has `target`, `addr`, `rtt` in ms (`None` on timeout), `ttl`, `type`, `ok` and `error`.
- `Hop` has `ttl`, `replies`, `addr` and, with `resolve_dns=True`, `hostname`.
- `Stats` adds replies up with `add(reply)` and gives `sent`, `received`, `loss`, `min`, `avg`, `max` and `stdev`.

## Command line

```bash
uvx icmpx@latest                  # terminal UI
uvx icmpx@latest ping 1.1.1.1 -c 4
uvx icmpx@latest trace 1.1.1.1
```

## The two UIs

Both have the same four tools: Ping, Multi-ping, Traceroute and MTR.

- The terminal UI is built on [tuitela](/projects/tuitela). It has live charts, a command palette, 13 themes,
  settings, and `ctrl+s` saves a report of the last run as `.txt` and `.svg`.
- The desktop UI is built on [Ardor](/projects/ardor). It has a latency chart, a command palette, light, dark and
  system themes and a settings page. It needs Python 3.14 and the `desktop` extra: `pip install 'icmpx[desktop]'`.

Settings and theme last for the session in both.

## Permissions

Windows uses the system ICMP API and needs no administrator rights. macOS uses its unprivileged ICMP socket and
needs no root. On Linux it tries the unprivileged ping socket first, which works when your group is in
`net.ipv4.ping_group_range`, and falls back to a raw socket, which needs root or `CAP_NET_RAW`. If neither works it
raises `SocketPermissionError`.

## Limits

The library needs Python 3.11 or newer. 0.2 replaced the objects of 0.1 and kept no alias: `AsyncClient` is gone, so
from async code I call `Client` from a thread. It is at version 0.2.2, under the MIT license.
