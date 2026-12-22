# Investigating one-way audio

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Investigating one-way audio |
| Working title (PT) | Investigando áudio mudo em um sentido |
| Slug | `one-way-audio` |
| Category | `voice` (Voice & SIP) |
| Tags | rtp, sdp, nat, troubleshooting, asterisk |
| Series | `sip-from-the-wire`, part 4 |
| Project | `simple-phone` |
| Labs tools | `sdp-inspector`, `sip-flow` |
| State | outline |

## Reader and outcome

Someone with a call where one side hears nothing: after reading, they follow a method that finds the cause in the capture within minutes.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What was the worst one-way audio you solved, and what did it turn out to be?
- Question: Which cause do you check first, and which do you rule out last?
- Question: How did you convince a customer or carrier that the problem was on their side?

## Outline

1. Method: for each direction find the RTP the sender emits, the address and port the other side announced in SDP, and whether the packets arrive there.
1. Read the SDP of both sides: `c=` and `m=` lines, `a=sendrecv/sendonly/inactive`, a private address announced to the outside.
1. Common causes: private IP in SDP behind NAT, no symmetric RTP/`comedia`, RTP port range blocked (check `rtpstart`/`rtpend`), SIP ALG rewriting, direct media between networks that cannot reach each other, codec mismatch, hold state left on, early media versus 200.
1. Asterisk knobs: `externip`/`localnet` or `external_media_address`, `local_net`, `direct_media`, `rtp_symmetric`, `force_rport`. State what each changes.
1. Capturing both legs: `tcpdump -n -i any 'udp portrange 10000-20000'`, Wireshark Telephony > VoIP Calls and RTP Streams, matching SSRC and source address.
1. Quick tests: `simple-phone` echo/tone media with `--stats`, RTP counters in the report, `rtp set debug on` in Asterisk.
1. Decision table: symptom to likely cause to fix.

## Material to collect

- Lab reproduction of at least two causes (private IP in SDP behind NAT, and a firewall that blocks the RTP range) with the INVITE/200 SDP and 10 s of RTP for each.
- A Wireshark RTP Streams screenshot showing packets in one direction only.
- The config line that fixes each case, and the output after.

## References to check

- RFC 3264 §5 (offer/answer), RFC 8866 (SDP, obsoletes 4566), RFC 3550 (RTP), RFC 4961 (symmetric RTP), RFC 5761 (rtcp-mux)
- Wireshark user guide: https://www.wireshark.org/docs/
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA Alice | PBX | UA Bob
Alice -> PBX: INVITE (SDP c=192.0.2.10)
PBX -> Bob: INVITE
PBX <- Bob: 200 OK (SDP c=198.51.100.20)
note: Alice announced a private address in the SDP
...: RTP Bob to Alice (PCMA)
note: RTP Alice to Bob never arrives
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- A real customer's call, even redacted: reproduce it in the lab instead.
