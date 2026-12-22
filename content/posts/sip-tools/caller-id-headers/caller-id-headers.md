---
title: Where the caller's number comes from
summary: From, P-Asserted-Identity, Remote-Party-ID, Privacy and Diversion, and what I check when the number arrives wrong.
cover: assets/cover.png
cover_alt: "Example From, asserted identity and privacy headers."
created: 2026-12-22
status: published
category: voice
tags: [SIP, Caller ID]
part: 18
labs: [sip-message-parser, e164-normalizer]
---

The number shown at the destination can come from more than one header, and each carrier reads a different one. When the caller ID arrives wrong, empty or replaced by the trunk's main number, I compare these headers in the INVITE that left.

## The headers

| Header | What it says |
| --- | --- |
| `From` | What the phone or the PBX claims. Anyone can fill it in. |
| `P-Asserted-Identity` | The identity confirmed by a trusted network. It is what most carriers read. |
| `P-Preferred-Identity` | Which identity the client wants the network to assert. |
| `Remote-Party-ID` | The predecessor of PAI. It never became an RFC, but still shows up in Cisco and old PBXs. |
| `Privacy` | `id` asks the network to remove the PAI before delivering outside the trusted domain. |
| `Diversion` and `History-Info` | The number that diverted the call, and why. |
| `Identity` | The STIR/SHAKEN signature of the calling number. |

```text
From: "Fabio" <sip:1001@pbx.lab.example>;tag=a1
P-Asserted-Identity: <sip:+551140001234@carrier.example>
Privacy: none
Diversion: <sip:+551140005678@carrier.example>;reason=unconditional;counter=1
```

`Privacy: id` requests privacy for the asserted identity. I check whether the proxy removed P-Asserted-Identity before forwarding to an untrusted hop. If From is also anonymized, I check that header separately.

## What I check

- Which header the carrier uses. It is in the trunk's documentation, or I find out by changing one at a time on a test call.
- The format of the number: E.164 with `+`, national with the area code, with or without the leading `0`. The [E.164 normalizer](./e164-normalizer) shows the forms.
- Whether the number belongs to the trunk. A carrier rejects with 403, or swaps in the main number, when the PAI carries a number that is not the customer's.
- Whether the PBX is sending it. In Asterisk PJSIP the PAI only leaves with `send_pai=yes`, and the RPID with `send_rpid=yes`.
- A diverted call: without `Diversion`, the carrier sees the number of the original caller, which is not on the trunk, and rejects.

## References

- [RFC 3325](https://www.rfc-editor.org/rfc/rfc3325), P-Asserted-Identity and P-Preferred-Identity
- [RFC 3323](https://www.rfc-editor.org/rfc/rfc3323), Privacy
- [RFC 5806](https://www.rfc-editor.org/rfc/rfc5806), Diversion, and [RFC 7044](https://www.rfc-editor.org/rfc/rfc7044), History-Info
- [RFC 8224](https://www.rfc-editor.org/rfc/rfc8224), Identity
