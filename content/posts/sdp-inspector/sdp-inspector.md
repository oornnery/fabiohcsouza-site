---
title: SDP Inspector
summary: "Reads an SDP body and shows each media section, the codec behind every payload type, direction, DTMF, RTCP, ICE, DTLS and SRTP attributes, and flags what usually breaks audio."
created: 2026-12-21
status: draft
category: voice
tags: [SIP, SDP]
series: labs
part: 3
tool: sdp-inspector
---

## What it reads

Paste the body of an INVITE, a 183 or a 200 OK: the lines from `v=0` down. The tool shows the session fields (`v`, `o` split into its parts, `s`, `c`, `t`, `b`), then each `m=` section with its port, protocol, effective connection address, direction and payload types. If you have a whole SIP message, paste it into the [SIP Message Parser](/posts/sip-message-parser) first and follow the link it shows for the body.

Each payload type is resolved to its codec. Static types come from the RFC 3551 table (0 is PCMU, 8 is PCMA, 9 is G722, 18 is G729…). Dynamic types (96 to 127) only mean something through `a=rtpmap`, and the tool shows the clock rate, the channels and the `a=fmtp` parameters next to them. `telephone-event` is listed with its events. The rest is read per media: `ptime` and `maxptime`, `rtcp` and `rtcp-mux`, ICE credentials and candidates, DTLS fingerprint and `setup`, SRTP `crypto` lines and bandwidth.

SRTP keys are masked until you tick the box. Nothing is sent or stored: the parsing runs in the page.

## What the checks mean

- Private address in `c=`. If the connection address is in 10/8, 172.16/12, 192.168/16 (RFC 1918) or an IPv6 ULA, the other side cannot send RTP to it from the Internet. When the call crosses a NAT and nothing rewrites that address (an SBC, a NAT helper, ICE), you get one-way audio or none: the signaling works and the media goes nowhere. It is the first thing I check on a call with "I can hear them, they can't hear me". With ICE the check is softer, because the candidates decide the path.
- `0.0.0.0` in `c=`. No media is sent to it. It is the RFC 2543 way of putting a call on hold, which RFC 3264 §8.4 replaced with `a=sendonly`. With ICE it is a placeholder and the real addresses are in the candidates.
- Port 0. The stream is rejected, or removed in a new offer (RFC 3264 §6 and §8.2). A video line with port 0 in an answer is a normal way to decline video.
- Dynamic payload type without `rtpmap`. A number from 96 to 127 in `m=` says nothing about the codec. The receiver has to guess, and most just drop the stream. Static numbers are fine without `rtpmap`, but if `rtpmap` redefines one (say 0 as PCMA) the tool warns, because the other side may trust the table.
- `telephone-event`. Without it there is no RFC 4733 DTMF in the stream, so digits can only go inside the audio (in-band, which compression codecs destroy) or out of band as SIP INFO. If the other side only does RFC 4733, the digits are lost. With no `a=fmtp` for it the events are 0 to 15 (0-9, `*`, `#`, A-D), and 16 is flash.
- Direction. `sendonly` and `inactive` put the stream on hold. The direction in the media section wins over the one at session level, and the default is `sendrecv`. A `recvonly` in an answer is the normal reply to a `sendonly` offer.
- Odd RTP port. RTP should use an even port and RTCP the next one (RFC 3550 §11). With `rtcp-mux` RTCP shares the RTP port and the rule does not matter.
- ICE. `ice-ufrag` and `ice-pwd` come in a pair, with 4 to 256 and 22 to 256 characters (RFC 8839 §5.4). Only `host` candidates mean two peers behind different NATs have no way to connect without a `srflx` or `relay` candidate.
- DTLS and SRTP. A `fingerprint` needs `a=setup`: it decides who starts the handshake, and an offer uses `actpass` (RFC 5763 §5). The key of each `crypto` suite must carry the key and salt length for that suite (30 bytes for AES_CM_128, 46 for AES_256_CM, 28 for AEAD_AES_128_GCM). A media with both `crypto` and `fingerprint` offers two key exchanges and the answerer has to choose.

## Limits

I read one SDP and have no idea whether it is an offer or an answer, so it cannot check the answer against the offer: matching codecs, same number of `m=` lines, same order. It does not decode what a codec's `fmtp` parameters mean, does not validate the contents of `a=` attributes it does not know and does not check ICE candidates against the connectivity rules. The `rtcp-fb`, `extmap`, `ssrc` and `msid` attributes are listed as they are.

## References

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (replaces RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (answer), §8.2 (removing a stream), §8.4 (hold)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, static payload types
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE in SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) and [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
