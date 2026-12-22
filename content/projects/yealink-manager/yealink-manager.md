---
title: Yealink Manager
kind: open_source
category: voip
year: 2024
updated: 2024-04-16
summary: Python class that controls a Yealink desk phone over HTTP.
tags: [python, httpx, yealink, voip]
repo: https://github.com/oornnery/yealink-manager
cover: assets/code.png
cover_alt: A Python example with yealink-manager, selecting line 1 on a phone, reading its status, dialing 1234 and hanging up.
---

Yealink Manager controls a Yealink IP phone from Python. The goal is to dial, answer and read the phone's status
from a script.

## What it delivers

- Dial, answer, hang up, redial, hold, mute, speaker, line, volume and DTMF
- The phone's status, a screenshot of the display, reboot and auto provisioning

## Architecture

One class, `YealinkController`, sends HTTP GET requests to the phone's Action URI with httpx. Each method is one
request.

## Challenges

The Action URI comes blocked: the computer's address has to be in the Allow IP List and someone has to press OK on
the phone on the first request. Requests go over HTTP, with the user and password in clear text.
