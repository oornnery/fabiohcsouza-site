---
title: SIP response codes
summary: A searchable reference of the SIP response codes, with the RFC that defines each, the ISDN cause RFC 3398 maps it to and what it usually means in a trace.
created: 2026-12-21
status: draft
category: voice
tags: [SIP]
series: labs
part: 7
tool: sip-response-codes
---

## What is in the table

The 75 response codes of the IANA "Response Codes" registry, grouped by class. For each: the code, the reason phrase as the registry spells it, the RFC where it is defined, the ISDN (Q.850) cause value that RFC 3398 recommends when a gateway turns the response into a release, and a note on what it means in real traffic and where I look first.

RFC 3261 section 21 is complete: every code in it has its section. The rest come from extensions and carry their RFC: 199 (RFC 6228), 202 (deprecated for SUBSCRIBE by RFC 6665), 204 (RFC 5839), 412 (RFC 3903), 417 (RFC 4412), 422 (RFC 4028), 424 (RFC 6442), 425 (RFC 8876), 428, 436, 437 and 438 (RFC 8224, formerly RFC 4474), 429 (RFC 3892), 430 and 439 (RFC 5626), 433 (RFC 5079), 440 (RFC 5393), 469 (RFC 6086), 470 (RFC 5360), 489 (RFC 6665), 494 (RFC 3329), 555 (RFC 8599), 580 (RFC 3312), 607 (RFC 8197) and 608 (RFC 8688). The phrases and the RFC for each come from the IANA registry, read when I wrote this page.

The search box filters as I type, on the code, the phrase or the note, and every word has to match. The class menu narrows to one class. Each code is a link to its own row (`#c486`): opening such a link scrolls to the row and highlights it. The table is in the page itself, so it works without JavaScript, only without the filter.

## Reading a failed call

The final response to the INVITE is the first thing I read, then who sent it. The response codes do not say that: it is the Via and the addresses in the trace that do.

- A response from the far end, through the whole path, is a decision of that endpoint or of the carrier behind it: 486, 480, 603, 404, 488, 403. That is where I look at the numbers, the SDP or the account.
- A response from a proxy or SBC in the path is about the path: 408 and 503 are the common ones. A 408 with no response in the trace at all is my own stack giving up after Timer B (32 seconds with the default T1), so I look at the network, the port and the firewall before anything on the SIP side. A 503 asks the client to try another server, and a proxy should not pass it upstream unless every request would fail.
- 4xx means the request will not work as sent: fix it and send it again. 5xx means the server failed on a request that may be fine, so it can be retried or sent elsewhere. 6xx is final for every destination.

Some codes that look like errors are normal. A 401 or 407 followed by the same request with credentials is the authentication handshake. A 422 followed by an INVITE with a larger Session-Expires is session-timer negotiation. A 487 is how an INVITE ends after a CANCEL, and a 200 to a CANCEL does not mean the call was answered. A 491 is glare, and both sides retry.

Telling similar codes apart: 408 is no answer in time, 480 is the user found but not reachable, 486 is busy on that device, 487 is cancelled, 603 is declined on purpose. 404 means one server does not know the number, 604 that nobody does. 481 means a request arrived for a dialog the server no longer has.

## ISDN causes

The Q.850 column is the table of RFC 3398 section 8.2.6.1, the mapping from a SIP response to the cause in a release message that a SIP-ISUP gateway applies when no ISUP body came with the response. Codes the table does not list map to cause 31 (normal, unspecified) and are shown as empty here. 487 has no mapping; 488 and 606 depend on the Warning header. The table in RFC 3398 prints the version-not-supported line as 504, a typo for 505 (504 already appears with its own cause above it), so I show cause 127 under 505. Many gateways and carriers use their own table, so this is what the RFC recommends, not what a given device does.

## Limits

It is a reference, not a decoder: it does not read a trace and does not know what a particular carrier means by a code. The notes describe common causes and are starting points, not a list of every cause. The registry changes: codes registered after this page was written are not here.

## References

- [IANA, SIP parameters: response codes](https://www.iana.org/assignments/sip-parameters/sip-parameters.xhtml)
- [RFC 3261, section 21 (response codes)](https://www.rfc-editor.org/rfc/rfc3261#section-21) and [section 14.1 (glare, 491)](https://www.rfc-editor.org/rfc/rfc3261#section-14.1)
- [RFC 3398, ISUP to SIP mapping](https://www.rfc-editor.org/rfc/rfc3398)
- [RFC 6665, SIP-specific event notification](https://www.rfc-editor.org/rfc/rfc6665), [RFC 4028, session timers](https://www.rfc-editor.org/rfc/rfc4028), [RFC 8224, SIP Identity](https://www.rfc-editor.org/rfc/rfc8224)
