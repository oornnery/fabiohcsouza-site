---
title: Tracing a DTMF digit
summary: Check whether a digit travelled as an RTP event, SIP INFO or audio.
cover: assets/cover.png
cover_alt: Wireshark showing six RTP packets for DTMF digit 5.
created: 2026-12-22
status: published
category: voice
tags: [SIP, RTP, DTMF]
part: 23
tool: dtmf-events
labs: [sdp-inspector, sipp-scenarios]
---

When an IVR ignores a key, I start by finding how the digit was sent. I press a single key on a lab call, note the time and check both legs if there is a PBX or an SBC between them.

The table above shows the two frequencies and event code of each key. To convert a duration to milliseconds, I multiply the clock ticks by 1000 and divide by the negotiated clock rate.

## RTP events

I look for `telephone-event` in the negotiated SDP. In this call, `a=rtpmap:101 telephone-event/8000` associates payload type 101 with telephone events at 8000 ticks per second. I read the number from the SDP of the leg I am looking at, because the payload type is dynamic and changes from one leg to the other.

## Find the digit in the call flow

In Wireshark I clear the SIP-only display filter, open **Telephony → VoIP Calls**, select the call and click **Flow Sequence**. In this capture the diagram shows `RTP (telephone-event) DTMF Five 5` at 0.700 s, after ACK and before BYE. The arrow runs from port 40000 to 40002. That gives me the time and direction to look at in the packet list. If I only see signaling in the graph, I check whether the capture includes RTP in that direction and the SDP that maps its payload type.

![Wireshark Flow Sequence with an RTP DTMF digit 5 between ACK and BYE](assets/wireshark-flow-sequence.png "The line at 0.700 s shows the digit, its direction and the ports.")

## Read the RTP event fields

I filter with `rtpevent.event_id == 5`, open the RTP header and expand **RFC 2833 RTP Event** in the packet details. Wireshark uses that label for the telephone-event fields I inspect here.

| Field | What it shows in this capture |
| --- | --- |
| Event ID | `5` means the digit 5. For standard DTMF events, 0–9 are digits, 10 is `*` and 11 is `#`. |
| RTP marker | Set on the first packet here to mark the start of the event. |
| Sequence number | Increases from 110 to 115 across the packets. It helps me see missing packets; it does not count keypresses. |
| RTP timestamp | Stays at 11600. It marks when this event started in the stream's RTP clock. |
| Event duration | Grows from 160 to 640 clock ticks. At 8000 Hz, 640 ÷ 8000 is 80 ms. |
| End of Event | Set on the last three packets. They repeat the final duration, so I still count one keypress. |
| Volume | `10` represents −10 dBm0 for this event, rather than a percentage or a reading from a handset. |
| Reserved | Clear as expected. It is a reserved bit, so it gives me no information about the digit. |

![Wireshark showing event 5, its end flag and a duration of 640](assets/rtp-event-end.png "One of the final packets shows event 5, End of Event set and the final duration of 640 ticks.")

The digit travels as a named RTP event in this example. I confirm it in the event fields even if I hear no tone when I play the voice stream. For audio troubleshooting I use the [RTP Player and stream analysis](./sip-capture) and compare the measurements with the [MOS estimate](./voip-quality).

## SIP INFO and in-band audio

For SIP INFO I start with `sip.CSeq.method == "INFO"` and read the body of the request. The most common layout is this:

```text
INFO sip:1002@198.51.100.20 SIP/2.0
CSeq: 3 INFO
Content-Type: application/dtmf-relay
Content-Length: 24

Signal=5
Duration=160
```

I compare the INFO and its response on both legs. A `200 OK` to INFO shows that SIP accepted the request. I then check the IVR log to see whether it used the digit.

With in-band DTMF, I follow the decoded audio for the right direction and time. The tones are part of the audio. Low-bit-rate speech codecs can distort the frequency pair, so I check whether both ends use the same DTMF mode. In [Sonare](./sonare-call-quality) I can set the DTMF mode per account and see the local events under **Logs → DTMF**.

## References

- [RFC 4733, RTP telephone events](https://www.rfc-editor.org/rfc/rfc4733)
- [Wireshark RTP event filter fields](https://www.wireshark.org/docs/dfref/r/rtpevent.html)
- [ITU-T Q.23](https://www.itu.int/rec/T-REC-Q.23)
