---
title: VoIP bandwidth calculator
summary: Bytes per packet, packets per second and kbit/s of N simultaneous calls per direction, from the codec, packet time and the headers of each layer.
created: 2026-12-21
status: draft
category: voice
tags: [VoIP, RTP]
series: labs
part: 4
tool: voip-bandwidth
---

## What it computes

For one call and for N calls at once, in one direction: the codec payload, the packet size at each layer, packets per second and the rate in kbit/s at IP level and with layer 2. The figure is for one direction. A call is symmetric, so the return path needs the same.

The calculation is plain arithmetic on the numbers you choose. The result block repeats it with your values substituted, so each figure can be checked by hand.

## Formulas

```
payload (bytes)   = bitrate (kbit/s) × packet time (ms) ÷ 8
packet (bytes)    = payload + 12 (RTP) + [SRTP tag] + 8 (UDP) + IP header (20 or 40) + [tunnel]
frame (bytes)     = packet + layer 2 headers
packets per second = 1000 ÷ packet time (ms)
rate (kbit/s)     = bytes × 8 × packets per second ÷ 1000 × activity × RTCP factor
total             = rate per call × number of calls
```

Worked example, G.711 at 20 ms over IPv4 and Ethernet: payload 64 × 20 ÷ 8 = 160 bytes. Packet 160 + 12 + 8 + 20 = 200 bytes. 50 packets per second. IP level 200 × 8 × 50 = 80 kbit/s. With the 18-byte Ethernet header and FCS, (200 + 18) × 8 × 50 = 87.2 kbit/s. For 100 calls that is 8.72 Mbit/s per direction.

Codecs produce whole frames, so the payload is a whole number of frames and each codec allows only some packet times: G.729 any multiple of 10 ms, GSM-FR multiples of 20 ms (33 bytes per frame), iLBC 20 ms mode at 20, 40 and 60 ms (38 bytes per frame), iLBC 30 ms mode at 30 and 60 ms (50 bytes per frame). Opus has no fixed frame, so its payload is bitrate × packet time ÷ 8 rounded to bytes. Real Opus packets vary in size and carry a one-byte table of contents inside that figure.

## Headers and options

- RTP is 12 bytes, UDP 8, IPv4 20 and IPv6 40. No IP options, no CSRC list, no RTP extension.
- SRTP keeps the payload size and adds an authentication tag: 10 bytes for the default HMAC-SHA1 with an 80-bit tag, 4 bytes for the 32-bit tag (RFC 3711). The optional MKI is not counted.
- Ethernet is 14 bytes of header and 4 of FCS, 18 in total. 802.1Q adds 4. The preamble and inter-frame gap are 20 bytes more and only matter for the rate on the wire. PPPoE adds 8 and each MPLS label 4. The 64-byte minimum Ethernet frame never applies to these packet sizes.
- GRE adds 4 bytes plus an outer IP header, so 24 on IPv4 and 44 on IPv6. WireGuard adds an outer IP header, 8 bytes of UDP and 32 of its own header and tag, so 60 on IPv4 and 80 on IPv6. WireGuard also pads the data to a multiple of 16 bytes, which I do not count.
- IPsec ESP in tunnel mode is an estimate. I assume AES-CBC with HMAC-SHA1-96: outer IP header, 8 bytes of SPI and sequence number, a 16-byte IV, padding to a 16-byte block, 2 bytes of pad length and next header, and a 12-byte ICV. The outer header has the same IP version as the inner one. NAT traversal would add 8 bytes of UDP, and other ciphers change the numbers.
- RTCP, when enabled, adds 5 % of the media rate, the share RFC 3550 section 6.2 recommends for the session bandwidth. The real rate depends on the report interval and the number of participants.
- Silence suppression is off by default. When on, the rate is multiplied by the percentage of time you say the voice is active. That is an estimate: the real figure depends on the codec, on the talkers and on whether the silence descriptors are sent. The 60 % I start with is a placeholder, not a measurement.

## What it leaves out

Comfort noise packets, FEC and redundancy (RED, Opus in-band FEC), header compression (cRTP), RTP extensions, retransmissions, the SIP signalling and any other traffic on the same link. Jitter and bursts need headroom on top of the average, which this tool does not model.

## How I use it

To size a trunk or an uplink I fix the codec and packet time the carrier accepts, pick the layer that matches what is being sold or measured, then add margin for signalling and other traffic. A provider may count at IP level and my switch counts at layer 2, so I check which one a figure refers to before comparing. When a link is close to saturation I turn on the preamble and gap to see the rate on the wire.

I would also use it backwards: with the interface counters of a link and the number of active calls, the kbit/s per call tells me whether the traffic matches the codec I expect or something is being sent with a larger packet time, IPv6 or an unexpected tunnel.

## References

- [RFC 3550, RTP](https://www.rfc-editor.org/rfc/rfc3550), section 5.1 for the header and 6.2 for the RTCP bandwidth.
- [RFC 3551, RTP profile for audio and video](https://www.rfc-editor.org/rfc/rfc3551), section 4.5 for the codecs.
- [RFC 3711, SRTP](https://www.rfc-editor.org/rfc/rfc3711), the authentication tag.
- [RFC 3952, iLBC payload format](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 7587, Opus payload format](https://www.rfc-editor.org/rfc/rfc7587).
- [RFC 4303, IPsec ESP](https://www.rfc-editor.org/rfc/rfc4303).
- [RFC 2784, GRE](https://www.rfc-editor.org/rfc/rfc2784).
