---
title: SIP response codes
summary: The SIP response codes, with the RFC and what each usually means.
cover: assets/cover.png
cover_alt: "Ten SIP response codes, from 100 Trying to 503 Service Unavailable."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [SIP]
part: 11
tool: sip-response-codes
---

## What is in the table

The 75 response codes of the IANA "Response Codes" registry, grouped by class. For each one I show the code, the reason phrase as the registry writes it, the RFC that defines it, the ISDN (Q.850) cause value that RFC 3398 recommends when a gateway turns the response into a release, and a note on what it means in real traffic and where I look first.

## Reading a failed call

The final response to the INVITE is the first thing I read, then who sent it. The code does not say that. The Via and the addresses in the trace do.

- A response from the far end, coming through the whole path, is a decision of that endpoint or of the carrier behind it: 486, 480, 603, 404, 488, 403. That is where I look at the numbers, the SDP or the account.
- A response from a proxy or SBC in the path is about the path: 408 and 503 are the common ones. A 408 with no response at all in the trace is my own stack giving up after Timer B (32 seconds with the default T1). So I check the network, the port and the firewall before anything on the SIP side. A 503 asks the client to try another server. A proxy should not pass it upstream unless every request would fail.
- 4xx: the request will not work as sent. Fix it and send it again. 5xx: the server failed, but the request may be fine, so it can be retried or sent elsewhere. 6xx is final for every destination.

Some codes that look like errors are normal. A 401 or 407 followed by the same request with credentials is the authentication handshake. A 422 followed by an INVITE with a larger Session-Expires is session-timer negotiation. A 487 is how an INVITE ends after a CANCEL. A 200 to a CANCEL does not mean the call was answered. A 491 is glare, and both sides retry.

To tell similar codes apart:

- 408 is no answer in time.
- 480 is the user found but not reachable.
- 486 is busy on that device.
- 487 is cancelled.
- 603 is declined on purpose.
- 404 means one server does not know the number. 604 means nobody does.
- 481 means a request arrived for a dialog the server no longer has.

## References

- [IANA, SIP parameters: response codes](https://www.iana.org/assignments/sip-parameters/sip-parameters.xhtml)
- [RFC 3261, section 21 (response codes)](https://www.rfc-editor.org/rfc/rfc3261#section-21) and [section 14.1 (glare, 491)](https://www.rfc-editor.org/rfc/rfc3261#section-14.1)
- [RFC 3398, ISUP to SIP mapping](https://www.rfc-editor.org/rfc/rfc3398)
- [RFC 6665, SIP-specific event notification](https://www.rfc-editor.org/rfc/rfc6665), [RFC 4028, session timers](https://www.rfc-editor.org/rfc/rfc4028), [RFC 8224, SIP Identity](https://www.rfc-editor.org/rfc/rfc8224)
