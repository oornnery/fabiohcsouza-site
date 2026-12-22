---
title: Subnet calculator (IPv4 and IPv6)
summary: Network, range and mask of an IPv4 or IPv6 address with a prefix.
cover: assets/cover.png
cover_alt: "192.0.2.130/26 split into network, netmask, wildcard, broadcast and host range."
created: 2026-12-21
updated: 2026-12-22
status: published
category: networks
tags: [IPv4, IPv6]
part: 2
tool: subnet-calculator
---

## What it accepts

An address with a prefix: `192.0.2.130/26` or `2001:db8:abcd::1/56`. For IPv4 also an address followed by a dotted mask: a netmask (`192.0.2.130 255.255.255.192`) or a wildcard (`192.0.2.130 0.0.0.63`), with a space or a slash between them. An address with no prefix is a single host: /32 or /128. IPv6 may be in brackets. A zone id (`fe80::1%eth0`) is ignored.

## How the IPv4 values are computed

Everything is integer arithmetic on the 32 bits of the address, for prefix p:

```
netmask   = (2^32 − 1) XOR (2^(32−p) − 1)       p ones, then 32−p zeros
wildcard  = 2^(32−p) − 1                          the host bits
network   = address AND netmask
broadcast = network OR wildcard
addresses = 2^(32−p)
usable    = 2^(32−p) − 2                          network and broadcast are not hosts
```

For `192.0.2.130/26` the last octet is 130 = `10000010`. The mask keeps the first two bits (`10`). So the network ends in `10000000` = 128, and the broadcast in `10111111` = 191. The first host is 129, the last 190. There are 64 addresses and 62 usable hosts. The binary view marks the network bits in bold and the host bits in colour.

## /31 and /32

A /30 and larger follows the formulas above. A /31 has two addresses and no broadcast. Both are hosts, which is how RFC 3021 uses it on point-to-point links. A /32 is one address, a host route, and the usable count is 1. In both cases, the broadcast field is empty.

## References

- [RFC 4632, CIDR](https://www.rfc-editor.org/rfc/rfc4632), [RFC 3021, /31 on point-to-point links](https://www.rfc-editor.org/rfc/rfc3021)
- [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), [RFC 6598](https://www.rfc-editor.org/rfc/rfc6598), [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737), [RFC 6890](https://www.rfc-editor.org/rfc/rfc6890)
- [IANA IPv4 special-purpose address registry](https://www.iana.org/assignments/iana-ipv4-special-registry/)
- [IANA IPv6 special-purpose address registry](https://www.iana.org/assignments/iana-ipv6-special-registry/)
- [RFC 4291, IPv6 addressing](https://www.rfc-editor.org/rfc/rfc4291), [RFC 5952, text representation](https://www.rfc-editor.org/rfc/rfc5952), [RFC 6164, /127](https://www.rfc-editor.org/rfc/rfc6164), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
