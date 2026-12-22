---
title: Network checks before a SIP call
summary: DNS, route, sockets, port, TLS, NAT, MTU and DSCP before debugging signaling or audio.
cover: assets/cover.png
cover_alt: Wireshark showing a DNS SRV query and an answer for the SIP server in the lab.
created: 2026-12-22
status: draft
category: networks
tags: [SIP, DNS, TCPdump, Routing, NAT, TLS]
part: 1
labs: [ip-converter, subnet-calculator, sdp-inspector]
---

When registration fails or a call has one-way audio, I start with the host and the network path. I want to know which name resolved, which interface the host chose and what reached each capture point.

## Installation

### Debian

```bash
sudo apt update
sudo apt install tcpdump bind9-dnsutils iproute2 mtr-tiny traceroute iperf3 netcat-openbsd openssl
```

### Arch Linux

```bash
sudo pacman -S tcpdump bind iproute2 mtr traceroute iperf3 openbsd-netcat openssl
```

## DNS and SIP discovery

```bash
dig +short lab.example NAPTR
dig +short _sip._udp.lab.example SRV
dig +short pbx.lab.example A
dig +short pbx.lab.example AAAA
dig +short -x 198.51.100.20
```

```text
10 60 5060 pbx.lab.example.
198.51.100.20
```

I check NAPTR and SRV when the SIP domain uses service discovery. An SRV answer has priority, weight, port and target, in that order: here priority 10, weight 60, port 5060 and `pbx.lab.example`. I then resolve the target to an address. If the account has a server and port configured, I start with those.

An empty SRV answer means the client falls back to the A or AAAA record of the domain on the default port. If the SRV points to a name that does not resolve, registration fails before any SIP packet leaves.

![TShark output showing the DNS query name, SRV priority, weight, port and target](assets/dns-tshark.png "The recorded SRV answer points to pbx.lab.example on port 5060.")

## Route, local sockets and reachability

```bash
ip route get 198.51.100.20
ss -lunp
ss -ltnp
ping -c 4 198.51.100.20
mtr -r -c 10 198.51.100.20
```

```text
198.51.100.20 via 192.0.2.1 dev eth0 src 192.0.2.10 uid 1000
UNCONN 0 0 0.0.0.0:5060 0.0.0.0:* users:(("asterisk",pid=812,fd=14))
```

`ip route get` shows the gateway, the interface and the source address (`src`). With a VPN or two interfaces, that `src` is what goes into the Via and the SDP, so I check it is the one the other side expects. `ss` runs on the host that should be listening: without the line for port 5060, the service is not up or is bound to another address.

Ping and MTR show reachability and timing over ICMP. Loss at one intermediate hop with 0 % at the final destination is a router rate-limiting ICMP. Loss that starts at a hop and continues to the end is real. To measure throughput I use iperf3 between two machines I control.

## Port and TLS

```bash
nc -vz pbx.lab.example 5061
openssl s_client -connect pbx.lab.example:5061 -servername pbx.lab.example </dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

`nc` confirms the TCP port opens. Over UDP it proves nothing, because nothing answers without a SIP request. For UDP I send an OPTIONS, from [Sonare](./sonare-call-quality) or [SIPp](./sipp-scenarios).

On TLS I look at three things: the name in the certificate (`subject` or SAN) equal to the name the client uses, the validity (`notAfter`) and the issuer. An expired certificate or one with another name shows up in the client as a failed registration, with no SIP code.

## NAT and SIP ALG

```bash
dig +short myip.opendns.com @resolver1.opendns.com
```

I compare the public address with what the client put in the Via, the Contact and the `c=` line of the SDP. A private address in `c=` is the most common cause of one-way audio: the other side sends RTP to an address that does not exist on the internet.

If the message that reaches the server differs from the one that left the client (a rewritten Contact, a changed Call-ID, another port in the SDP), there is a SIP ALG in the router. I capture on both sides to confirm it and turn the ALG off.

## MTU and fragmentation

```bash
ping -M do -s 1472 -c 2 198.51.100.20
```

With a 1472-byte payload the packet is 1500 bytes. If `message too long` comes back, the path MTU is smaller, which is common with PPPoE and tunnels. An INVITE with many codecs and headers goes over 1300 bytes and fragments over UDP. A lost fragment becomes an INVITE with no answer. Then I switch the transport to TCP or cut codecs from the offer.

## DSCP

```bash
sudo tcpdump -i eth0 -nn -v -c 5 'udp portrange 40000-40010'
```

In the `tcpdump -v` output, `tos 0xb8` is DSCP 46 (EF), the usual value for RTP. Signaling usually leaves with `0x60` (CS3) or `0x68` (AF31). I check both sides of the link: `tos 0x0` on arrival means something on the path cleared the marking and voice shares the queue with everything else.

## Capture one test call

```bash
sudo tcpdump -i eth0 -nn -s 0 -c 500 -w sip-lab.pcap \
  'host 198.51.100.20 and (port 5060 or udp portrange 40000-40010)'
```

I replace the interface, address and ports with the ones from the call. I get the media endpoints from the SDP. If SIP and RTP use different hosts, I include both addresses. For one-way audio I compare captures on both sides of the suspected point and check the source, destination and SSRC in each. Then I open the file in [sngrep and Wireshark](./sip-capture).

I use SIPp when I need to repeat the same signaling scenario, Termshark when I only have a terminal, and [Sonare](./sonare-call-quality) when I want to compare a capture with what the softphone saw.

## References

- [RFC 3263, locating SIP servers](https://www.rfc-editor.org/rfc/rfc3263)
- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §18.1.1, when to move from UDP to TCP because of size
- [RFC 4594, DiffServ service classes](https://www.rfc-editor.org/rfc/rfc4594)
- [tcpdump manual](https://www.tcpdump.org/manpages/tcpdump.1.html)
