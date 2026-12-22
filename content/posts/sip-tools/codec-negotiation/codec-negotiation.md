---
title: Codec negotiation, transcoding and T.38
summary: How the offer and the answer pick the codec, when the PBX transcodes and how fax moves the call to T.38.
cover: assets/cover.png
cover_alt: "An SDP offer with two codecs and an answer that keeps PCMA."
created: 2026-12-22
status: published
category: voice
tags: [SDP, Codecs, Fax]
part: 20
labs: [sdp-inspector, codec-calculator]
---

The codec of a call comes from comparing two lists in the SDP. When a call fails with 488, loses DTMF or fax does not go through, the answer is in those lists.

## Offer and answer

```text
offer:   m=audio 40000 RTP/AVP 8 0 18 101
answer:  m=audio 52000 RTP/AVP 0 101
```

The answer keeps the formats it accepts from the offer. Here PCMU (0) is the audio codec and `telephone-event` (101) carries events. When the answer lists several audio formats, I check the payload type in the actual RTP before deciding which codec was sent. I paste both SDPs into the [SDP Inspector](./sdp-inspector) to see the names.

## What breaks

- 488 Not Acceptable Here: no intersection. The common case is a trunk that only takes G.711 and a device configured with G.729 or Opus only.
- A dynamic payload type (96 to 127) without `rtpmap`, or the same number meaning different things on each leg. What 101 or 111 is comes from the `rtpmap` of that SDP.
- Incompatible `fmtp`: G.729 with `annexb=yes` on one side and `no` on the other, or a `ptime` the other side does not accept.
- No `telephone-event` in the answer: DTMF falls back to in-band, which does not survive G.729. The IVR stops hearing keys.
- A side that answers one codec and sends another. It shows in Wireshark as a payload type different from the negotiated one.

## Transcoding

A B2BUA negotiates each leg separately. If one settles on G.729 and the other on G.711, it converts the audio. That costs CPU per call and adds the impairment of both codecs, which you can see in the [codec comparison](./codec-calculator).

In Asterisk, the order of `allow` on the endpoint sets the preference, and these commands show what is happening:

```bash
asterisk -rx 'core show channels verbose'
asterisk -rx 'core show translation'
```

To avoid the conversion, I put the same codec first on both legs.

## Fax and T.38

Fax starts as a voice call in G.711. When the gateway detects the fax tone, it sends a re-INVITE that replaces the audio with T.38:

```text
m=image 40002 udptl t38
a=T38FaxVersion:0
a=T38MaxBitRate:14400
a=T38FaxUdpEC:t38UDPRedundancy
```

What I check: who sent the re-INVITE and what came back. With a 488, the other side has no T.38 and the fax stays in G.711, where any loss kills the page. For fax over G.711, both sides need VAD off and the same codec on both legs, with no transcoding.

## References

- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer and answer
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551), static payload types
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [ITU-T T.38](https://www.itu.int/rec/T-REC-T.38), fax over IP
