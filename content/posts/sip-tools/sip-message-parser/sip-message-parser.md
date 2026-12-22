---
title: SIP Message Parser
summary: Reads a raw SIP message and explains each header.
cover: assets/cover.png
cover_alt: "A SIP INVITE with its Via, From, To, Call-ID, CSeq and Contact headers."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [SIP]
part: 9
tool: sip-message-parser
---

## What it does

You paste a SIP message and the tool lists the headers in the order they arrived, expands the compact forms and
splits the headers that carry a list. Below come the Via hops, From and To with their tags, CSeq, Call-ID, Contact,
the route set and the body. It runs in the browser.

## What it checks

- The mandatory headers of a request and of a response (RFC 3261 §8.1.1 and §8.2.6)
- The CSeq method equal to the one in the request line
- A `branch` in every Via, with the magic cookie `z9hG4bK`
- The From and To tags
- A Contact in the INVITE and in the 2xx
- `lr` in Route and Record-Route
- Content-Length against the real size of the body
- Content-Type when there is a body
- Max-Forwards 0
- WWW-Authenticate in a 401 and Proxy-Authenticate in a 407

## Example

```text
INVITE sip:1002@pbx.lab.example SIP/2.0
v: SIP/2.0/UDP 192.0.2.10:5060;branch=abc123
f: <sip:1001@pbx.lab.example>;tag=a1
t: <sip:1002@pbx.lab.example>
i: lab-call-01@lab.example
CSeq: 1 INVITE
Max-Forwards: 70
l: 0
```

The tool expands `v`, `f`, `t`, `i` and `l` to Via, From, To, Call-ID and Content-Length and points out three things:

- The Via branch does not start with `z9hG4bK`, so it is not an RFC 3261 transaction id.
- To has no tag: the request is outside a dialog, which is normal for an initial INVITE.
- Contact is missing, and an INVITE requires it.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §7 (messages), §8.1.1 and §8.2.6 (mandatory headers), §18.3 (framing), §20 (header fields)
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263), locating SIP servers
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118) §5, SIP over WebSocket
- [RFC 3265](https://www.rfc-editor.org/rfc/rfc3265) and [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), the compact forms for Event and Refer-To
