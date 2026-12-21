---
title: Yealink Manager
kind: open_source
category: voip
year: 2024
updated: 2024-04-16
summary: A small Python class that drives a Yealink desk phone over HTTP through its Action URI, to dial, hang up, press keys and read status.
tags: [python, httpx, yealink, voip]
repo: https://github.com/oornnery/yealink-manager
cover: assets/code.png
cover_alt: A Python example with yealink-manager, selecting line 1 on a phone, reading its status, dialing 1234 and hanging up.
---

One class, `YealinkController`, sends HTTP GET requests to the phone's `/servlet` endpoint with httpx. Each method is
one Action URI request: a virtual key press (`key=X` to hang up, `key=RD` to redial, `L1` to pick a line) or one of
the special queries for dialing, status and the screen.

```python
yl = YealinkController("admin", "admin", "192.168.1.10")
yl.set_line(1)
yl.get_status()
yl.dial("1234")
yl.hangup()
```

The methods cover dial, answer, hang up, cancel, redial, hold, mute, speaker, headset, line, volume, DTMF, do not
disturb, reboot and auto provisioning. `get_status()` returns the phone's raw answer (accounts, DND, firmware) as
text. `screenshot()` returns the image bytes of the display; saving them is up to the caller. The key presses are
fire and forget: the only check is the HTTP status.

## Setup on the phone

Action URI is blocked by default. The computer's address has to go in the Action URI Allow IP List, under Features >
Remote Control in the web interface. The screenshot shows the field with the `*.*.*.*` wildcard, which accepts any
address; an exact IP is the safer setting.

![The Remote Control page of a Yealink T27G web interface, with the Action URI Allow IP List field set to the wildcard *.*.*.*](assets/action-uri-allowed.png)

On the first request the phone asks to allow remote control, and someone has to press OK on it:

![The phone's display asking "Allow Remote Control?" with Block and OK soft keys](assets/allow-remote-control.png)

## Limits

The requests go over plain HTTP with the user and password in the URL, so they travel in clear text. The commands
follow Yealink's manual for the SIP-T2 series, and the screenshots come from a T27G. It is version 0.1.0 from 2024: there are no
tests, no documentation beyond the README, no license and no package on PyPI.
