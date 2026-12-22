# Network diagnostics with icmpx

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Network diagnostics with icmpx |
| Working title (PT) | Diagnóstico de rede com o icmpx |
| Slug | `icmpx-diagnostics` |
| Category | `networks` (Networks) |
| Tags | icmpx, icmp, python, ping, traceroute |
| Series | `network-diagnostics`, part 2 |
| Project | `icmpx` |
| Labs tools | `ip-converter` |
| State | outline |

## Reader and outcome

A Python developer or operator: after reading, they can send ICMP echoes from raw sockets, read RTT and TTL-exceeded replies, and build a traceroute or MTR view.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why build it instead of wrapping `ping` and `mtr`?
- Question: What surprised you about raw sockets (privileges, checksum, matching replies)?
- Question: What would you fix first: it is dormant since 2025, IPv4 only and has no tests in the repo?

## Outline

1. What an ICMP echo is (type 8/0, identifier, sequence, checksum, payload) and why ping needs privileges: raw sockets need `CAP_NET_RAW`, or ping sockets via `net.ipv4.ping_group_range`.
1. Building the packet and its checksum; sending with a chosen TTL.: 
1. Parsing replies: the IP header comes with a raw socket receive; matching by identifier and sequence, including the original echo quoted inside ICMP errors (RFC 792).
1. Traceroute by ICMP echo with increasing TTL (type 11 time exceeded) versus the UDP default of `traceroute`.: 
1. Library API versus the TUI (ping, multiping, traceroute, MTR): what lives where.
1. Limits to state honestly: IPv4 only, Linux in practice, multiping is sequential, loss and jitter computed in the TUI not the library.
1. Use in VoIP: path checks toward a trunk, when ICMP is filtered and what OPTIONS adds.

## Material to collect

- Run `uvx icmpx` in the lab and take screenshots of Ping and Traceroute with documentation targets.
- A capture of one echo and one TTL-exceeded in Wireshark beside the library's parsed result.
- The `setcap` step and its effect, run on your machine (the project has a `--bootstrap-cap` helper).

## References to check

- RFC 792 (ICMP), RFC 1071 (checksum), `raw(7)` and `icmp(7)`: https://man7.org/linux/man-pages/man7/raw.7.html
- PyPI: https://pypi.org/project/icmpx/
- Repository: https://github.com/oornnery/icmpx
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Risks: what not to publish

- The README sample MTR output contains a real traceroute: do not reuse it; capture a new one toward documentation or lab hosts.
- Addresses, hostnames, AS numbers or topologies of real networks (yours, an employer's, a customer's). Use `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32`, ASNs 64496-64511.
