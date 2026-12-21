---
title: SIP URI Parser
summary: "Splits a sip:, sips: or tel: URI, or a name-addr with its header parameters, into scheme, user, host, port, parameters and headers, and lists what is malformed."
created: 2026-12-21
status: draft
category: voice
tags: [SIP]
series: labs
part: 1
tool: sip-uri-parser
---

## What it reads

Paste a bare URI (`sip:alice@example.com;transport=tcp`) or a name-addr, the form used in `From`, `To`, `Contact` and `Route`: `"Alice" <sip:alice@example.com>;tag=1`. The tool shows the scheme, display name, user, password, host with its type (hostname, IPv4, IPv6), port, URI parameters, URI headers and the parameters after the `>`.

It also works for `tel:` URIs and for `sip:` URIs with `user=phone`. For those it shows the number, whether it is global (`+` and E.164 digits) or local, and its parameters.

Everything runs in the page. Nothing is sent and nothing is stored, so you can paste URIs from a real trace.

## What the checks mean

- Parameters after `>` belong to the header, inside `<>` to the URI. `<sip:a@example.com;lr>;tag=1` has one URI parameter and one header parameter. In a header, a URI that has parameters, a `?` or a comma must be inside angle brackets (RFC 3261 §20), or `;tag=1` would be ambiguous. This tool reads the parameters of a bare URI as URI parameters and tells you so.
- Default port. With no port, `sip:` implies 5060 for UDP and TCP, and `sips:` or `transport=tls` imply 5061. With `transport=ws` (RFC 7118) it is 80 for `sip:` and 443 for `sips:`; `transport=wss`, common in browser clients, is read as 443. `sips:` over TCP or SCTP is valid, over UDP it is not (RFC 3261 §26.2.2). The tool shows the port that would be used and whether the transport was written or implied.
- Hostname without a port. With a hostname and no port, a client does not just use 5060: it looks up NAPTR and SRV records (RFC 3263) and falls back to the default only if they do not exist. With a numeric port the SRV step is skipped and the name is resolved to an address. This explains why `sip:example.com` and `sip:example.com:5060` can reach different servers.
- IPv6. The address must be in brackets: `sip:[2001:db8::1]:5060`. Without them, the colons are ambiguous with the port, and the grammar forbids it.
- Password. A password in `sip:user:pass@host` is allowed but deprecated, since it travels in clear text (RFC 3261 §19.1.1). The tool hides it unless you tick the box.
- Escaping. Anything outside letters, digits, a few marks and the reserved set must be written as `%HH`. A space, a quote or a `<` in a user part usually means the URI was built by string concatenation and will break at the first proxy that is strict.
- `maddr`, `ttl`, `lr`. `maddr` replaces the host as the destination. `ttl` only makes sense with a multicast `maddr`. `lr` is written without a value in RFC 3261. `lr=true` is the older RFC 2543 style, still seen in the wild.
- `user=phone`. It says the user part is a telephone number. A number with a `+` but without `user=phone` is a plain user name for the proxy, which may route it differently. A local number (no `+`) needs `phone-context`, and a global number must not have it (RFC 3966).
- Duplicate parameters. A parameter name must not appear twice in a URI.

## Limits

I check the syntax, not the meaning. The tool does not resolve DNS, does not know whether the host exists and does not compare two URIs for equivalence (RFC 3261 §19.1.4 has rules about case and escaping for that). Unknown parameters are listed but not judged. Only `sip`, `sips` and `tel` are parsed.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (SIP and SIPS URI) and §25 (the grammar)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), the `tel` URI
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, locating a server from a URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP over WebSocket
