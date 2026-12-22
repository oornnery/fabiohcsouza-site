---
title: Checking a call in Sonare
summary: Make a test call and compare Sonare's SIP ladder, RTP report and diagnostic tools.
cover: assets/cover.png
cover_alt: Sonare call history with RTP quality metrics and the SIP ladder open.
created: 2026-12-22
status: published
category: voice
tags: [SIP, RTP, MOS, Sonare]
project: sonare
part: 5
labs: [sip-uri-parser, sip-message-parser, sdp-inspector, sip-response-codes, sip-flow, voip-bandwidth, voip-quality]
---

I use Sonare to place a test call and see which signaling and media reached the softphone. Its history keeps the SIP ladder, logs and RTP report for the same call together.

## Installation on Debian and Arch

I start with the Linux AppImage from [Sonare Releases](https://github.com/oornnery/sonare/releases) when the version has one. To run from source, I use Python 3.14 and uv on either distribution.

```bash
git clone https://github.com/oornnery/sonare.git
cd sonare
uv sync --python 3.14
uv run sonare
```

## What I check before dialing

In **Tools** I send OPTIONS to my lab endpoint, inspect the URI, SIP message and SDP, and look up response codes. I use DNS to check A, AAAA and SRV records, and the dial plan tester to see how a number is transformed. **Calculators** gives me bandwidth by codec and trunk sizing with Erlang B.

![Sonare's home page showing call counts, final SIP codes and a MOS summary](assets/home.png "I use the home page to spot changes in call outcomes and quality before opening an individual call.")

## What I check after dialing

I call between two lab accounts, speak in both directions, try one DTMF digit and hang up. I open **History** and read the SIP ladder and the RTP report. I record the codec, jitter, loss, round-trip time and MOS along with the Call-ID. To check digit handling, I look at the account's DTMF mode and **Logs → DTMF**.
The report is the softphone's view. I use a capture when I need to compare what reached two different points or see precisely how a [DTMF event](./dtmf-analysis) crossed the network. I compare the Call-ID on the same SIP leg and the media endpoints in the SDP.

## Repeat the same test

In **Scripts** I can run steps such as call, wait, send DTMF and check quality. I keep the destination and test steps fixed when I compare a change to the network or account.

![Sonare Scripts page showing measurement, monitoring and IVR examples](assets/scripts.png "I use a script when I want to run the same call and IVR test again.")

## References

- [Sonare installation](https://github.com/oornnery/sonare/blob/main/docs/installation.md) and [user guide](https://github.com/oornnery/sonare/blob/main/docs/user-guide/README.md)
