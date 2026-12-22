---
title: IP address converter
summary: Converts an IPv4 or IPv6 address between notations.
cover: assets/cover.png
cover_alt: "192.0.2.130 as an integer, in hexadecimal, octal and binary, IPv4-mapped and as a reverse DNS name."
created: 2026-12-21
status: draft
category: networks
tags: [IPv4, IPv6]
series: labs
part: 11
tool: ip-converter
---

## What it accepts

The tool detects the notation of what I type and says which one it read. Anything below is the same address, `192.0.2.130`:

| Typed | Read as |
| --- | --- |
| `192.0.2.130` | dotted decimal |
| `3221226114` | 32-bit integer |
| `0xC0000282` (or eight hexadecimal digits with a letter in them) | hexadecimal |
| `030000001202` (a leading 0, or `0o`) | octal |
| `11000000.00000000.00000010.10000010` (dots or spaces, or 32 digits) | binary |
| `130.2.0.192.in-addr.arpa` | reverse DNS name |
| `::ffff:192.0.2.130` | IPv6 |

IPv6 is accepted in any valid form: compressed or not, with `::`, with an IPv4 tail, in brackets, in upper or lower case, with a zone id (which is ignored), or as a full `ip6.arpa` name of 32 nibbles. Plain digits are decimal. So `0300` is octal and `300` is decimal. A number above 4294967295 is an error. Dotted decimal with a leading zero in an octet (`192.0.02.1`) is refused, since stacks disagree on whether it is octal.

## IPv4 outputs

- Integer: `a × 2^24 + b × 2^16 + c × 2^8 + d`. For 192.0.2.130: 192 × 16777216 + 0 × 65536 + 2 × 256 + 130 = 3221226114.
- Hexadecimal: the same 32 bits in base 16, eight digits (`0xC0000282`). Octal: the same value in base 8, with a leading 0 (`030000001202`).
- Binary: one group of eight bits per octet.
- IPv4-mapped IPv6 (RFC 4291): the prefix `::ffff:0:0/96` followed by the 32 bits. It is shown in dotted form and in the hexadecimal form that RFC 5952 produces (`::ffff:c000:282`).
- NAT64: the well-known prefix `64:ff9b::/96` of RFC 6052, followed by the 32 bits.
- 6to4: `2002:` followed by the 32 bits gives a /48 for that address (`2002:c000:282::/48`, RFC 3056). 6to4 is deprecated. RFC 7526 moved RFC 3068 and RFC 6732 to Historic, and says hosts must not enable unicast 6to4 by default.
- Reverse DNS: the octets in the opposite order, under `in-addr.arpa` (RFC 1035).

## IPv6 outputs

- Compressed, as in RFC 5952: lowercase, no leading zeros in a group, `::` for the longest run of zero groups (the leftmost on a tie, never a single group). Expanded: eight groups of four digits.
- Decimal: the 128 bits as one integer, exact (`BigInt`). Hexadecimal without colons: 32 digits. Binary in eight groups of 16 bits.
- Reverse name: the 32 hexadecimal digits in reverse order, one label each, under `ip6.arpa` (RFC 3596).
- Embedded IPv4: when the top 96 bits are `::ffff:0:0` (IPv4-mapped) or `64:ff9b::` (NAT64, RFC 6052), or the first 16 bits are `2002` (6to4, where the IPv4 address is bits 17 to 48), the tool shows the IPv4 address and which of the three it is. NAT64 prefixes other than the /96 well-known one, which carry the IPv4 address in other bit positions, are not decoded.
- MAC from EUI-64: when the 64-bit interface identifier has `ff:fe` in the middle (bytes 4 and 5), the MAC is bytes 1 to 3 and 6 to 8. The universal/local bit (`0x02` in the first byte) is flipped back. `fe80::211:22ff:fe33:4455` gives `00:11:22:33:44:55`. It is a guess: a manually assigned address can contain `ff:fe` by chance. Stable-privacy or temporary addresses (RFC 7217, RFC 8981) do not derive from the MAC at all.

## Limits

It only converts notation. No DNS, no lookup of whom an address belongs to. Nothing leaves the browser. A reverse name must be complete (four octets or 32 nibbles). Octal and hexadecimal input are IPv4 only, because their meaning for a 128-bit number is not established. The abbreviated IPv4 forms of `inet_aton` (`192.168.258`, `0xc0.0.2.130`) are not accepted.

## References

- [RFC 4291, IP version 6 addressing architecture](https://www.rfc-editor.org/rfc/rfc4291) (mapped addresses, EUI-64 in appendix A)
- [RFC 5952, text representation of IPv6 addresses](https://www.rfc-editor.org/rfc/rfc5952)
- [RFC 6052, IPv6 addressing of IPv4/IPv6 translators](https://www.rfc-editor.org/rfc/rfc6052), [RFC 3056, 6to4](https://www.rfc-editor.org/rfc/rfc3056), [RFC 7526, deprecating the 6to4 anycast prefix](https://www.rfc-editor.org/rfc/rfc7526)
- [RFC 1035, in-addr.arpa](https://www.rfc-editor.org/rfc/rfc1035), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
- [RFC 7217](https://www.rfc-editor.org/rfc/rfc7217) and [RFC 8981](https://www.rfc-editor.org/rfc/rfc8981), addresses that do not embed the MAC
