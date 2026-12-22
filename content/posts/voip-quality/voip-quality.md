---
title: VoIP call quality (E-model)
summary: Estimates R and MOS of a call from delay, jitter and loss.
cover: assets/cover.png
cover_alt: "A Python function that converts R to MOS; R 93.2 gives 4.41."
created: 2026-12-21
status: draft
category: voice
tags: [VoIP, MOS]
series: labs
part: 6
tool: voip-quality
---

## What it computes

You enter the network statistics of a call and get an estimate of its conversational quality: R factor, MOS and the G.109 satisfaction category. The tool also says which impairment costs the most points, and converts a MOS to R and back.

This is a planning estimate. It does not analyse audio, so it is not PESQ or POLQA, which compare a reference signal with the degraded one. Only the E-model terms below are modelled.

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

R = 93.2 is what G.107 gives with every other parameter at its default. So the other impairments (loudness, noise, echo, sidetone) stay at their defaults and the advantage factor at zero.

R and MOS are exact for the formulas above:

- R = 93.2 gives 4.41
- R = 80 gives 4.02
- R = 50 gives 2.58

The conversion from MOS to R inverts the formula numerically. The polynomial dips slightly below 1 for R between 0 and about 6.5, so I clamp it to 1 there.

## G.109 categories

By R:

- 90 to 100: very satisfied
- 80 to 90: satisfied
- 70 to 80: some users dissatisfied
- 60 to 70: many users dissatisfied
- 50 to 60: nearly all users dissatisfied
- below 50: not recommended

## Codec values

Ie and Bpl come from ITU-T G.113 Appendix I:

| Codec | Ie | Bpl |
| --- | --- | --- |
| G.711 without loss concealment | 0 | 4.3 |
| G.711 with loss concealment | 0 | 25.1 |
| G.729A with VAD | 11 | 19 |
| G.723.1 6.3 kbit/s | 15 | 16.1 |

These are the values I could verify. I left out GSM-FR, G.726, iLBC and the wideband codecs: I could not read the standard's table for them, and I would rather leave a codec out than guess its numbers. The Ie and Bpl fields are editable. Typing in them selects "custom", so a value from your own source or a vendor's data sheet works.

## Assumptions

- The jitter buffer holds the jitter times a factor, 2 by default, and that time counts as delay. Real buffers are often adaptive, and their size depends on the implementation.
- The codec and packetization delay is the packet time plus the codec look-ahead: 20 ms for G.711, 25 ms for G.729A, 37.5 ms for G.723.1. Sound card, operating system and jitter-buffer start-up delays I do not count.
- Loss is counted after the jitter buffer. A late packet the buffer discards counts as lost.
- The Id formula is the common simplified form of the delay impairment, not the full G.107 Idte, Idle and Idd terms.

## What it leaves out

- echo
- loudness ratings
- background noise
- codec tandeming (transcoding)
- the advantage factor
- burst loss, unless you set BurstR

Wideband codecs need the model of ITU-T G.107.1 and are not covered.

## About the delay notes

For one-way mouth-to-ear delay, ITU-T G.114 says:

- 150 ms or less: recommended for most applications
- between 150 and 400 ms: acceptable if the planners know the effect on some applications
- above 400 ms: not acceptable for general network planning

The note on this page appears when Ta passes those limits.

## MOS in a softphone or in RTCP XR

The MOS a softphone or a SBC shows is usually an E-model result like this one, computed from the loss, jitter and delay the endpoint measured. Nobody listened to the call.

RTCP XR (RFC 3611, VoIP metrics block) carries the R factor from 0 to 100. The MOS-LQ and MOS-CQ fields go as MOS times 10: 41 means 4.1, and 127 means not available.

Two vendors can show different numbers for the same call, because they choose different Ie tables, buffer models and delay assumptions. I compare the MOS of one product over time, not between products.

## How I use it

To check a number, I take the loss, jitter and round-trip time a softphone or a monitoring tool reports. I enter half of the round trip as the one-way delay and see if the MOS it shows is in the same range. If it is far off, the vendor is counting something I am not, and that is worth finding out.

I also use it to see how much margin a link has: how many milliseconds or how many percent of loss take a G.711 call below R 80.

## References

- [ITU-T G.107, the E-model](https://www.itu.int/rec/T-REC-G.107), Annex B for MOS.
- [ITU-T G.109, categories of speech transmission quality](https://www.itu.int/rec/T-REC-G.109).
- [ITU-T G.113, transmission impairments due to speech processing](https://www.itu.int/rec/T-REC-G.113), Appendix I for Ie and Bpl.
- [ITU-T G.114, one-way transmission time](https://www.itu.int/rec/T-REC-G.114).
- [RFC 3611, RTCP extended reports](https://www.rfc-editor.org/rfc/rfc3611).
