---
title: simple-phone
kind: open_source
category: voip
state: active
updated: 2026-12-21
summary: SIP phone for the terminal and for Python tests.
tags: [python, sip, pjsip, rtp, asyncio]
featured: true
priority: 40
repo: https://github.com/oornnery/simple-phone
pypi: https://pypi.org/project/simple-phone/
labs: [voip-quality, sip-message-parser]
cover: assets/code.png
cover_alt: A Python example with simple-phone, calling 1002, sending the DTMF digits 1234# and printing the SIP flow of the call and its MOS.
---

simple-phone places and answers SIP calls from the terminal or from Python code. The goal is to test a PBX, a SIP
trunk or a route in a script or a CI job: the call has to be answered, have audio and exit non-zero when it does not.

## What it delivers

- A command line with `call`, `answer`, `options`, `message` and `doctor`
- A Python API with asyncio (`AsyncPhone`) and without `await` (`Phone`)
- A report for each call: SIP trace, RTP loss, jitter and RTT, received DTMF and an estimated MOS
- Hold, transfer, conference, BLF, recording and answering machine detection
- PJSIP 2.18 compiled into the wheel, for Linux, Windows and macOS

## Architecture

PJSUA2 runs on a single engine thread. Commands reach it as futures and events go back to the asyncio loop. PJSIP is
built statically, wrapped with SWIG and shipped as wheels by cibuildwheel. The tests place real calls on 127.0.0.1
and against an Asterisk in Docker.

## Challenges

PJSIP requires a single thread and crashes the process if a call's lifecycle is not respected, so the rules are
written down in the architecture document. PJSUA2 does not expose the BLF NOTIFYs: the SIP trace comes from PJSIP's
log and is parsed in Python. The MOS comes from the E-model (G.107) with the network numbers, without looking at the
audio.

[Sonare](/projects/sonare) uses simple-phone as its SIP engine.
