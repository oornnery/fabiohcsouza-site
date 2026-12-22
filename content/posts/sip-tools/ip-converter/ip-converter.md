---
title: IP address converter
summary: Converts an IPv4 or IPv6 address between notations.
cover: assets/cover.png
cover_alt: "192.0.2.130 as an integer, in hexadecimal, octal and binary, IPv4-mapped and as a reverse DNS name."
created: 2026-12-21
updated: 2026-12-22
status: published
category: networks
tags: [IPv4, IPv6]
part: 3
tool: ip-converter
---

## What it does

It converts an IPv4 or IPv6 address between notations. The tool detects the notation typed: dotted decimal, integer,
hexadecimal, octal, binary, reverse DNS name or IPv6. It runs in the browser.

## What it shows

- IPv4: integer, hexadecimal, octal, binary, IPv4-mapped, NAT64, 6to4 and reverse DNS
- IPv6: compressed (RFC 5952), expanded, decimal, hexadecimal, binary and reverse name
- The IPv4 embedded in an IPv4-mapped, NAT64 or 6to4 address
- The MAC from an EUI-64

## Example

For `192.0.2.130`:

| Notation | Value |
| --- | --- |
| Integer | `3221226114` |
| Hexadecimal | `0xC0000282` |
| Octal | `030000001202` |
| Binary | `11000000.00000000.00000010.10000010` |
| IPv4-mapped | `::ffff:192.0.2.130` |
| NAT64 | `64:ff9b::c000:282` |
| Reverse DNS | `130.2.0.192.in-addr.arpa` |

I use it when a log or a CDR has the address as an integer or in hexadecimal, and to build the PTR name.

## References

- [RFC 4291, IP version 6 addressing architecture](https://www.rfc-editor.org/rfc/rfc4291) (mapped addresses, EUI-64 in appendix A)
- [RFC 5952, text representation of IPv6 addresses](https://www.rfc-editor.org/rfc/rfc5952)
- [RFC 6052, IPv6 addressing of IPv4/IPv6 translators](https://www.rfc-editor.org/rfc/rfc6052), [RFC 3056, 6to4](https://www.rfc-editor.org/rfc/rfc3056), [RFC 7526, deprecating the 6to4 anycast prefix](https://www.rfc-editor.org/rfc/rfc7526)
- [RFC 1035, in-addr.arpa](https://www.rfc-editor.org/rfc/rfc1035), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
- [RFC 7217](https://www.rfc-editor.org/rfc/rfc7217) and [RFC 8981](https://www.rfc-editor.org/rfc/rfc8981), addresses that do not embed the MAC
