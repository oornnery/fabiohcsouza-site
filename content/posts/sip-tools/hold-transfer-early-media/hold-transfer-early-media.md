---
title: Hold, transfer and early media in a trace
summary: How each one shows up in the signaling and where it usually fails.
cover: assets/cover.png
cover_alt: "Three signaling examples: early media, hold and transfer."
created: 2026-12-22
status: published
category: voice
tags: [SIP, SDP, REFER]
part: 21
labs: [sip-flow, sdp-inspector, sip-response-codes]
---

All three change a call that already exists, or one that has not been answered yet. In a trace they show up as a re-INVITE, a REFER and a 183. Once you know the normal shape of each, it is easy to see where it broke.

## Hold

The side that puts the call on hold sends a re-INVITE with the direction changed in the SDP:

```text
INVITE (re-INVITE)     a=sendonly
200 OK                 a=recvonly
ACK
```

Old devices use `c=IN IP4 0.0.0.0` instead of `a=sendonly`. To resume, another re-INVITE comes with `a=sendrecv`. Music on hold is RTP sent by the side that put the call on hold.

When audio does not come back after resuming, I read the second re-INVITE. Usually it got a 488, because the SDP came with another codec, or a 491, because both sides sent a re-INVITE at the same time.

## Transfer

A blind transfer is a REFER:

```text
REFER        Refer-To: <sip:1003@pbx.lab.example>
202 Accepted
NOTIFY       Content-Type: message/sipfrag    SIP/2.0 100 Trying
NOTIFY       Content-Type: message/sipfrag    SIP/2.0 200 OK
BYE
```

The body of each NOTIFY is the progress of the new call. A `SIP/2.0 486 Busy Here` there means the transfer target refused.

In an attended transfer, `Refer-To` carries a `Replaces` with the Call-ID and tags of the consultation call. The target receives an INVITE with the `Replaces` header and swaps one call for the other. A 481 to that INVITE means the call to replace no longer exists.

A B2BUA such as Asterisk usually handles the REFER itself. The other leg only sees a re-INVITE.

## Early media

It is audio before the answer: the carrier's ringback or the recording for a number that does not exist.

```text
INVITE
183 Session Progress   with SDP
(RTP from the destination to the caller)
200 OK
```

A 180 without SDP tells the phone to generate ringback locally. A 183 with SDP tells it to play the RTP that arrives.

What fails:

- Silence until the answer: a 183 with SDP came, the phone stopped generating ringback and the RTP did not arrive. It is the same [NAT and firewall](./nat-one-way-audio) problem, only before the 200 OK.
- A call that drops while ringing: the 183 came with `Require: 100rel` and `RSeq`. The caller has to answer with PRACK. Without the PRACK, the 183 is retransmitted and the destination gives up.

## References

- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264) §8.4, hold
- [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), REFER, [RFC 3891](https://www.rfc-editor.org/rfc/rfc3891), Replaces, and [RFC 5589](https://www.rfc-editor.org/rfc/rfc5589), call transfer
- [RFC 3262](https://www.rfc-editor.org/rfc/rfc3262), PRACK, and [RFC 3960](https://www.rfc-editor.org/rfc/rfc3960), early media
