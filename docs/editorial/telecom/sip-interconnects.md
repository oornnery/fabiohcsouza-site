# SIP interconnects with carriers

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | SIP interconnects with carriers |
| Working title (PT) | Interconexões SIP com operadoras |
| Slug | `sip-interconnects` |
| Category | `voice` (Voice & SIP) |
| Tags | sip-trunk, carrier, interconnect, interop |
| Series | `carrier-interconnect`, part 1 |
| Project | none |
| Labs tools | `voip-bandwidth`, `sip-response-codes`, `codec-calculator` |
| State | outline |

## Reader and outcome

Someone preparing a trunk to a carrier: after reading, they have a checklist of what to agree on, what to test, and how to read the first failed call.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What do you ask the carrier for before the first test call, and what do you wish you had asked?
- Question: Which interop differences between carriers have cost you the most (number format, identity headers, codecs, DTMF)?
- Question: How do you validate capacity, and what do you do when the carrier's numbers disagree with yours?

## Outline

1. Models: registered trunk versus IP-authenticated peering; what each needs on both sides (addresses, ports, transport UDP/TCP/TLS, SRTP).
1. Numbers: E.164 and the formats a carrier expects, DID delivery in the Request-URI or `To`, outbound caller ID rules, `P-Asserted-Identity` (RFC 3325) and `Privacy` (RFC 3323), `Diversion` or `History-Info`.
1. Media: codec list and order, ptime, DTMF method, fax (T.38 or G.711 passthrough), SRTP.
1. Capacity: concurrent calls and calls per second, bandwidth per call (`voip-bandwidth`).
1. Resilience: redundant signalling addresses, DNS SRV (RFC 3263), OPTIONS health checks (link to the OPTIONS article), failover rules.
1. Security: source-IP allow lists, rate limits, no open relay, TLS where offered.
1. Test plan and acceptance: basic call, early media, DTMF, hold, transfer, fax, long call (session timers, RFC 4028), failure codes; then CDR reconciliation.
1. Reading the first failure: 403, 404, 480, 488, 503 and what each means (link to `sip-response-codes`).

## Material to collect

- A lab version of the checklist: two PBXes standing in for you and a carrier, with the interop knobs changed one at a time.
- Captures of an INVITE with PAI/Privacy and of a 488 for a codec mismatch, from the lab.
- Your own acceptance checklist, with every carrier-specific item removed.

## References to check

- RFC 3261, RFC 3263, RFC 3325, RFC 3323, RFC 4028, RFC 7044 (History-Info), RFC 5806 (Diversion), ITU-T E.164
- RFC 3362 (image/t38 media type) for fax
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA PBX | Carrier
PBX -> Carrier: INVITE (PAI, SDP PCMA)
PBX <- Carrier: 100 Trying
PBX <- Carrier: 183 Session Progress (early media)
PBX <- Carrier: 200 OK
PBX -> Carrier: ACK
```

## Risks: what not to publish

- Anything about a real carrier: name, IPs, contract, quirks, or an employer's setup. Describe patterns only.
- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
