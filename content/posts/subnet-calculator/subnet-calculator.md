---
title: Subnet calculator (IPv4 and IPv6)
summary: Network, range and mask of an IPv4 or IPv6 address with a prefix.
cover: assets/cover.png
cover_alt: "192.0.2.130/26 split into network, netmask, wildcard, broadcast and host range."
created: 2026-12-21
status: draft
category: networks
tags: [IPv4, IPv6]
series: labs
part: 10
tool: subnet-calculator
---

## What it accepts

An address with a prefix: `192.0.2.130/26` or `2001:db8:abcd::1/56`. For IPv4 also an address followed by a dotted mask: a netmask (`192.0.2.130 255.255.255.192`) or a wildcard (`192.0.2.130 0.0.0.63`), with a space or a slash between them. An address with no prefix is a single host: /32 or /128. IPv6 may be in brackets. A zone id (`fe80::1%eth0`) is ignored.

IPv4 octets are decimal. I refuse leading zeros (`192.0.02.1`), because some stacks read them as octal and others as decimal. The result updates as I type. Nothing is sent anywhere.

A dotted mask is read first as a netmask: ones from the left, then zeros. If that fails, it is read as a wildcard: zeros, then ones to the right. So `0.0.0.0` is /0, not a wildcard for /32. A mask such as `255.0.255.0` is neither and gives an error.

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

The previous and next subnet are the network minus and plus the block size, with the same prefix. There is none before 0.0.0.0 or after 255.255.255.255.

## /31 and /32

A /30 and larger follows the formulas above. A /31 has two addresses and no broadcast. Both are hosts, which is how RFC 3021 uses it on point-to-point links. A /32 is one address, a host route, and the usable count is 1. In both cases, the broadcast field is empty.

## Type of address

The block is checked against the IANA special-purpose registries (RFC 6890 and its updates). The answer is the smallest special range that contains the whole block. When the block is larger and holds a special range inside, the page says so instead of picking one. IPv4 ranges recognised:

- 0.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12 and 192.168.0.0/16 (private, RFC 1918)
- 100.64.0.0/10 (shared address space for carrier-grade NAT, RFC 6598)
- 127.0.0.0/8, 169.254.0.0/16 and 192.0.0.0/24
- the three documentation blocks 192.0.2.0/24, 198.51.100.0/24 and 203.0.113.0/24 (RFC 5737)
- 192.88.99.0/24 (6to4 relay anycast, deprecated by RFC 7526)
- 198.18.0.0/15, multicast 224.0.0.0/4, 240.0.0.0/4 and 255.255.255.255

Anything else is public.

The classful class (A to E) is historic. Addressing has been classless since CIDR (RFC 4632). I show it because it still appears in old documents and exams.

## IPv6

The same arithmetic with 128 bits, in `BigInt`. The address count is exact (2^64 is 18446744073709551616) and is shown also as a power of two. The compressed form follows RFC 5952: lowercase hexadecimal, no leading zeros in a group, `::` replaces the longest run of zero groups (the leftmost one on a tie), and never a single group. The expanded form always has eight groups of four digits. An IPv4-mapped address is shown in hexadecimal groups, without a dotted tail.

The number of /64 subnets is 2^(64−p) when p ≤ 64, and empty for longer prefixes. A /127 has two addresses for a point-to-point link (RFC 6164), and a /128 is one host. IPv6 has no broadcast, so the first and last addresses of a prefix are both usable.

The reverse zone (`ip6.arpa`, RFC 3596) is the nibbles of the network, reversed and separated by dots. A zone exists only when the prefix is a multiple of 4 bits: a /56 has 14 nibbles. A /57 has no single zone, and the field says so.

IPv6 types recognised:

- ::/128, ::1/128 and ::ffff:0:0/96 (IPv4-mapped)
- 64:ff9b::/96 (RFC 6052) and 64:ff9b:1::/48 (RFC 8215)
- 100::/64 (RFC 6666)
- 2001::/32 (Teredo, RFC 4380)
- 2001:db8::/32 (RFC 3849) and 3fff::/20 (RFC 9637), for documentation
- 2002::/16 (6to4, deprecated by RFC 7526)
- fc00::/7 (unique local, RFC 4193)
- fe80::/10 and fec0::/10 (site-local, deprecated by RFC 3879)
- ff00::/8 and 2000::/3 (global unicast)

Space outside those ranges is reported as reserved.

## Splitting

Give a number of subnets or a new prefix. A number is rounded up to a power of two, since a prefix cannot split a block into three: 3 gives 4 subnets of prefix p+2, and the page says so. The list shows the first 256 subnets with the range of usable hosts in each. The count line gives the real total, which for IPv6 can be astronomically larger. The new prefix has to be longer than the original and fit the address length.

## Limits

Only the address and prefix are interpreted. The tool does not look up DNS, does not check whether an address is in use and does not know who holds a block. A host with bits set after the prefix is accepted: the result is the subnet that contains it.

## References

- [RFC 4632, CIDR](https://www.rfc-editor.org/rfc/rfc4632), [RFC 3021, /31 on point-to-point links](https://www.rfc-editor.org/rfc/rfc3021)
- [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), [RFC 6598](https://www.rfc-editor.org/rfc/rfc6598), [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737), [RFC 6890](https://www.rfc-editor.org/rfc/rfc6890)
- [IANA IPv4 special-purpose address registry](https://www.iana.org/assignments/iana-ipv4-special-registry/)
- [IANA IPv6 special-purpose address registry](https://www.iana.org/assignments/iana-ipv6-special-registry/)
- [RFC 4291, IPv6 addressing](https://www.rfc-editor.org/rfc/rfc4291), [RFC 5952, text representation](https://www.rfc-editor.org/rfc/rfc5952), [RFC 6164, /127](https://www.rfc-editor.org/rfc/rfc6164), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
