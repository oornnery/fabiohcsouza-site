---
title: SIP URI Parser
summary: Splits a SIP URI into its parts and flags what is malformed.
cover: assets/cover.png
cover_alt: "A SIP URI split into scheme, user, host, port, parameter and header."
created: 2026-12-21
status: draft
category: voice
tags: [SIP]
series: labs
part: 1
tool: sip-uri-parser
---

## What it reads

Paste a SIP URI and the tool splits it up. It can be a bare URI, like `sip:alice@example.com;transport=tcp`, or a name-addr, the form of `From`, `To`, `Contact` and `Route`: `"Alice" <sip:alice@example.com>;tag=1`.

You get scheme, display name, user, password, host with its type (hostname, IPv4, IPv6), port, URI parameters, URI headers and the parameters after the `>`.

`tel:` URIs and `sip:` URIs with `user=phone` work too. For those you get the number, whether it is global (`+` and E.164 digits) or local, and its parameters.

Everything runs in the page and nothing is sent or stored, so you can paste URIs from a real trace.

## What the checks mean

- Parameters after the `>` belong to the header, the ones inside the `<>` to the URI. `<sip:a@example.com;lr>;tag=1` has one URI parameter and one header parameter. In a header, a URI with parameters, a `?` or a comma has to go inside angle brackets (RFC 3261 §20). Without them `;tag=1` is ambiguous. If you paste a bare URI, the tool reads its parameters as URI parameters and tells you so.
- Default port. With no port, `sip:` goes to 5060 on UDP and TCP, and `sips:` or `transport=tls` to 5061. With `transport=ws` (RFC 7118) it is 80 for `sip:` and 443 for `sips:`. `transport=wss`, common in browser clients, I read as 443. `sips:` works over TCP or SCTP, not over UDP (RFC 3261 §26.2.2). The tool shows the port that would be used and whether the transport was written or implied.
- Hostname without a port. Here the client does not go straight to 5060. It looks up NAPTR and SRV records (RFC 3263) and only uses the default if they do not exist. With a numeric port it skips the SRV step and resolves the name straight to an address. So `sip:example.com` and `sip:example.com:5060` can reach different servers.
- IPv6. The address goes in brackets: `sip:[2001:db8::1]:5060`. Without them the colons get mixed up with the port, and the grammar does not allow it.
- Password. `sip:user:pass@host` is allowed but deprecated, because the password travels in clear text (RFC 3261 §19.1.1). The tool hides it unless you tick the box.
- Escaping. Anything that is not a letter, a digit, a few marks or the reserved set has to be written as `%HH`. A space, a quote or a `<` in the user part usually means the URI was built by joining strings. That breaks at the first strict proxy.
- `maddr`, `ttl`, `lr`. `maddr` replaces the host as the destination. `ttl` only makes sense with a multicast `maddr`. In RFC 3261 `lr` has no value. `lr=true` is the older RFC 2543 style, still seen around.
- `user=phone`. It says the user part is a phone number. A number with a `+` and no `user=phone` is a plain user name to the proxy, which may route it differently. A local number (no `+`) needs `phone-context`, and a global number must not have it (RFC 3966).
- Duplicate parameters. A URI cannot have the same parameter name twice.

## Limits

I check the syntax, not the meaning.

- It does not resolve DNS and does not know whether the host exists.
- It does not compare two URIs for equivalence. RFC 3261 §19.1.4 has the rules on case and escaping for that.
- Unknown parameters are listed but not judged.
- Only `sip`, `sips` and `tel` are parsed.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (SIP and SIPS URI) and §25 (the grammar)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), the `tel` URI
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, locating a server from a URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP over WebSocket
