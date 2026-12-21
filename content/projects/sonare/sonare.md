---
title: Sonare
kind: open_source
repo: https://github.com/oornnery/sonare
category: voip
state: active
updated: 2026-12-21
summary: A desktop SIP softphone in Python that runs several accounts and calls at once and keeps, for each call, the SIP ladder and an RTP report.
tags: [python, sip, pjsip, rtp, sqlite]
featured: true
priority: 10
labs: [sip-flow, sip-message-parser, sdp-inspector]
cover: assets/call-ladder.png
cover_alt: Sonare's history page with one ended call open, its codec, MOS, jitter and loss in a row, and the SIP ladder of the call from INVITE to ACK. A local test call between two example accounts.
gallery:
  - image: assets/home-dark.png
    alt: The home page in the dark theme, with today's call counts, the average MOS, jitter and loss, the call modes, the two test accounts and the recent calls.
  - image: assets/rtp-report.png
    alt: The RTP report of the same call, with packets received and sent, loss, jitter, estimated MOS and RTT, and a chart for each over the 14 seconds of media.
  - image: assets/script-editor.png
    alt: The script editor with the Validate MOS template open, a flow of steps from the trigger through number, call, wait and quality check to hang up, and the list of step types on the left.
  - image: assets/dashboard.png
    alt: The dashboard with counters for accounts and calls, the success rate, the average time to answer, a ring chart of final SIP codes and the MOS by day.
  - image: assets/accounts.png
    alt: The accounts page with two local test accounts, Desk 1001 and Desk 1002, both ready over UDP, each with a test button and a switch.
---

Sonare is a desktop SIP softphone: it places and answers calls on several accounts at once, and for each call it
keeps the signalling and the media numbers so I can read afterwards what happened. The window is made with [Ardor](/projects/ardor) and
the SIP engine is [simple-phone](/projects/simple-phone), which brings PJSIP compiled in. It is at version 0.0.12.

## Calls and accounts

Accounts come in three types: registered, by IP (for trunks that authenticate by address) and local. Several run at
the same time, each with its own state, dial plan, dialing rules, extra headers with variables, call limit and a
keep-alive by OPTIONS that shows the latency. A call can also go straight to an IP or URI with no account, such as
`1002@10.0.0.5`.

During a call there are answer, reject (486 or 480), hang up, hold, mute, DTMF (RFC 4733, SIP INFO or in-band, chosen
per account), early media, recording to WAV, blind transfer and a local conference, with several calls at once. A
floating phone (Ctrl+D) sits over any page with the keypad and contacts, Ctrl+R redials, and the command palette
(Ctrl+K) also dials a number or SIP URI typed into it. `sonare sip:1002@pbx` opens the app with the destination in
the dialer, without dialing.

## Reading a call

The history lives in SQLite. Selecting a call opens, live or after it ends:

- the SIP ladder, with each message raw, by headers and SDP, and the diff between messages, plus post dial delay
  and who ended the call
- the RTP report per direction: packets, loss, jitter, MOS and codecs, with charts
- the log of that call

The send side of the RTP report depends on RTCP from the far end. A value that was not measured shows as a dash,
never as zero. The ladder shows only what the engine saw: SIP, without RTP or DTMF lines. Exports of the ladder,
messages and report mask Authorization and Proxy-Authorization, but still carry numbers, addresses and Call-IDs.

The home page has a quality card for the last 24 hours and 7 days. The Logs page filters by errors, SIP, RTP and
DTMF and suggests a probable cause for each error.

## Test scripts

A script is a flow of steps edited as cards: 26 step types and 10 templates. It starts by hand, on an interval, by
cron, on an incoming call, on a registration change or after another script, with a chain of up to five. Inputs can
be asked when it runs. It ends with a summary per number and a CSV, and a run is capped at 100 calls. The only
outbound integrations are a notification step and a webhook step signed with HMAC-SHA256.

## Tools and contacts

The tools page sends a standalone OPTIONS, inspects URIs, SDP and whole SIP messages, tests the dial plan, looks up
DNS A, AAAA and SRV records with a TCP test, and lists the SIP response codes. Contacts import from vCard and from
Google or Outlook CSV, show BLF by SUBSCRIBE (free or busy) and exchange SIP MESSAGE with delivery state.

## How it is built

`telephony/engine.py` is the only module that imports simple-phone. The engine runs its asyncio loop on its own
thread and puts events on a queue; Ardor's event thread drains it every 100 ms and updates the state. I used a timer
instead of a background task because a task that never ends blocks Ardor's `Tester`, which the tests drive the app
with. Some choices came from how PJSIP behaves. An anchor account without registration owns the endpoint, because
the first account in simple-phone takes everything down if its REGISTER fails. Registration state comes only from
final events, since PJSUA answers 401 and 407 by itself. A late event never reopens a call that ended.

Passwords go to the operating system's keyring, or stay in memory until the app closes. They never reach the
database, the logs or an export. There is no telemetry. The default transport is UDP without encryption; TLS and
SRTP are turned on per account.

## Limits

Everything was tested on Linux only. A real call between two local accounts was checked in the window, but
registration against a real registrar, real audio through a PBX, NAT and presence or voicemail from a server have not
been verified. TLS registration was tested, but not a full call with SRTP against a real PBX. Attended transfer is implemented but not checked with three real parties. Transport, STUN, public IP
and user agent apply to the whole engine, and changing them restarts it. There is no PCAP export and no installer.
The license is GPL-2.0-or-later, the same as simple-phone, which embeds PJSIP.
