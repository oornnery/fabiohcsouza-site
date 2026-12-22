---
title: SIP call flow
summary: Paste a SIP trace and see the call ladder.
cover: assets/cover.png
cover_alt: "A text ladder of a call through a proxy: INVITE, 100, 180, 200, ACK, RTP and BYE."
created: 2026-12-21
updated: 2026-12-22
status: draft
category: voice
tags: [SIP, sngrep]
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

## How to read the ladder

Time runs from top to bottom. An arrow that points right goes from the left column to the right one. The colour follows the class of the message: blue for 1xx, green for 2xx, amber for 3xx, red for 4xx and above, and plain text for requests. A dashed arrow is a retransmission: the same method, branch and CSeq, or the same response code, CSeq and tag, seen again. Under each label you get the time of day and the delta from the previous message.

When the trace has more than one Call-ID, a selector picks the dialog. In a B2BUA such as Asterisk, the two legs of one call have different Call-IDs. So you look at them one at a time.

You can type a name for each endpoint, such as `proxy` or `carrier`. It replaces the address in the diagram, the table and the findings.

## References

- RFC 3261, SIP: section 17 (transactions), section 13 (INVITE dialogs, the ACK in 13.2.2.4 and 13.3.1.4), section 22 (digest authentication).
- RFC 3665, SIP basic call flow examples.
- sngrep: https://github.com/irontec/sngrep
