# Jitter, packet loss and MOS

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Jitter, packet loss and MOS |
| Working title (PT) | Jitter, perda de pacotes e MOS |
| Slug | `jitter-loss-mos` |
| Category | `voice` (Voice & SIP) |
| Tags | rtp, quality, mos, jitter, rtcp |
| Series | `sip-from-the-wire`, part 6 |
| Project | `simple-phone` |
| Labs tools | `voip-quality`, `voip-bandwidth`, `codec-calculator` |
| State | outline |

## Reader and outcome

Someone judging call quality: after reading, they know what each metric measures, how MOS is estimated, and which numbers justify a call to the network team.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which quality complaint did you resolve with these numbers, and which did the numbers not explain?
- Question: What thresholds do you use before you escalate?
- Question: Have you compared an estimated MOS with what you heard?

## Outline

1. Jitter: the interarrival variation as RFC 3550 defines it (§6.4.1; A.8 has the algorithm), not the same as latency; the jitter buffer trades delay for smoothness.
1. Loss: network loss versus late-discarded packets; concealment limits per codec (G.711 with PLC tolerates more than G.729).
1. One-way delay and RTT from RTCP; why asymmetric paths need both directions.: 
1. MOS: the E-model of ITU-T G.107 turns delay, loss and codec into an R factor, then a MOS estimate; G.711 tops out near 4.4. It is an estimate from the network and never listens to audio (the simple-phone docs say so).
1. Where the numbers come from: RTCP SR/RR, RTCP XR (RFC 3611), call detail from the PBX, `simple-phone --stats`, Sonare's RTP report.
1. Measuring on the lab: add loss and delay with `tc netem` and watch the metrics follow.
1. Using `voip-quality` and `voip-bandwidth`: a worked example with the lab's numbers.

## Material to collect

- A lab run with `tc netem` at 0%, 1% and 5% loss and with delay and jitter added; the simple-phone report or RTP stream stats for each.
- Screenshots of the estimated MOS and the Wireshark RTP stream analysis for the same calls.
- The exact `tc qdisc` commands and their cleanup.

## References to check

- RFC 3550 §6.4.1 and Appendix A.8, RFC 3611 (RTCP XR), ITU-T G.107: https://www.itu.int/rec/T-REC-G.107
- tc-netem: https://man7.org/linux/man-pages/man8/tc-netem.8.html
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Numbers from a production network or a carrier's quality report.
