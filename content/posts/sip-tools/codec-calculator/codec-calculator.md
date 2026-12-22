---
title: VoIP codec comparison
summary: The common VoIP codecs side by side, with the bandwidth of each.
cover: assets/cover.png
cover_alt: "A Python dictionary with the kbit/s of G.711, G.722 and G.729 at 20 ms, at IP level and with layer 2."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [VoIP, RTP, codecs]
part: 26
tool: codec-calculator
---

## What it shows

One row per codec. You pick the packet time and see each one's bandwidth at IP level and with layer 2.

Each row also has RTP payload type, sampling rate, RTP clock rate, bitrate, frame size, payload bytes, packets per second and the MOS ceiling the E-model gives for the codec.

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

## How I use it

When a carrier or a customer asks which codec fits a link, I put the candidates on the same packet time and header stack. Then I compare what matters, which are often the packets per second and the layer 2 rate, not the codec bitrate.

I also keep it open to remember which static payload types exist when I read an SDP.

## References

- [RFC 3551, RTP profile for audio and video](https://www.rfc-editor.org/rfc/rfc3551), tables 1 and 4, sections 4.5.2 and 4.5.8.
- [RFC 3952, iLBC payload format](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 6716, Opus](https://www.rfc-editor.org/rfc/rfc6716) and [RFC 7587, its RTP payload format](https://www.rfc-editor.org/rfc/rfc7587).
- [ITU-T G.107, the E-model](https://www.itu.int/rec/T-REC-G.107).
- [ITU-T G.113, transmission impairments due to speech processing](https://www.itu.int/rec/T-REC-G.113), Appendix I.
