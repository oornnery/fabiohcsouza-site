---
title: sipx
kind: open_source
category: voip
updated: 2026-06-14
summary: Async SIP client for Python, with an httpx-style API.
tags: [python, sip, sdp, rtp, asyncio]
featured: true
priority: 80
repo: https://github.com/oornnery/sipx
pypi: https://pypi.org/project/sipx/
labs: [sip-message-parser, sip-uri-parser]
cover: assets/code.png
cover_alt: A Python example with sipx, registering extension 1001 on a PBX with digest authentication and printing the status of the response.
---

sipx is a SIP client in Python shaped like httpx: an `AsyncClient`, a `Settings` object and Digest authentication.
The goal is to send SIP from a script in a few lines. It has no runtime dependencies.

## What it delivers

- REGISTER, OPTIONS, MESSAGE, INVITE, SUBSCRIBE, ACK, BYE and CANCEL, and `request()` for any other method
- The `history` of each response, with the provisionals and the authentication challenges
- Digest with MD5 and SHA-256, over UDP, TCP and TLS
- A SIP parser, an SDP model and RTP code with G.711 and DTMF, with no I/O

## Architecture

In layers: parser and serializer, then transactions, dialogs and authentication, then the transports and finally the
client. The lower layers do no I/O and are tested on their own.

## Challenges

Following RFC 3261 where a real network needs it: UDP retransmission with T1/T2 backoff, the automatic ACK of a
non-2xx response, rport and PRACK. G.711 is written in Python because `audioop` left the standard library in 3.13.
