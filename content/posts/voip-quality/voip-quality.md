---
title: VoIP call quality (E-model)
summary: Estimates R and MOS of a call from delay, jitter and packet loss with a simplified ITU-T G.107 E-model, and converts between R and MOS.
created: 2026-12-21
status: draft
category: voice
tags: [VoIP, MOS]
series: labs
part: 6
tool: voip-quality
---

## What it computes

From the network statistics of a call it estimates conversational quality as an R factor, a MOS and the G.109 satisfaction category, and says which impairment costs the most points. It also converts a MOS to R and back.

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

Ppl is the packet loss in percent, BurstR the burst ratio (1 for random loss), Ie and Bpl the codec's equipment impairment and packet-loss robustness factors. R = 93.2 is what G.107 gives with every other parameter at its default, so the other impairments (loudness, noise, echo, sidetone) stay at their default values and the advantage factor at zero.

R and MOS are exact for the formulas above: R = 93.2 gives 4.41, R = 80 gives 4.02 and R = 50 gives 2.58. The conversion from MOS to R inverts the formula numerically. The polynomial dips slightly below 1 for R between 0 and about 6.5, so I clamp it to 1 there.

## G.109 categories

R 90 to 100: very satisfied. 80 to 90: satisfied. 70 to 80: some users dissatisfied. 60 to 70: many users dissatisfied. 50 to 60: nearly all users dissatisfied. Below 50: not recommended.

## Codec values

Ie and Bpl come from ITU-T G.113 Appendix I:

| Codec | Ie | Bpl |
| --- | --- | --- |
| G.711 without loss concealment | 0 | 4.3 |
| G.711 with loss concealment | 0 | 25.1 |
| G.729A with VAD | 11 | 19 |
| G.723.1 6.3 kbit/s | 15 | 16.1 |

These are the values I could verify. I left out GSM-FR, G.726, iLBC and the wideband codecs: I could not read the standard's table for them and I would rather leave a codec out than guess its numbers. The Ie and Bpl fields are editable, and typing in them selects "custom", so a value from your own source or from a vendor's data sheet works.

## Assumptions

- The jitter buffer holds the jitter times a factor, 2 by default, and that time counts as delay. Real buffers are often adaptive and their size depends on the implementation.
- The codec and packetization delay is the packet time plus the look-ahead of the codec: 20 ms for G.711, 25 ms for G.729A, 37.5 ms for G.723.1. Sound card, operating system and jitter-buffer start-up delays are not included.
- Loss is the loss after the jitter buffer: late packets discarded by the buffer count as lost.
- The Id formula is the common simplified form for the delay impairment, not the full G.107 Idte, Idle and Idd terms.

## What it leaves out

Echo, loudness ratings, background noise, codec tandeming (transcoding), the advantage factor, and burst loss unless you set BurstR. Wideband codecs need the model of ITU-T G.107.1 and are not covered.

## About the delay notes

ITU-T G.114 recommends a one-way mouth-to-ear delay of 150 ms or less for most applications. Between 150 and 400 ms it is acceptable if the planners know the effect on some applications, and above 400 ms it is not acceptable for general network planning. The note on this page appears when Ta passes those limits.

## MOS in a softphone or in RTCP XR

The MOS a softphone or a SBC shows is usually an E-model result like this one, computed from the loss, jitter and delay the endpoint measured. Nobody listened to the call. RTCP XR (RFC 3611, VoIP metrics block) carries the R factor from 0 to 100 and the MOS-LQ and MOS-CQ fields as MOS times 10, so 41 means 4.1, with 127 meaning not available. Two vendors can show different numbers for the same call, because they choose different Ie tables, buffer models and delay assumptions. I compare the MOS of one product over time, not between products.

## How I use it

To check a number, I take the loss, jitter and round-trip time a softphone or a monitoring tool reports, enter half of the round trip as the one-way delay, and see if the MOS it shows is in the same range. If it is far off, the vendor is counting something I am not, and that is worth finding out. I also use it to see how much margin a link has: how many milliseconds or how many percent of loss take a G.711 call below R 80.

## References

- [ITU-T G.107, the E-model](https://www.itu.int/rec/T-REC-G.107), Annex B for MOS.
- [ITU-T G.109, categories of speech transmission quality](https://www.itu.int/rec/T-REC-G.109).
- [ITU-T G.113, transmission impairments due to speech processing](https://www.itu.int/rec/T-REC-G.113), Appendix I for Ie and Bpl.
- [ITU-T G.114, one-way transmission time](https://www.itu.int/rec/T-REC-G.114).
- [RFC 3611, RTCP extended reports](https://www.rfc-editor.org/rfc/rfc3611).
