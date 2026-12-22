---
title: DTMF events (RFC 4733)
summary: Frequencies and event codes of the DTMF keys, and event duration in ms.
created: 2026-12-22
status: draft
category: voice
tags: [VoIP, RTP, DTMF]
part: 18
tool: dtmf-events
---

## What it shows

The 16 DTMF keys with their two frequencies and RFC 4733 event codes. It converts the event duration between RTP timestamp units and milliseconds, and the volume field to dBm0.

## Formulas

```
duration (ms) = duration (timestamp units) × 1000 / clock rate
level (dBm0)  = −volume

800 units × 1000 / 8000 Hz = 100 ms
volume 10 = −10 dBm0
```

## How I use it

In a capture, I open the telephone-event packets and read the event, the duration and the volume. I check the duration of the last packet, with the E bit set, to know how long the key lasted.

## References

- [RFC 4733, RTP payload for DTMF digits](https://www.rfc-editor.org/rfc/rfc4733).
- [ITU-T Q.23, technical features of push-button telephone sets](https://www.itu.int/rec/T-REC-Q.23).
