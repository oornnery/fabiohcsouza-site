---
title: VoIP codec comparison
summary: The common VoIP codecs side by side, with the bandwidth of each.
cover: assets/cover.png
cover_alt: "A Python dictionary with the kbit/s of G.711, G.722 and G.729 at 20 ms, at IP level and with layer 2."
created: 2026-12-21
status: draft
category: voice
tags: [VoIP, RTP, codecs]
series: labs
part: 5
tool: codec-calculator
---

## What it shows

One row per codec. You pick the packet time and see each one's bandwidth at IP level and with layer 2.

Each row also has RTP payload type, sampling rate, RTP clock rate, bitrate, frame size, payload bytes, packets per second and the MOS ceiling the E-model gives for the codec.

The table is rendered on the server with 20 ms, IPv4 and Ethernet, so it reads without JavaScript. The controls recalculate it.

## Formulas

```
payload (bytes)    = whole frames × bytes per frame      (Opus: bitrate × packet time ÷ 8)
packets per second = 1000 ÷ packet time (ms)
IP rate (kbit/s)   = (payload + 12 RTP + 8 UDP + 20 or 40 IP) × 8 × packets per second ÷ 1000
layer 2 rate       = (the same + 18 Ethernet, or 22 with 802.1Q) × 8 × packets per second ÷ 1000
MOS ceiling        = MOS(93.2 − Ie), from the G.107 formula, with no delay and no loss
```

- G.711 at 20 ms: 160 bytes, 50 packets per second, 80 kbit/s at IP level and 87.2 kbit/s on Ethernet.
- G.729 at 20 ms: 20 bytes, 24 and 31.2 kbit/s.

## Reading the columns

- Payload type: static numbers come from RFC 3551 table 4 (PCMU 0, GSM 3, PCMA 8, G.722 9, G.729 18). Opus, iLBC and G.726 have no usable static number and use a dynamic one negotiated in SDP.
- G.722 samples at 16 kHz but its RTP clock is 8000 Hz. That value was assigned by mistake in RFC 1890, and RFC 3551 section 4.5.2 keeps it for backward compatibility. Timestamps advance 8000 per second, not 16000.
- Opus always uses a 48000 Hz RTP clock, whatever the audio bandwidth (RFC 7587). The payload size here is an estimate for a constant bitrate.
- A codec only takes packet times that are a whole number of its frames. A dash means the packet time you chose is not one of them.
- G.729: the patents expired in 2017. The table's Ie is for G.729A with VAD.

## MOS ceiling

It is the best score a call with that codec can get: R = 93.2 − Ie, no delay, no loss, every other G.107 input at its default. MOS comes from R with the G.107 Annex B formula.

I only use Ie values I could read in ITU-T G.113 Appendix I:

- 0 for G.711
- 11 for G.729A with VAD

For other codecs the cell shows a dash, because I do not want to copy a number I cannot trace. Wideband codecs (G.722, Opus) are outside the narrowband E-model of G.107 and need the wideband model of G.107.1.

## What it leaves out

Anything that depends on the encoder settings:

- Opus complexity, bandwidth and VBR
- iLBC mode negotiation
- G.729 annexes
- comfort noise

AMR and AMR-WB are not listed. Their payload format has a header and modes that change the packet size, and I did not want to show a number I could not check. Licensing is only noted for G.729.

## How I use it

When a carrier or a customer asks which codec fits a link, I put the candidates on the same packet time and header stack. Then I compare what matters, which are often the packets per second and the layer 2 rate, not the codec bitrate.

I also keep it open to remember which static payload types exist when I read an SDP.

## References

- [RFC 3551, RTP profile for audio and video](https://www.rfc-editor.org/rfc/rfc3551), tables 1 and 4, sections 4.5.2 and 4.5.8.
- [RFC 3952, iLBC payload format](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 6716, Opus](https://www.rfc-editor.org/rfc/rfc6716) and [RFC 7587, its RTP payload format](https://www.rfc-editor.org/rfc/rfc7587).
- [ITU-T G.107, the E-model](https://www.itu.int/rec/T-REC-G.107).
- [ITU-T G.113, transmission impairments due to speech processing](https://www.itu.int/rec/T-REC-G.113), Appendix I.
