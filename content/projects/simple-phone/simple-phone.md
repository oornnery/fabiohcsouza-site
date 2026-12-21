---
title: simple-phone
kind: open_source
category: voip
state: active
updated: 2026-12-21
summary: A SIP test phone for the terminal and for Python tests, with PJSIP 2.18 compiled into the wheel, SIP traces, RTP metrics and estimated MOS per call.
tags: [python, sip, pjsip, rtp, asyncio]
featured: true
priority: 40
repo: https://github.com/oornnery/simple-phone
pypi: https://pypi.org/project/simple-phone/
labs: [voip-quality, sip-message-parser]
cover: assets/code.png
cover_alt: A Python example with simple-phone, calling 1002, sending the DTMF digits 1234# and printing the SIP flow of the call and its MOS.
---

simple-phone places and answers SIP calls from the terminal or from Python code, and reports what happened on each
one: every SIP message, the RTP counters, the DTMF received and an estimated MOS. The point is checking a PBX, a
SIP trunk or a route in a script or a CI job, where a call has to answer, carry audio and fail with a non-zero exit
code when it doesn't. PJSIP 2.18 comes compiled inside the wheel, so `pip install simple-phone` is enough on Linux
x86_64, Windows x64 and macOS arm64.

## From the terminal

```bash
export SIP_PASSWORD=...
# Call, stay 30 s, hang up and print the report
simple-phone call 1002 --server pbx.example.com --user 1001 --duration 30
# Press keys 2 s after the answer (RFC 4733 DTMF)
simple-phone call 600 --server pbx.example.com --user 1001 --dtmf '1234#' --dtmf-delay 2
# Watch every SIP message and the RTP counters as they happen
simple-phone call 1002 --server pbx.example.com --user 1001 --trace --stats
# No account: dial a host directly, ping it with OPTIONS
simple-phone call 1002@192.0.2.10
simple-phone options pbx.example.com
```

`call` exits 0 only when the call is answered and media flows, 1 for no media or a failure, 130 when interrupted.
With `--json` it also writes the report, so a route check fits in one line:

```bash
simple-phone call 1002 --profile account.json --json report.json && echo "route ok"
```

`answer` waits for a call and does the same on the receiving side. With `--media echo` on one host, a single call
from another host covers signalling, audio both ways and DTMF: it sends a WAV, records what comes back, and the
receiver prints the digits it got.

```bash
simple-phone answer --server pbx.example.com --user 1002 --media echo --timeout 600
simple-phone call 1002 --server pbx --user 1001 --media wav --wav reference.wav \
  --record back.wav --dtmf '1234#'
```

The rest are `message` for SIP MESSAGE, `devices` for the sound cards, `amd` to run a recorded WAV through the
answering machine detection offline, and `doctor`, which checks the versions, codecs, audio devices, NAT when STUN
servers are set, REGISTER and an OPTIONS ping.

## From Python

`AsyncPhone` is the asyncio API; `Phone` is the same API without `await`, with the loop on its own thread.

```python route_check.py
import asyncio
from simple_phone import AsyncPhone


async def main():
    async with AsyncPhone(server="pbx", user="1001", password="...") as phone:
        async with phone.call("1002") as call:
            await call.dtmf("1234#")
        print(call.trace.flow())  # ['INVITE', '100', '180', '200', 'ACK', 'BYE', '200']
        print(call.report.mos)


asyncio.run(main())
```

In a test, a call can wait for an event and assert on the numbers:

```python
async with phone.call("1002") as call:
    event = await call.wait_for(Call.Stats, lambda e: e.stats.rx_packets >= 100)
    assert event.stats.rx_loss_percent < 1
assert call.report.mos >= 3.8
```

The API also covers hold, blind and attended transfer, conference, DTMF by RFC 4733, SIP INFO or in-band,
presence, BLF and MWI subscriptions, real-time text, recording, and the media sources (silence, echo, WAV, microphone,
tone, noise). Up to 128 calls and 64 accounts run in one process, over UDP, TCP or TLS, with SRTP. The repository has
14 examples that run without a PBX, from a dialer and an IVR server to a voice agent with Piper and Whisper.

## What the report measures

The SIP trace is every message the call sent and received, taken from the PJSIP log and parsed in Python. The same
parser reads the dialog-event NOTIFYs for BLF, which PJSUA2 doesn't expose. RTP loss, jitter and RTT are per stream
and direction: the receive side is measured locally, the send side comes from the far end's RTCP. MOS is an estimate
from the ITU-T G.107 E-model with G.711 parameters. It is computed from the network numbers and never looks at the
audio, so an answered call with a good MOS still doesn't prove anyone heard anything. A value that was not measured
shows as empty, not as zero.

Answering machine detection labels the answer as human, machine, voicemail, SIT, silence, IVR or unsure, from SIP
timing, the speech pattern, tone detection with Goertzel and early media. It is a heuristic, and "unsure" is a real
result.

## How it is built

PJSUA2 runs on one engine thread, as PJSIP requires. Commands go to it as futures, events come back to the asyncio
loop with `call_soon_threadsafe`, and the media callbacks on the PJMEDIA thread only touch Python buffers. The
lifetime rules that avoid crashes (dropping the call object in the DISCONNECTED callback, a new Call object for
REFER with Replaces) are written down in the architecture doc. PJSIP is built static, without video, with OpenSSL
on Linux and macOS and Schannel on Windows, wrapped with SWIG and shipped as wheels by cibuildwheel. The tests make
real calls on 127.0.0.1, and a second suite runs against Asterisk in Docker.

## Limits

Only wheels are published; the source distribution doesn't build on its own. The Windows build has no Opus. On
macOS the wheel is built and tested in CI, but the microphone and speaker have not been tried on a real Mac. Linux
needs `libasound2`. In a container it needs the host network, because with a bridge the SDP announces the
container's address. One process uses one sound card for all accounts. PJSUA sends OPTIONS and MESSAGE outside a call
without credentials, so a PBX that challenges them answers 401. The license is GPL-2.0-or-later, because PJSIP is
linked in.

[Sonare](/projects/sonare), my desktop softphone, uses simple-phone as its SIP engine.
