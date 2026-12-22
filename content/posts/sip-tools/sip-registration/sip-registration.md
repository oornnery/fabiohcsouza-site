---
title: Debugging a SIP registration
summary: What I read in the REGISTER, the 401 and the 200 OK when an extension or a trunk does not register.
cover: assets/cover.png
cover_alt: "A REGISTER challenge, success response and a 300-second contact lifetime."
created: 2026-12-22
status: published
category: voice
tags: [SIP, REGISTER, NAT]
part: 12
labs: [digest-calculator, sip-timers, sip-message-parser]
---

When an extension or a trunk does not register, I read the REGISTER exchange in the capture. This example shows a successful registration with a 401 challenge.

## The normal exchange

```text
REGISTER sip:pbx.lab.example SIP/2.0        CSeq: 1 REGISTER
SIP/2.0 401 Unauthorized                    WWW-Authenticate: Digest realm="lab", nonce="8f2c…"
REGISTER sip:pbx.lab.example SIP/2.0        CSeq: 2 REGISTER, Authorization: Digest username="1001", response="…"
SIP/2.0 200 OK                              Contact: <sip:1001@192.0.2.10:5060>;expires=300
```

The first 401 is part of authentication. It is only a problem when the second REGISTER also comes back with an error. A proxy uses 407, with `Proxy-Authenticate` and `Proxy-Authorization`.

In Wireshark I filter with `sip.CSeq.method == "REGISTER"`.

## What each response means

- A second 401: wrong password, username or realm. I check the response in the [digest calculator](./digest-calculator). With `stale=true` the nonce expired and the client only has to retry.
- 403: the server refused the registration. Usually an IP ACL, or a block after several wrong passwords.
- 404: the user or the domain in To does not exist on the server.
- 423 Interval Too Brief: the requested `Expires` is below the minimum. The server sends the accepted value in `Min-Expires`.
- No response: I check whether REGISTER reached the server and whether a response appears at the other capture point. The client retransmits at 0.5, 1, 2 and 4 s, as the [timer calculator](./sip-timers) shows, and I go to the [network guide](./network-diagnostics).

## Expires and Contact

In the 200 OK I read the `expires` of the Contact. The server decides the value, and the client registers again before it runs out.

Behind NAT the Contact leaves with a private address. The server has to keep the address the REGISTER came from. In the Via that shows as `received=` and `rport=`. If it stores the Contact as sent, the extension registers and receives no calls.

## Keepalive

NAT forgets an idle UDP mapping in 30 to 120 seconds, depending on the router. With an `expires` of 3600 and no keepalive, the extension registers, calls out and stops receiving calls after a few minutes. I fix it with a shorter `expires`, a periodic OPTIONS from the server or the client's keepalive.

## Check on the server

```bash
asterisk -rx 'pjsip show contacts'
kamctl ul show
fs_cli -x 'sofia status profile internal reg'
```

I compare the Contact and the time left with what the capture showed.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §10 (registration) and §22 (authentication)
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 5626](https://www.rfc-editor.org/rfc/rfc5626), keepalive and outbound
- [RFC 7616](https://www.rfc-editor.org/rfc/rfc7616), digest
