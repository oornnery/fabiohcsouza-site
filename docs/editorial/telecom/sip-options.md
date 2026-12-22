# Understanding SIP OPTIONS

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Understanding SIP OPTIONS |
| Working title (PT) | Entendendo o SIP OPTIONS |
| Slug | `sip-options` |
| Category | `voice` (Voice & SIP) |
| Tags | sip, options, monitoring, asterisk, nat |
| Series | `sip-from-the-wire`, part 3 |
| Project | `simple-phone` |
| Labs tools | `sip-message-parser`, `sip-response-codes`, `sip-flow` |
| State | outline |

## Reader and outcome

Someone who monitors trunks or phones: after reading, they know what an OPTIONS answer proves, how to read 200, 404 and 405, and how to configure `qualify` without breaking NAT.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: How do you monitor a trunk today, and what has a green OPTIONS check missed (audio down, one-way)?
- Question: Which carrier or PBX behaviours with OPTIONS surprised you (answers 404 to anything, ignores it, rate-limits)?
- Question: Which values do you use for `qualify_frequency` and why?

## Outline

1. Two uses: capability query (`Allow`, `Supported`, `Accept`, `Accept-Language`, `Contact` in a 200, RFC 3261 §11) and keepalive/health check. They are different goals.
1. What a response proves for trunk monitoring: 200 means the SIP stack answers; 404, 405, 401/403 prove the peer is alive but not that it routes calls; 408 or no answer means unreachable or filtered; 503 means overloaded or draining; 483 Too Many Hops.
1. Max-Forwards: mandatory in every request (RFC 3261 §8.1.1.4); a proxy may answer OPTIONS itself when it reaches 0, which separates the proxy's answer from the far end's.
1. Asterisk: chan_sip `qualify=yes|<ms>` and `qualifyfreq`; PJSIP `qualify_frequency` and `qualify_timeout` on the AOR; `sip show peers` (OK, UNREACHABLE, LAGGED) and `pjsip show contacts` (Avail/Unavail, RTT).
1. NAT: a periodic OPTIONS keeps the mapping alive (UDP bindings often expire in tens of seconds, so verify the actual timeout); the reply returns to the `rport` source; a private `Contact` needs `rport`/`comedia`-style handling; RFC 5626 CRLF keepalive as the alternative for registered clients.
1. Scale and pitfalls: many endpoints at short intervals generate load; an OPTIONS without credentials meets 401 on a challenging PBX (the simple-phone docs note this); a firewall that drops OPTIONS but passes INVITE.
1. Doing it yourself: `simple-phone options`, SIPp, a monitoring item (link to the Zabbix article).

## Material to collect

- A capture of OPTIONS with 200 (showing `Allow`), one with 404/405 if any lab peer behaves so, and one unanswered.
- The `qualify` settings and the CLI status before and after you block UDP 5060 on the lab peer.
- A `simple-phone options` run from the CLI against the lab PBX (command, exit status, output).

## References to check

- RFC 3261 §11, §8.1.1.4, §16.3 (check the OPTIONS rule for Max-Forwards 0), §21
- RFC 5626 §3.5.1 (keepalive, check number)
- Asterisk docs: https://docs.asterisk.org/
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA Monitor | PBX
Monitor -> PBX: OPTIONS (Max-Forwards 70)
Monitor <- PBX: 200 OK (Allow, Supported)
note: 404 or 405 would also prove the stack is alive
Monitor -> PBX: OPTIONS
note: no answer after Timer F: unreachable
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Names of real carriers and the exact way their edge answers.
