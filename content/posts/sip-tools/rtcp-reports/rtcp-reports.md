---
title: "RTCP: where jitter, loss and RTT come from"
summary: The fields of the receiver report and of RTCP-XR that become the quality numbers a softphone shows.
cover: assets/cover.png
cover_alt: "An RTCP receiver report interpreted as loss and jitter for one direction."
created: 2026-12-22
status: published
category: voice
tags: [RTP, RTCP, MOS]
part: 24
labs: [voip-quality]
---

A softphone can measure the jitter and loss of the stream it receives locally. RTCP lets peers exchange reception statistics and can also provide RTT. Each side counts what it received and sends a report to the other, every few seconds. When a number looks wrong, I read the report in the capture.

## Where it travels

By default, RTCP uses the next port after RTP. SDP can name another port with `a=rtcp` or negotiate the same port with `a=rtcp-mux`. In Wireshark the filter is `rtcp`.

| Packet | Type | What it carries |
| --- | --- | --- |
| Sender Report (SR) | 200 | How much the side sent, and its clock |
| Receiver Report (RR) | 201 | How it received the other side's stream |
| SDES | 202 | The CNAME that identifies the source |
| BYE | 203 | End of the stream |
| XR | 207 | Extended metrics, when negotiated |

## The receiver report

| Field | How I read it |
| --- | --- |
| Fraction lost | Loss since the last report, in 1/256. `13` is 13 ÷ 256 = 5 %. |
| Cumulative lost | Packets lost since the start. |
| Interarrival jitter | In RTP clock units. At 8000 Hz, `160` is 160 ÷ 8000 = 20 ms. |
| LSR and DLSR | The time of the last SR received and how long passed until this report left. |

The report is about what that side received. The loss in the RR that B sends describes the path from A to B.

## The math

```text
jitter = jitter + (|D| − jitter) ÷ 16      D = difference between the spacing on arrival and on sending
RTT    = arrival time of the RR − LSR − DLSR
```

RTT only exists when both sides send RTCP. LSR and DLSR come in units of 1/65536 of a second.

## When the number is missing

- RTT at zero or blank: the other side's RTCP does not arrive. The firewall opened the even RTP port and not the odd one, or the gateway does not send RTCP.
- High jitter on one side only: I look at the path in that direction, with a capture close to the receiver.
- Loss in the report and none in the capture: the capture was taken before the point where the packet is lost.

## RTCP-XR

With `a=rtcp-xr:voip-metrics` in the SDP, XR carries a block with loss, jitter buffer discards, burst density, round-trip delay, R factor and MOS already computed by the device. Some phones send the same summary in a PUBLISH with `application/vq-rtcpxr` at the end of the call.

I take loss and jitter for that direction to the [MOS calculator](./voip-quality). For delay I prefer a one-way measurement. I use RTT ÷ 2 only as an approximation when the path appears symmetric.

## References

- [RFC 3550](https://www.rfc-editor.org/rfc/rfc3550) §6.4 (the reports) and appendix A.8 (jitter)
- [RFC 3605](https://www.rfc-editor.org/rfc/rfc3605), the SDP RTCP port
- [RFC 5761](https://www.rfc-editor.org/rfc/rfc5761), `rtcp-mux`
- [RFC 3611](https://www.rfc-editor.org/rfc/rfc3611), RTCP-XR
- [RFC 6035](https://www.rfc-editor.org/rfc/rfc6035), the quality report over SIP
