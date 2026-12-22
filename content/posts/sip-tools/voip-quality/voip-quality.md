---
title: VoIP call quality (E-model)
summary: Estimates R and MOS of a call from delay, jitter and loss.
cover: assets/cover.png
cover_alt: "A Python function that converts R to MOS; R 93.2 gives 4.41."
created: 2026-12-21
updated: 2026-12-22
status: draft
category: voice
tags: [VoIP, MOS]
part: 6
tool: voip-quality
---

## What it computes

You enter the network statistics of a call and get an estimate of its conversational quality: R factor, MOS and the G.109 satisfaction category. The tool also says which impairment costs the most points, and converts a MOS to R and back.

## Formulas

```
Ta      = network delay + jitter × buffer factor + codec and packetization delay
Id      = 0.024 × Ta + 0.11 × (Ta − 177.3) × H(Ta − 177.3)        H(x) = 1 for x > 0, else 0
Ie-eff  = Ie + (95 − Ie) × Ppl / (Ppl / BurstR + Bpl)
R       = 93.2 − Id − Ie-eff
MOS     = 1                                             for R < 0
        = 4.5                                           for R > 100
        = 1 + 0.035 R + R (R − 60) (100 − R) × 7·10⁻⁶   otherwise
```

In the formulas:

- Ppl: the packet loss in percent
- BurstR: the burst ratio (1 for random loss)
- Ie: the codec's equipment impairment factor
- Bpl: the codec's packet-loss robustness factor

## G.109 categories

By R:

- 90 to 100: very satisfied
- 80 to 90: satisfied
- 70 to 80: some users dissatisfied
- 60 to 70: many users dissatisfied
- 50 to 60: nearly all users dissatisfied
- below 50: not recommended

## How I use it

To check a number, I take the loss, jitter and round-trip time a softphone or a monitoring tool reports. I enter half of the round trip as the one-way delay and see if the MOS it shows is in the same range. If it is far off, the vendor is counting something I am not, and that is worth finding out.

I also use it to see how much margin a link has: how many milliseconds or how many percent of loss take a G.711 call below R 80.

## References

- [ITU-T G.107, the E-model](https://www.itu.int/rec/T-REC-G.107), Annex B for MOS.
- [ITU-T G.109, categories of speech transmission quality](https://www.itu.int/rec/T-REC-G.109).
- [ITU-T G.113, transmission impairments due to speech processing](https://www.itu.int/rec/T-REC-G.113), Appendix I for Ie and Bpl.
- [ITU-T G.114, one-way transmission time](https://www.itu.int/rec/T-REC-G.114).
- [RFC 3611, RTCP extended reports](https://www.rfc-editor.org/rfc/rfc3611).
