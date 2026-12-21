# SBC: what a session border controller does

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | SBC: what a session border controller does |
| Working title (PT) | SBC: o que um session border controller faz |
| Slug | `sbc` |
| Category | `voice` (Voice & SIP) |
| Tags | sbc, b2bua, kamailio, security |
| Series | `carrier-interconnect`, part 2 |
| Project | none |
| Labs tools | `sip-message-parser`, `sdp-inspector` |
| State | outline |

## Reader and outcome

Someone placing an SBC between a PBX and carriers: after reading, they know which problems an SBC solves, what it changes in the messages, and what to check in a capture across it.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which SBC problems have you debugged (header manipulation, media anchoring, transcoding)? Without naming a vendor or employer.
- Question: Open source (Kamailio + RTPengine, OpenSIPS, FreeSWITCH) or a commercial one in your lab?
- Question: What did the SBC hide from you in captures, and how did you correlate both legs?

## Outline

1. Roles: topology hiding, NAT traversal, interop normalisation, security (rate limits, ACLs, TLS/SRTP termination), call admission control, routing, recording, transcoding.
1. Proxy versus B2BUA: a B2BUA terminates a dialog and starts another, so `Call-ID`, tags and `Via` differ between legs.
1. Media anchoring: SDP rewritten so RTP crosses the SBC; what it fixes (NAT, address hiding) and costs (CPU, delay).
1. Header manipulation examples: adjust `Contact`, strip internal headers, rewrite number formats, map PAI.
1. Reading captures across an SBC: correlate legs by time and a custom header or the number, not by `Call-ID`.
1. A minimal lab: one Kamailio plus RTPengine between two PBXes, or a statement that you only use it as a concept.

## Material to collect

- Two-leg capture from a lab SBC, with both `Call-ID`s and the SDP on each side.
- The config snippet for one header rewrite and one media anchor.
- A diagram of the lab.

## References to check

- RFC 5853 (SBC requirements in SIP deployments), RFC 3261 §6 (definitions)
- Kamailio docs: https://www.kamailio.org/docs/
- RTPengine: https://github.com/sipwise/rtpengine
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA PBX | SBC | Carrier
PBX -> SBC: INVITE (SDP 192.0.2.10)
SBC -> Carrier: INVITE (new Call-ID, SDP 203.0.113.5)
SBC <- Carrier: 200 OK
PBX <- SBC: 200 OK
...: RTP (PCMA, via SBC)
```

## Risks: what not to publish

- Any vendor or employer SBC configuration, names, licensing or topologies.
- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
