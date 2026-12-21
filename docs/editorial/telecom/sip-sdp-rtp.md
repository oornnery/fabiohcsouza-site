# SIP, SDP and RTP: how a call sets up and carries audio

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | SIP, SDP and RTP: how a call sets up and carries audio |
| Working title (PT) | SIP, SDP e RTP: como a chamada se estabelece e carrega o áudio |
| Slug | `sip-sdp-rtp` |
| Category | `voice` (Voice & SIP) |
| Tags | sip, sdp, rtp, codecs |
| Series | `sip-from-the-wire`, part 2 |
| Project | `sipx` |
| Labs tools | `sdp-inspector`, `codec-calculator` |
| State | outline |

## Reader and outcome

Someone who knows SIP messages: after reading, they can read an SDP offer/answer, match it to the RTP on the wire, and tell why a call negotiated a codec.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which SDP detail do people misread most, in your experience?
- Question: Have you seen a codec or ptime negotiation go wrong on a real call, and what did the SDP show?
- Question: How did you learn to read RTP in Wireshark?

## Outline

1. Signalling carries the description, RTP carries the media; they use different ports and often different paths.: 
1. SDP lines: `v o s c t m a`, `rtpmap`, `fmtp`, `ptime`, direction attributes. Static payload types (0 PCMU, 8 PCMA, 9 G722, 18 G729) versus dynamic 96-127.
1. Offer/answer: early offer (INVITE has SDP) versus delayed offer (200 has it), the answer picks a subset in the offerer's order of preference, re-INVITE and hold.
1. RTP: header (version, payload type, sequence, timestamp, SSRC), timestamp clock (8000 Hz for G.711 and G.722 alike), packetisation, marker bit; RTCP on the next port or multiplexed.
1. SRTP in one section: SDES `a=crypto` (RFC 4568), what changes in a capture.
1. Bandwidth: codec bitrate plus RTP/UDP/IP overhead (link to `codec-calculator` and `voip-bandwidth`).
1. With `sipx`: build an offer with the SDP primitives and parse an answer; note that sipx does not run media by itself.

## Material to collect

- A capture with INVITE/200 SDP and 10 s of RTP; Wireshark screenshots of the SDP and of Telephony > RTP > RTP Streams.
- The same SDP in `sdp-inspector`.
- Lab calls with two codec orders to show how the answer changes.

## References to check

- RFC 8866 (SDP), RFC 3264 (offer/answer), RFC 3550 (RTP/RTCP), RFC 3551 (RTP A/V profile, payload types), RFC 4568 (SDES), RFC 3711 (SRTP)
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA Alice | UA Bob
Alice -> Bob: INVITE (SDP offer: PCMU, PCMA, telephone-event)
Alice <- Bob: 200 OK (SDP answer: PCMA, telephone-event)
Alice -> Bob: ACK
...: RTP (PCMA)
note: RTCP reports on the odd port
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
