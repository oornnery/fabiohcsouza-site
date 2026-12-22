---
title: Erlang B calculator
summary: Offered load, blocking probability and trunks for a target blocking.
cover: assets/cover.png
cover_alt: "Ten Erlangs offered to 18 channels, with about 0.71 percent blocking."
created: 2026-12-22
status: published
category: voice
tags: [VoIP, Erlang]
part: 28
tool: erlang-b
---

## What it calculates

The offered load in erlangs from the calls in the busy hour, the blocking probability with a number of trunks, and the number of trunks for a target blocking.

## Formulas

```
A     = calls per hour × average duration (s) / 3600
B(0)  = 1
B(n)  = A × B(n−1) / (n + A × B(n−1))

200 calls/h × 180 s / 3600 = 10 erlangs
B(10 erlangs, 17 trunks) = 1.29 %
B(10 erlangs, 18 trunks) = 0.71 %   → 18 trunks for 1 %
```

Erlang B assumes random call arrivals and no queue: a blocked call is lost.

## How I use it

I take the calls and the average duration of the busiest hour from the CDR. I set the target blocking and compare the result with the channels the trunk has.

## References

- [ITU-T E.501, estimation of traffic offered in the network](https://www.itu.int/rec/T-REC-E.501).
- [ITU-T E.520, number of circuits in automatic operation](https://www.itu.int/rec/T-REC-E.520).
