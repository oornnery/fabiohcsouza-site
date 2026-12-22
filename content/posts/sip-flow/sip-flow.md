---
title: SIP call flow
summary: Paste a SIP trace and see the call ladder.
cover: assets/cover.png
cover_alt: "A text ladder of a call through a proxy: INVITE, 100, 180, 200, ACK, RTP and BYE."
created: 2026-12-21
status: draft
category: voice
tags: [SIP, sngrep]
series: labs
part: 8
tool: sip-flow
---

A SIP trace is easier to read as a ladder than as a wall of text. Paste what you captured. The tool draws one column per endpoint and one arrow per message, and notes what it can conclude. The text of every message is one click away. The table under the diagram has the same information, for a screen reader or for pasting into a ticket.

## What it accepts

Several messages one after another, in any of these shapes:

- sngrep: the text saved with `Save` (`F2`) or copied from the call flow, with lines like `2026/12/21 10:00:01.123456 192.0.2.10:5060 -> 198.51.100.7:5060` before each message.
- ngrep: `U 192.0.2.10:5060 -> 198.51.100.7:5060 #1`, with or without a timestamp.
- Asterisk `sip set debug on` (chan_sip) and `pjsip set logger on`: the `<--- SIP read from UDP:... --->` and `<--- Transmitting (NAT) to ... --->` lines, and the `<--- Received SIP request ... --->` form of PJSIP. Those lines name only one side, so the other one is shown as this host.
- Plain messages, with or without a time in front of the first line. Without addresses, the direction is inferred.

From each message it reads the request line or status line, Call-ID, CSeq, the From and To tags, the top Via (sent-by and branch), Contact, and the SDP: connection address, audio port, direction and the first codecs. The codecs go into the arrow label.

To get a trace: in sngrep, open the dialog and press `s` to save it. With Asterisk, run `sip set debug on` or `pjsip set logger on` at the CLI and copy the console output. With a pcap, open it in sngrep (`sngrep -I file.pcap`) and save from there.

## How to read the ladder

Time runs from top to bottom. An arrow that points right goes from the left column to the right one. The colour follows the class of the message: blue for 1xx, green for 2xx, amber for 3xx, red for 4xx and above, and plain text for requests. A dashed arrow is a retransmission: the same method, branch and CSeq, or the same response code, CSeq and tag, seen again. Under each label you get the time of day and the delta from the previous message.

When the trace has more than one Call-ID, a selector picks the dialog. In a B2BUA such as Asterisk, the two legs of one call have different Call-IDs. So you look at them one at a time.

You can type a name for each endpoint, such as `proxy` or `carrier`. It replaces the address in the diagram, the table and the findings.

## What the findings mean

**Final response.** The last final response to the first INVITE. A 401 or 407 followed by a new INVITE with credentials is the normal digest challenge, not a failure, and it is reported that way. A 486 or 603 is a decision of the called side. A 408, 480 or 503 usually means something along the path did not answer.

**Post-dial delay.** Time from the first INVITE to the first 180 or 183: how long the caller waits before hearing anything. Time to answer is measured up to the 200 OK. Both need timestamps. They include a challenge round trip when there was one.

**ACK after the 200.** The INVITE transaction ends with the 200 OK. But the dialog only completes when the caller sends the ACK. The ACK to a 2xx is a separate transaction, sent end to end to the Contact or along the Route set. If it does not arrive, the UAS keeps retransmitting the 200 OK and gives up after 64 times T1, which is 32 seconds. Then it ends the dialog (RFC 3261, section 13.3.1.4). That is why a call that rings, is answered and then drops at about 32 seconds is almost always an ACK that did not get through. It can be a Contact with a private address behind NAT, a missing Record-Route, or a firewall that only knows the signalling path. The finding says the ACK is not in the trace. That can also mean it went through a path you did not capture.

**BYE and CANCEL.** CANCEL comes from the caller before the answer. BYE comes from whoever hangs up after it. The finding says whether that was the caller side or the callee side, so you can tell who ended the call.

**Re-INVITE.** An INVITE with a To tag belongs to an existing dialog. When its SDP is `sendonly`, `inactive` or has the address `0.0.0.0`, it is a hold. The next one with `sendrecv` is the resume. A re-INVITE without SDP asks the other side to make the offer.

**Retransmissions.** SIP over UDP resends a request at T1, 2 T1 and 4 T1 (500 ms, 1 s and 2 s by default) until it gets a response. Repeated INVITEs mean the first copy or its answer was lost, or the other side is slow. Repeated 200 OK means the ACK is missing.

Transactions and dialogs are different things here. A transaction is one request with its responses (an INVITE and its 200, a BYE and its 200). A dialog is the whole call, identified by Call-ID plus the two tags. The table lists transactions in time order, and the Call-ID selector separates dialogs.

## Limits

- It does not analyse RTP. It reads the SDP and says nothing about whether audio flowed.
- A trace with no addresses has its direction inferred from the top Via and the request URI. It is a good guess for a simple client and proxy, and wrong when a proxy rewrites the Via. Inferred arrows are written in italics, and the findings say so.
- TCP and TLS traces without the wrapper lines have no source and destination, so they are inferred too. A message split across several TCP segments in a text dump is not reassembled.
- Only the first 1500 messages are drawn.
- Everything runs in your browser. The trace is not sent anywhere, stored or placed in the URL.

## References

- RFC 3261, SIP: section 17 (transactions), section 13 (INVITE dialogs, the ACK in 13.2.2.4 and 13.3.1.4), section 22 (digest authentication).
- RFC 3665, SIP basic call flow examples.
- sngrep: https://github.com/irontec/sngrep
