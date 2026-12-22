# DTMF and RFC 4733

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | DTMF and RFC 4733 |
| Working title (PT) | DTMF e a RFC 4733 |
| Slug | `dtmf-rfc4733` |
| Category | `voice` (Voice & SIP) |
| Tags | dtmf, rtp, rfc4733, ivr |
| Series | `sip-from-the-wire`, part 5 |
| Project | `simple-phone` |
| Labs tools | `sdp-inspector`, `sip-message-parser` |
| State | outline |

## Reader and outcome

Someone whose IVR misses digits or hears double ones: after reading, they identify which of the three DTMF methods is in use and fix the mismatch.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which DTMF failure did you chase longest (payload type mismatch, in-band over G.729, double digits)?
- Question: How do you test DTMF end to end?
- Question: What default do you pick on trunks and why?

## Outline

1. Three methods: in-band tones (works only with codecs that preserve them, such as G.711), SIP INFO (not standardised for DTMF; `application/dtmf-relay` or `application/dtmf` in practice), RTP events (RFC 4733).
1. Negotiation: `a=rtpmap:101 telephone-event/8000`, `a=fmtp:101 0-16`; dynamic payload type that each side may choose differently, and what an answer without `telephone-event` means.
1. The RTP packet: event code (0-9, `*`=10, `#`=11, A-D=12-15), E bit, volume, duration; same timestamp for the whole event, marker bit on the first packet, end packet sent three times.
1. Why digits double or vanish: both in-band and RTP events active, too short events, a receiver that counts the retransmitted end packets as new digits.
1. Asterisk: chan_sip `dtmfmode=rfc2833|inband|info|auto`; PJSIP `dtmf_mode=rfc4733|inband|info|auto`; trunks versus endpoints.
1. Testing: `simple-phone call --dtmf '1234#'` and the received digits with durations in its report; a SIPp scenario for the same.

## Material to collect

- A capture with `telephone-event` in the SDP and the RTP events for one digit (Wireshark: Telephony > RTP > RTP Stream Analysis, decoded events).
- A failing case from the lab: payload type 101 on one side and 100 on the other, or `dtmf_mode` mismatch, with the IVR log.
- The simple-phone command, its report excerpt and the IVR's reaction.

## References to check

- RFC 4733 §2 (payload format and events; check the section numbers), RFC 6086 (SIP INFO framework)
- ITU-T Q.23 (DTMF frequencies)
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- IVR menus that disclose a real company's flow.
