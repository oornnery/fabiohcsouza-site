---
title: SIP URI Parser
summary: Splits a SIP URI into its parts and flags what is malformed.
cover: assets/cover.png
cover_alt: "A SIP URI split into scheme, user, host, port, parameter and header."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [SIP]
part: 4
tool: sip-uri-parser
---

## What it does

You paste a SIP URI and the tool splits it into scheme, display name, user, host, port, parameters and headers. It
takes a bare URI, a name-addr such as `"Alice" <sip:alice@example.com>;tag=1` and `tel:` URIs. It runs in the
browser.

## What it checks

- URI parameters and header parameters: what comes after the `>` belongs to the header (RFC 3261 §20)
- The default port per transport: 5060, 5061 on TLS, 80 and 443 on WebSocket
- A hostname without a port, which goes through NAPTR and SRV before the default (RFC 3263)
- IPv6 in brackets
- A password in the URI, which is obsolete
- A character that should be `%HH`
- `maddr`, `ttl` and `lr`
- `user=phone` and `phone-context` (RFC 3966)
- A duplicated parameter

## Example

```text
"Alice" <sip:+5511912345678@example.com;transport=tls;user=phone>;tag=1928
```

| Part | Value |
| --- | --- |
| Display name | Alice |
| Scheme | sip |
| User | +5511912345678, read as a number because of `user=phone` |
| Host | example.com |
| Port | none; the default for `transport=tls` is 5061 |
| URI parameters | `transport=tls`, `user=phone` |
| Header parameter | `tag=1928`, because it comes after the `>` |

The tool notes that, with no port and a hostname, the client looks up NAPTR and SRV before using 5061.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (SIP and SIPS URI) and §25 (the grammar)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), the `tel` URI
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, locating a server from a URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP over WebSocket
