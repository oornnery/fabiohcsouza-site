# My network troubleshooting toolbox

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | My network troubleshooting toolbox |
| Working title (PT) | Minha caixa de ferramentas para diagnóstico de rede |
| Slug | `network-troubleshooting-tools` |
| Category | `networks` (Networks) |
| Tags | troubleshooting, tcpdump, wireshark, mtr, dns |
| Series | `network-diagnostics`, part 1 |
| Project | none |
| Labs tools | `ip-converter`, `subnet-calculator` |
| State | outline |

## Reader and outcome

Someone chasing a network problem: after reading, they have a layered method and the command for each step.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which tool solved the problem you were sure was something else?
- Question: In which order do you go through the layers, and when do you skip steps?
- Question: Which tools do you install on every server?

## Outline

1. Method: confirm the symptom, find the layer, change one thing at a time, keep the capture.
1. Link and address: `ip a`, `ip r`, `ip neigh`, `arping`.
1. Reachability and path: `ping`, `mtr`, `traceroute -I`/`-T`, and what filtered ICMP looks like.
1. Name resolution: `dig`, `dig +trace`, `resolvectl`; SRV records for SIP.
1. Ports and TLS: `ss`, `nc`, `curl -v`, `openssl s_client`.
1. Packets: `tcpdump` filters, writing a pcap, reading it in Wireshark or `tshark`.
1. Throughput and loss: `iperf3`, `tc netem` to reproduce.

## Material to collect

- A single problem walked through with the tools, reproduced in a lab with documentation addresses.
- The exact commands and the relevant output lines.

## References to check

- `tcpdump(8)`, `ss(8)`, `ip(8)` at https://man7.org/linux/man-pages/
- Wireshark: https://www.wireshark.org/docs/

## Risks: what not to publish

- Addresses, hostnames, AS numbers or topologies of real networks (yours, an employer's, a customer's). Use `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32`, ASNs 64496-64511.
- Captures with real payloads.
