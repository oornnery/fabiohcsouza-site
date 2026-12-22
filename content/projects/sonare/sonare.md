---
title: Sonare
kind: open_source
repo: https://github.com/oornnery/sonare
category: voip
state: active
updated: 2026-12-22
summary: Desktop SIP softphone in Python, with the SIP ladder and the RTP report of each call.
tags: [python, sip, pjsip, rtp, sqlite]
featured: true
priority: 10
labs: [sip-flow, sip-message-parser, sdp-inspector]
cover: assets/history.png
cover_alt: "Sonare's history page with an ended call open: codec, MOS, jitter, RTT and loss in a row, and the SIP ladder of the call from INVITE to ACK. A local test call between example accounts."
gallery:
  - image: assets/home.png
    alt: The home page in the dark theme, with today's calls, the success rate and the average MOS of the last 7 days, a ring chart of final SIP codes, the call modes and five example accounts.
  - image: assets/scripts.png
    alt: The scripts page with four call scripts, Measure numbers, Monitor, Simulate IVR and Validate IVR, each with when it runs and its last run.
  - image: assets/accounts.png
    alt: The accounts page with the orange accent and five example accounts over UDP, each with a test button and a switch.
---

Sonare is a desktop SIP softphone written in Python. The goal is to place or receive a call and read right
there what happened in it.

## What it delivers

- Calls on several accounts at once: registered, by IP or local
- For each call, the SIP ladder, the log and the RTP report, with loss, jitter and MOS
- Test call scripts, with scheduling and a CSV summary
- Tools for SIP, SDP, dial plan and DNS

## Architecture

The interface uses [Ardor](/projects/ardor) and the SIP engine is [simple-phone](/projects/simple-phone), with PJSIP.
The engine runs on its own thread and hands events to a queue, which the interface drains every 100 ms. The history
lives in SQLite and passwords in the operating system's keyring.

## Challenges

Most came from how PJSIP behaves. The first account takes everything down if its REGISTER fails, so an anchor
account without registration owns the endpoint. PJSUA answers 401 and 407 by itself, so registration state comes
only from final events. And a late event must not reopen a call that already ended.
