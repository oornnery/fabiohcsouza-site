# Configuring extensions and SIP trunks in Issabel

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Configuring extensions and SIP trunks in Issabel |
| Working title (PT) | Configurando ramais e troncos SIP no Issabel |
| Slug | `issabel-extensions-trunks` |
| Category | `voice` (Voice & SIP) |
| Tags | issabel, asterisk, sip-trunk, freepbx |
| Series | `issabel-lab`, part 2 |
| Project | none |
| Labs tools | `sip-uri-parser`, `sip-response-codes` |
| State | outline |

## Reader and outcome

Someone with the lab from part 1: after reading, they create extensions, bring up a trunk between two lab PBXes (or a PBX and a test answerer) and read the registration and qualify state.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which mistakes in extension or trunk setup have cost you the most time (context, `insecure`/identify, `host=dynamic`, codec order)?
- Question: How do you test a trunk before a carrier exists?
- Question: Do you use chan_sip or PJSIP on the lab, and why?

## Outline

1. Extension anatomy: secret, context, codecs, `qualify`/`qualify_frequency`, DTMF mode, NAT options. What each field does on the wire.
1. Creating extensions in the web interface and where the result lands (`sip_additional.conf` or `pjsip.endpoint*.conf`); edit custom files, not generated ones.: 
1. Two trunk models: registration-based (the PBX registers to the provider) and IP-based (peer authenticated by source address). Show both.
1. Trunk settings: peer details, register string, outbound caller ID, matching of inbound calls to the right peer.
1. Lab trunk: PBX A to PBX B in two VMs, or to a `simple-phone` answerer; the dial test.
1. Verification: registry state, `qualify` result and latency, a call end to end with the ladder.
1. Pitfalls: one-way registration, a wrong `from-trunk` context, 401 versus 403, `insecure=invite` legacy.

## Material to collect

- Screenshots of an extension and a trunk form with placeholder credentials.
- Generated config snippets (peer or endpoint, aor, identify) from the lab.
- `sip show registry` / `pjsip show registrations` and `pjsip show contacts` or `sip show peers` output.
- A call capture with the INVITE, 401, authenticated INVITE, 200 OK sequence.

## References to check

- Asterisk PJSIP configuration: https://docs.asterisk.org/
- RFC 3261 §10, §22; RFC 3581 (rport)
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA PBX-A | PBX-B
PBX-A -> PBX-B: INVITE
PBX-A <- PBX-B: 100 Trying
PBX-A <- PBX-B: 180 Ringing
PBX-A <- PBX-B: 200 OK
PBX-A -> PBX-B: ACK
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Real provider names, trunk credentials or contract details.
