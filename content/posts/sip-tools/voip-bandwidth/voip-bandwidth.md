---
title: VoIP bandwidth calculator
summary: Bandwidth of N simultaneous calls, from the codec and the packet time.
cover: assets/cover.png
cover_alt: "A Python snippet that works out the bandwidth of a G.711 call at 20 ms: 80 kbit/s at IP level and 87.2 with Ethernet."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [VoIP, RTP]
part: 27
tool: voip-bandwidth
---

## What it calculates

How much bandwidth a VoIP call takes, and how much N calls at once take. You pick the codec and the packet time, and you get the packet size at each layer, the packets per second and the kbit/s, at IP level and with layer 2.

The number is for one direction. The way back costs the same.

## Formulas

```
payload (bytes)   = bitrate (kbit/s) × packet time (ms) ÷ 8
packet (bytes)    = payload + 12 (RTP) + [SRTP tag] + 8 (UDP) + IP header (20 or 40) + [tunnel]
frame (bytes)     = packet + layer 2 headers
packets per second = 1000 ÷ packet time (ms)
rate (kbit/s)     = bytes × 8 × packets per second ÷ 1000 × activity × RTCP factor
total             = rate per call × number of calls
```

An example with G.711, 20 ms, IPv4 and Ethernet:

- payload: 64 × 20 ÷ 8 = 160 bytes
- packet: 160 + 12 + 8 + 20 = 200 bytes
- 50 packets per second
- at IP level: 200 × 8 × 50 = 80 kbit/s
- with the 18 bytes of Ethernet: (200 + 18) × 8 × 50 = 87.2 kbit/s

With 100 calls that is 8.72 Mbit/s per direction.

## Headers

- RTP 12 bytes, UDP 8, IPv4 20, IPv6 40
- SRTP adds the authentication tag: 10 bytes, or 4 for the 32-bit one
- Ethernet 18, 802.1Q 4 more, PPPoE 8 more, each MPLS label 4 more
- GRE 24 on IPv4 and 44 on IPv6; WireGuard 60 and 80
- RTCP adds 5 % of the media rate

## How I use it

To size a trunk or an uplink, I fix the codec and the packet time the carrier accepts, pick the layer that matches what is sold or measured, and add a margin for signalling and other traffic.

Before comparing two numbers I check which layer each one is at: the provider may count at IP level and my switch at layer 2. With a link close to full, I turn on the preamble and the gap to see the rate on the wire.

It works the other way round too. With the interface counters and the number of active calls, the kbit/s per call show whether the traffic matches the codec you expect. If it does not, something is going out with a longer packet time, over IPv6 or through a tunnel nobody expected.

## References

- [RFC 3550, RTP](https://www.rfc-editor.org/rfc/rfc3550), section 5.1 for the header and 6.2 for the RTCP bandwidth.
- [RFC 3551, RTP profile for audio and video](https://www.rfc-editor.org/rfc/rfc3551), section 4.5 for the codecs.
- [RFC 3711, SRTP](https://www.rfc-editor.org/rfc/rfc3711), the authentication tag.
- [RFC 3952, iLBC payload format](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 7587, Opus payload format](https://www.rfc-editor.org/rfc/rfc7587).
- [RFC 4303, IPsec ESP](https://www.rfc-editor.org/rfc/rfc4303).
- [RFC 2784, GRE](https://www.rfc-editor.org/rfc/rfc2784).
