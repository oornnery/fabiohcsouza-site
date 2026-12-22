---
title: SIP timer calculator
summary: Retransmission times and RFC 3261 timers from T1, T2, T4 and the transport.
cover: assets/cover.png
cover_alt: "Elapsed times for the first UDP REGISTER retransmissions with T1 at 500 ms."
created: 2026-12-22
status: published
category: voice
tags: [SIP, VoIP]
part: 14
tool: sip-timers
---

## What it calculates

When an INVITE and a non-INVITE request are retransmitted over UDP, when the transaction gives up, and the value of timers A, B, D, E, F, G, H, I, J and K.

## Formulas

```
Timer A, E, G = T1, then doubles   (E and G stop growing at T2)
Timer B, F, H = 64 × T1
Timer D       ≥ 32 s on UDP
Timer J       = 64 × T1 on UDP
Timer I, K    = T4 on UDP
D, I, J, K    = 0 on a reliable transport

T1 = 500 ms: Timer B = 64 × 500 ms = 32 s
INVITE retransmitted at 0.5, 1.5, 3.5, 7.5, 15.5 and 31.5 s
```

## How I use it

In a capture with a repeated INVITE, I compare the time between the copies with this table. If they double from T1, the sender is getting no response, and I look for where the packet or the answer is lost.

## References

- [RFC 3261, section 17 and Table 4](https://www.rfc-editor.org/rfc/rfc3261#section-17).
