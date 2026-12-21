---
title: sipx
kind: open_source
category: voip
updated: 2026-06-14
summary: An async SIP client library for Python with an httpx-style API, Digest auth, UDP/TCP/TLS and sans-I/O SIP, SDP and RTP modules.
tags: [python, sip, sdp, rtp, asyncio]
featured: true
priority: 80
repo: https://github.com/oornnery/sipx
pypi: https://pypi.org/project/sipx/
labs: [sip-message-parser, sip-uri-parser]
cover: assets/code.png
cover_alt: A Python example with sipx, registering extension 1001 on a PBX with digest authentication and printing the status of the response.
---

sipx sends SIP from Python the way httpx sends HTTP: one `AsyncClient`, one `Settings` object and optional Digest
authentication. The package has no runtime dependencies and requires Python 3.14.

```python register.py
import asyncio
from sipx import AsyncClient, AuthDigest, Settings

settings = Settings(from_uri="sip:1001@example.com", timeout=10.0)
auth = AuthDigest(username="1001", password="secret")

async def main() -> None:
    async with AsyncClient(settings=settings, auth=auth) as client:
        response = await client.register("sip:pbx.example.com:5060")
        print(response.status_code, response.reason)

asyncio.run(main())
```

## The client

It has methods for REGISTER, OPTIONS, MESSAGE, INVITE, SUBSCRIBE, ACK, BYE and CANCEL, plus `request()` for any
other method, such as INFO or NOTIFY. A response keeps its `history`: the provisionals and the auth challenges that
came before the final answer.

```python
response = await client.invite("sip:6000@pbx.example.com")
for item in response.history:
    print(item.status_code, item.reason)
print(response.status_code)  # final
```

The behaviour follows RFC 3261 where it shows up on a real network:

- UDP retransmission with T1/T2 backoff, stopped by a provisional on INVITE and skipped on TCP and TLS
- the ACK for a non-2xx final response to INVITE, sent automatically
- rport, with the address the peer saw kept as `learned_address`
- PRACK sent on its own when a provisional asks for 100rel
- Digest with MD5, MD5-sess, SHA-256 and SHA-256-sess, one retry per 401 or 407
- responses matched by Call-ID, CSeq, the top Via branch and the destination port
- TLS with certificate verification and an optional client certificate

Event hooks (`{"request": [...], "response": [...]}`) receive every request and response on the way out and in.
`SIPX_DEBUG=1 uv run python -m sipx.examples.options` runs one of the bundled examples with the messages printed.

## Underneath

The SIP parser and serializer, the SDP model with offer/answer for PCMU, PCMA and telephone-event, and the RTP code
(packets, G.711, RFC 4733 DTMF, a jitter buffer, stats) do no I/O and are tested on their own. G.711 is written in
Python because `audioop` left the standard library in 3.13. The parsers have size limits and reject CR/LF injected in
SIP tokens. Transactions, dialogs and authentication sit above them, then the transports, then the client.

## What it does not do

The client does not run media. The `call` example negotiates SDP and sends ACK and BYE, but no audio goes out;
the RTP modules are there to build on. Answering requests is limited to handlers registered with decorators
(`@client.on_options`, `on_invite`, `on_message`, `on_subscribe`) that receive a request you pass to
`handle_request()`: incoming requests are not routed by the receive loop, so it is not a SIP server. `invite()`
waits for the final response, so CANCEL runs from a second task with an explicit Call-ID. The PRACK, DNS, events,
presence and outbound extensions exist but are not wired into the client. There is no WebSocket transport and no
SRTP, and no license has been chosen yet.
