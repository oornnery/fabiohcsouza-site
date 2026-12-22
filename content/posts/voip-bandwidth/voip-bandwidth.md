---
title: VoIP bandwidth calculator
summary: Bandwidth of N simultaneous calls, from the codec and the packet time.
cover: assets/cover.png
cover_alt: "A Python snippet that works out the bandwidth of a G.711 call at 20 ms: 80 kbit/s at IP level and 87.2 with Ethernet."
created: 2026-12-21
status: draft
category: voice
tags: [VoIP, RTP]
series: labs
part: 4
tool: voip-bandwidth
---

## What it calculates

How much bandwidth a VoIP call takes, and how much N calls at once take. You pick the codec and the packet time, and you get the packet size at each layer, the packets per second and the kbit/s, at IP level and with layer 2.

The number is for one direction. The way back costs the same.

The sum is shown under the result with your values in it, so you can check it by hand.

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

A codec sends whole frames, so not every packet time works with every codec:

- G.729: any multiple of 10 ms
- GSM-FR: multiples of 20 ms, 33 bytes per frame
- iLBC 20 ms: 20, 40 and 60 ms, 38 bytes per frame
- iLBC 30 ms: 30 and 60 ms, 50 bytes per frame

Opus has no fixed frame. For it I use bitrate × packet time ÷ 8 and round to bytes. On the network an Opus packet varies in size, and the one-byte table of contents is already inside that figure.

## Headers and options

- RTP is 12 bytes, UDP 8, IPv4 20 and IPv6 40. No IP options, no CSRC list and no RTP extension.
- SRTP does not change the payload, it only adds the authentication tag: 10 bytes for the 80-bit one (HMAC-SHA1, the default) or 4 for the 32-bit one (RFC 3711). The MKI, which is optional, is left out.
- Ethernet is 14 bytes of header and 4 of FCS, 18 in total. 802.1Q adds 4, PPPoE adds 8 and each MPLS label adds 4. The preamble and the inter-frame gap are 20 bytes more and only count if you want the rate on the wire. The 64-byte minimum Ethernet frame never applies to these packet sizes.
- GRE is 4 bytes plus an outer IP header: 24 on IPv4 and 44 on IPv6.
- WireGuard is an outer IP header, 8 bytes of UDP and 32 of its own header and tag: 60 on IPv4 and 80 on IPv6. It also pads the data to a multiple of 16 bytes, and I do not count that.
- IPsec ESP in tunnel mode is an estimate. I assumed AES-CBC with HMAC-SHA1-96: outer IP header, 8 bytes of SPI and sequence number, a 16-byte IV, padding up to the 16-byte block, 2 bytes of pad length and next header, and a 12-byte ICV. The outer header uses the same IP version as the inner one. NAT traversal adds 8 bytes of UDP, and another cipher changes the numbers.
- RTCP, when on, adds 5 % of the media rate. That is the share RFC 3550 recommends in section 6.2. On the network it depends on the report interval and on how many participants there are.
- Silence suppression is off by default. When on, the rate is multiplied by the percentage of time you say there is voice. It is an estimate: it changes with the codec, with who is talking and with whether silence descriptors are sent. The 60 % filled in is my guess, I did not measure it.

## What it leaves out

Comfort noise, FEC and redundancy (RED, Opus in-band FEC), header compression (cRTP), RTP extensions, retransmissions, SIP signalling and the rest of the traffic on the link. The tool gives the average. Jitter and bursts need headroom on top of it, and the tool does not calculate that.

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
