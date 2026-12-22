# Inbound and outbound routes in Issabel

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Inbound and outbound routes in Issabel |
| Working title (PT) | Rotas de entrada e saída no Issabel |
| Slug | `issabel-routes` |
| Category | `voice` (Voice & SIP) |
| Tags | issabel, asterisk, dialplan, routing |
| Series | `issabel-lab`, part 3 |
| Project | none |
| Labs tools | `sip-response-codes` |
| State | outline |

## Reader and outcome

Someone who can already register extensions: after reading, they route a DID to a destination, build outbound patterns with a trunk order and trace one call through the dialplan.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What route mistake produced a call that went to the wrong trunk, or nowhere?
- Question: How do you normalise numbers (national, international, `+`)? Which rules do you keep in the outbound pattern and which in the trunk?
- Question: How do you read the dialplan when a call does not match?

## Outline

1. The call path: trunk context to inbound route to destination; extension context to outbound route to trunk.
1. Inbound routes: DID and caller ID match, catch-all, CID prefix, destination types. How an unmatched call behaves.
1. Outbound routes: pattern syntax (`X`, `Z`, `N`, `.`, `!`, prepend, prefix), first match wins, ordering, trunk sequence and failover.
1. Number normalisation: strip, add, `+` handling, and why it belongs at one layer only.
1. Reading what happened: `dialplan show`, `core set verbose 5`, CDR, and the SIP side with `sip set debug` or `pjsip set logger on`.
1. Failure modes: 404 and 484/488 from the far end versus a dialplan dead end, congestion, channel limits.

## Material to collect

- Screenshots of one inbound and one outbound route with documentation numbers (`+1 555 0100` range).
- `dialplan show` excerpt for the route, from the lab.
- A verbose CLI trace of one call through the routes, showing the match.
- A deliberately broken pattern and its trace, if you have one from real work (anonymised).

## References to check

- Asterisk dialplan pattern matching: https://docs.asterisk.org/
- RFC 3966 (tel URI); ITU-T E.164 (number format)
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Real DIDs, area-code plans or carrier route tables.
