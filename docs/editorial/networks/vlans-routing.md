# VLANs and routing

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | VLANs and routing |
| Working title (PT) | VLANs e roteamento |
| Slug | `vlans-routing` |
| Category | `networks` (Networks) |
| Tags | vlan, routing, 802.1q, linux, qos |
| Series | `routing-in-practice`, part 1 |
| Project | none |
| Labs tools | `subnet-calculator` |
| State | outline |

## Reader and outcome

Someone building a small segmented network: after reading, they can design VLANs, trunk them, route between them and mark voice traffic.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which segmentation did you build (voice, data, management), and what broke first?
- Question: Where does the router sit in your designs: router on a stick, an L3 switch, a Linux box?
- Question: Which VoIP symptoms came from the network and not the PBX?

## Outline

1. 802.1Q: the 4-byte tag, a 12-bit VID, access versus trunk ports, native VLAN, why mixed tags cause leaks.
1. A plan with documentation subnets, one per VLAN (`192.0.2.0/24` voice, `198.51.100.0/24` data, `203.0.113.0/24` management).: 
1. Inter-VLAN routing: router on a stick, SVIs, and the same on Linux (`ip link add link eth0 name eth0.10 type vlan id 10`).
1. Voice VLAN: LLDP-MED or vendor discovery, DSCP EF (46) for RTP and CS3 for signalling (RFC 2474, RFC 3246), 802.1p, and checking that markings survive the path.
1. DHCP and gateways per VLAN, and firewall rules between VLANs.: 
1. Diagnosing: `ip -d link`, `bridge vlan show`, `tcpdump -e -n -i eth0 vlan`, a ping between VLANs and what a missing return route looks like.

## Material to collect

- A lab (Linux VMs or a cheap managed switch) with the configs, the VLAN plan and `tcpdump -e` output showing tags.
- DSCP marks seen in a capture of a voice call.
- Which equipment you used: write it in the post.

## References to check

- IEEE 802.1Q, RFC 2474 (DSCP), RFC 3246 (EF PHB)
- Linux: `ip-link(8)` and `bridge(8)` man pages at https://man7.org/linux/man-pages/
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Risks: what not to publish

- Addresses, hostnames, AS numbers or topologies of real networks (yours, an employer's, a customer's). Use `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`, `2001:db8::/32`, ASNs 64496-64511.
- Switch model, vendor config dumps from work.
