---
title: SDP Inspector
summary: Reads an SDP body and flags what usually breaks the audio.
cover: assets/cover.png
cover_alt: "An SDP offer with one audio stream: PCMU, PCMA and telephone-event."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [SIP, SDP]
part: 19
tool: sdp-inspector
---

## What it does

You paste the SDP body of an INVITE, a 183 or a 200 OK. The tool shows the session fields and each `m=` section:
port, protocol, connection address, direction and payload types, with the codec of each. It also reads ICE, DTLS,
SRTP, `ptime` and RTCP. It runs in the browser.

## What it checks

- A private address in `c=`, the common cause of one-way audio
- `0.0.0.0` in `c=` and port 0
- A dynamic payload type without `rtpmap`
- `telephone-event`, for DTMF by RFC 4733
- Direction: `sendonly`, `recvonly` and `inactive`
- An odd RTP port
- `ice-ufrag`, `ice-pwd` and the candidate types
- `fingerprint` with `a=setup` and the key size of each `crypto` suite

## Example

```text
v=0
o=- 1 1 IN IP4 192.168.1.20
s=-
c=IN IP4 192.168.1.20
t=0 0
m=audio 40001 RTP/AVP 0 8 101
a=rtpmap:101 telephone-event/8000
a=sendonly
```

The tool lists PCMU (0), PCMA (8) and `telephone-event` (101) and points out:

- A private address in `c=`: a peer on the internet cannot send RTP to `192.168.1.20`.
- `a=sendonly`: this side put the call on hold or does not receive audio.
- An odd RTP port without `rtcp-mux`: RTP normally uses an even port and RTCP the next one.

## References

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (replaces RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (answer), §8.2 (removing a stream), §8.4 (hold)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, static payload types
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE in SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) and [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
