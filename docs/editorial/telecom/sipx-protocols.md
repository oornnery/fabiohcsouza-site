# Implementing SIP protocols with sipx

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Implementing SIP protocols with sipx |
| Working title (PT) | Implementando protocolos SIP com o sipx |
| Slug | `sipx-protocols` |
| Category | `voice` (Voice & SIP) |
| Tags | sipx, sip, python, sans-io, asyncio |
| Series | `voip-test-tools`, part 3 |
| Project | `sipx` |
| Labs tools | `sip-message-parser`, `sdp-inspector` |
| State | outline |

## Reader and outcome

A Python developer who wants to see SIP implemented from the RFCs: after reading, they understand a sans-I/O design, transaction timers and digest auth in code.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why write another SIP library, and what did the RFC teach you that PJSIP hid?
- Question: Which RFC detail was hardest to get right (ACK for 2xx versus non-2xx, retransmission, tags)?
- Question: How do you test against real peers?

## Outline

1. Design: sans-I/O parser, serializer, SDP and RTP primitives, with transports (UDP, TCP, TLS) around them.
1. Transactions: client and server state machines with timers T1, T2, T4 and Timer B/F (RFC 3261 §17); retransmission on UDP and none on TCP/TLS.
1. Dialogs and automatic ACK for non-2xx finals, CANCEL, PRACK (RFC 3262), `rport` learning (RFC 3581).: 
1. Digest authentication: MD5 and SHA-256 (RFC 8760), `Response.history` showing the challenge and the retry.
1. An httpx-style API: `AsyncClient`, context manager, hooks.
1. What it does not do today: no media in `AsyncClient`, UAS role only by manual `handle_request()`, Python 3.14, no licence declared. State this in the post.
1. Testing: unit tests of the pure parts; real-peer tests listed with their limits.

## Material to collect

- A script that registers and runs OPTIONS and INVITE against the lab PBX, with the printed history.
- A capture proving the retransmission timers (drop the first reply with `tc` or a firewall rule).
- The test count and results run on your machine before quoting them.

## References to check

- PyPI: https://pypi.org/project/sipx/
- Repository: https://github.com/oornnery/sipx
- RFC 3261 §17, §22; RFC 3262; RFC 3581; RFC 8760
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA sipx | PBX
sipx -> PBX: REGISTER
sipx <- PBX: 401 Unauthorized
sipx -> PBX: REGISTER (Authorization)
sipx <- PBX: 200 OK
```

## Risks: what not to publish

- The public demo account credentials hard-coded in the sipx examples (they belong to a third party): do not repeat them.
- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
