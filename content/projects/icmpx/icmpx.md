---
title: icmpx
kind: open_source
category: networks
year: 2025
updated: 2025-10-15
summary: A Python library that sends ICMP echo over raw sockets for ping and traceroute, with a Textual terminal UI on top.
tags: [python, icmp, raw-sockets, textual, rich]
featured: true
priority: 90
cover: assets/ping-tui.png
cover_alt: The ping view of the icmpx terminal UI, pinging 8.8.8.8 with a live sent, received, loss and RTT summary.
gallery:
  - image: assets/ping-tui.png
    alt: The ping view, with one reply per row and the sent, received, loss, min, avg and max summary at the bottom.
  - image: assets/multiping-tui.png
    alt: The MultiPing view, four probes each to 8.8.8.8 and 1.1.1.1, with a summary line per host.
repo: https://github.com/oornnery/icmpx
pypi: https://pypi.org/project/icmpx/
labs: [subnet-calculator, ip-converter]
---

icmpx builds the ICMP Echo Request itself, sends it over a raw socket and parses the IP and ICMP headers of the
reply, so ping and traceroute results come back as Python dataclasses instead of text scraped from the system tools.

```python
from icmpx import Client

with Client(timeout=1.5) as client:
    for result in client.ping("8.8.8.8", count=3):
        if result.error:
            print(f"{result.request.addr}: {result.error}")
        else:
            print(f"reply from {result.reply.received_packet.ip_header.src_addr} in {result.reply.rtt:.2f} ms")
```

## The library

`Client` opens the socket and closes it on exit. `probe()` sends one packet with a chosen TTL, payload size and
timeout; `ping()` repeats it; `traceroute()` raises the TTL from 1 until the target answers, with ICMP echo probes
(not UDP). Replies are matched by ICMP identifier and sequence, including the original echo quoted inside a Time
Exceeded message. The identifier is random per client, so two clients running at once don't take each other's
replies. Reverse DNS is optional, per call or as the client default. Without `CAP_NET_RAW` it raises
`RawSocketPermissionError`.

## The terminal UI

`uvx icmpx` opens a Textual app with four views: ping with a running loss and RTT summary, MultiPing for several
hosts in one view, traceroute, and MTR, which keeps cycling through the hops and updates loss, min, avg and max for
each. MultiPing probes the hosts one after another, not in parallel. `uvx icmpx --bootstrap-cap` runs
`sudo setcap cap_net_raw+ep` on the Python interpreter, checks it with `getcap` and then opens the UI.
`examples/mtr.py` is the MTR view as a Rich live table.

## Limits

Linux only, including WSL, and IPv4 only. It needs root or `CAP_NET_RAW`. The socket is blocking; the UI runs probes
in threads. `AsyncClient` is an empty placeholder, and there are no tests. Loss and min/avg/max are computed in the
UI and the example, not in the library. The last release is 0.1.6, from October 2025, under the MIT license.
