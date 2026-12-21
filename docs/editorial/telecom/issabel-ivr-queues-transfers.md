# IVR, queues and transfers in Issabel

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | IVR, queues and transfers in Issabel |
| Working title (PT) | URA, filas e transferências no Issabel |
| Slug | `issabel-ivr-queues-transfers` |
| Category | `voice` (Voice & SIP) |
| Tags | issabel, asterisk, ivr, queues, transfer |
| Series | `issabel-lab`, part 4 |
| Project | none |
| Labs tools | `sip-flow`, `sdp-inspector` |
| State | outline |

## Reader and outcome

Someone with routes working: after reading, they build an IVR with timeouts, an agent queue with a strategy, and know what blind and attended transfers send on the wire.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which IVR design mistakes do users hit (timeout, invalid-digit loops, DTMF not detected)?
- Question: Which queue strategy do you pick for which case, and what did you see go wrong?
- Question: Have you debugged a transfer that failed on a real system, and what was the cause?

## Outline

1. IVR: recording, digit-to-destination map, timeout and invalid handling, DTMF mode dependency (link to the DTMF article).
1. Queues: strategies (`ringall`, `leastrecent`, `fewestcalls`, `rrmemory`, `random`), static versus dynamic agents, `timeout`, `retry`, `wrapuptime`, `maxlen`, music on hold, join/leave rules.
1. Ring groups versus queues: when each is right.
1. Transfers on the PBX: blind and attended via feature codes, and what Asterisk does when both legs are SIP.
1. Transfers on the wire: REFER (RFC 3515), `Refer-To`, the 202 Accepted and the NOTIFY with `message/sipfrag` progress, `Replaces` for attended (RFC 3891).
1. Observing: `queue show`, `queue show <name>`, `core show channels`, the ladder of a transfer.
1. Pitfalls: REFER refused or ignored by a peer, media direct versus anchored, caller ID after transfer.

## Material to collect

- A ladder of a blind transfer from the lab (INVITE, REFER, 202, NOTIFY sipfrag 100/200, new INVITE, BYE).
- `queue show` output with two agents.
- IVR screenshots with placeholder prompts.
- Captures with the softphone you will use (simple-phone or Sonare) so the transfer is reproducible.

## References to check

- RFC 3515 (REFER), RFC 3891 (Replaces), RFC 3420 (message/sipfrag), RFC 5359 (service examples with transfer flows)
- Asterisk documentation (Queue application and queues.conf): https://docs.asterisk.org/
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA Alice | PBX | UA Bob | UA Carol
Alice -> PBX: REFER (Refer-To Carol)
Alice <- PBX: 202 Accepted
PBX -> Carol: INVITE
PBX <- Carol: 200 OK
Alice <- PBX: NOTIFY (sipfrag 200 OK)
Alice -> PBX: BYE
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Prompts or menus copied from a real company IVR.
