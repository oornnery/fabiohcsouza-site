---
title: One-way audio and NAT
summary: Where I look when the call connects and audio flows in one direction only, or in none.
cover: assets/cover.png
cover_alt: "The SDP advertises a private address while the capture sees a translated RTP endpoint."
created: 2026-12-22
status: published
category: voice
tags: [SIP, RTP, NAT, SDP]
part: 22
labs: [sdp-inspector, sip-flow]
---

When a call connects but audio is missing in one direction, I first check where RTP was sent. Signaling worked, so the problem is in the SDP or on the media path.

## Where I look

1. The `c=` line and the port of `m=` in the offer and the answer, in the [SDP Inspector](./sdp-inspector). With a private address in `c=`, the other side sends RTP to an address that does not exist on the internet.
2. The capture on both sides. Under **Telephony → RTP → RTP Streams** in [Wireshark](./sip-capture), a good call has two streams. With only one, I see which direction is missing and compare the source and destination of the packets with the SDP.
3. The firewall. The server's RTP port range has to be open on UDP, not only 5060.

## What fixes it

- On the server, symmetric RTP: send audio to the address the client's RTP came from and ignore what the SDP said. In Asterisk PJSIP that is `rtp_symmetric=yes`, with `force_rport=yes`, `rewrite_contact=yes` and `direct_media=no`.
- On a server behind NAT: `external_media_address` and `external_signaling_address` on the transport, with `local_net` for the internal network.
- On the client: STUN, so it learns the public address and puts it in the SDP. ICE when both sides support it.
- On the router: turn off the SIP ALG, which rewrites the SDP and usually gets it wrong.

## No audio in either direction

- The RTP range is blocked at the firewall.
- One side encrypts and the other does not. That normally gives a 488 first, but with optional SRTP the call connects and you get noise or silence. See the [TLS and SRTP guide](./sip-tls-srtp).

## A call that drops by itself

- At about 32 seconds with the default T1: I look for repeated 200 responses to the INVITE and a missing ACK. The side that answered repeats the 200 OK for 64 × T1 and hangs up. The common cause is a private address in the Contact of the 200 OK, which sends the ACK to the wrong place.
- At exactly 15 or 30 minutes: the session timer. The refreshing re-INVITE or UPDATE got no answer.
- After some seconds of silence: the server hangs up for lack of RTP (`rtp_timeout`).

## References

- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 4961](https://www.rfc-editor.org/rfc/rfc4961), symmetric RTP
- [RFC 8489](https://www.rfc-editor.org/rfc/rfc8489), STUN, and [RFC 8445](https://www.rfc-editor.org/rfc/rfc8445), ICE
- [RFC 4028](https://www.rfc-editor.org/rfc/rfc4028), session timers
