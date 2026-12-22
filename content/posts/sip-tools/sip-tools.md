---
title: SIP tools
summary: Tools and guides for troubleshooting SIP, VoIP and networks.
created: 2026-12-21
updated: 2026-12-22
status: draft
tags: [SIP, VoIP, IPv4, IPv6]
---

I start with the network, make a test call and work through the capture before estimating quality or repeating the fault. What you enter in the interactive tools stays in your browser.

## The path I follow

1. [I check the network](./network-diagnostics): DNS, route, port, TLS, NAT and MTU.
2. [I place a test call in Sonare](./sonare-call-quality) or in a [command-line client](./sip-cli-clients). I note the time and the Call-ID.
3. [I open the capture](./sip-capture), or the [server log](./pbx-sip-logs), and follow the signaling to the final response.
4. [I check the SDP](./sdp-inspector) and compare both RTP directions.
5. [I repeat the test with SIPp](./sipp-scenarios) to see whether the change fixed it.

## By symptom

- It does not register: [registration and authentication](./sip-registration), [digest](./digest-calculator), [TLS](./sip-tls-srtp).
- The call is refused: [response codes](./sip-response-codes), [codec negotiation](./codec-negotiation), [caller ID](./caller-id-headers).
- No audio, one-way audio or a call that drops: [NAT and one-way audio](./nat-one-way-audio), [timers](./sip-timers).
- Bad audio: [RTCP](./rtcp-reports), [MOS](./voip-quality), [codecs](./codec-calculator).
- The IVR misses a key: [DTMF in the capture](./dtmf-analysis), [DTMF table](./dtmf-events).
- Hold, transfer or ringback: [hold, transfer and early media](./hold-transfer-early-media).

## Tools

- SIP: [URI](./sip-uri-parser), [message](./sip-message-parser), [SDP](./sdp-inspector), [call flow](./sip-flow), [codes](./sip-response-codes), [digest](./digest-calculator), [timers](./sip-timers).
- Numbers and routes: [dial plan](./dialplan-tester), [E.164](./e164-normalizer).
- Sizing: [bandwidth](./voip-bandwidth), [codecs](./codec-calculator), [Erlang B](./erlang-b), [MOS](./voip-quality).
- Networks: [subnets](./subnet-calculator), [IP converter](./ip-converter).
