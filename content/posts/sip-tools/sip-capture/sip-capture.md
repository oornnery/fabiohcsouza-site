---
title: Reading a SIP capture with sngrep and Wireshark
summary: Follow a SIP call, filter it by Call-ID and compare RTP in both directions.
cover: assets/cover.png
cover_alt: sngrep showing the expanded SIP dialog and the INVITE with SDP.
created: 2026-12-22
status: draft
category: voice
tags: [SIP, RTP, sngrep, Wireshark]
part: 6
labs: [sip-flow, sip-message-parser, sdp-inspector, voip-quality]
---

I open the same lab capture in both tools. In sngrep I follow the signaling. In Wireshark I check individual packets, the SDP and the media in each direction.

## Installation

### Debian

```bash
sudo apt update
sudo apt install sngrep wireshark tshark termshark
```

### Arch Linux

```bash
sudo pacman -S wireshark-cli wireshark-qt termshark
paru -S sngrep
```

On Arch, the last command uses the AUR and assumes `paru` is installed. I open existing captures as my normal user. For live capture, I configure the distribution's capture permissions for `dumpcap` and keep the graphical application out of root.

## Follow the dialog in sngrep

```bash
sngrep -I sip-lab.pcap
```

To capture live, I pass the interface and a filter. `-r` includes RTP and `-O` writes everything to a file I open in Wireshark later.

```bash
sudo sngrep -d eth0 -r -O sip-lab.pcap port 5060
```

I select the call and press Enter to open the ladder. F4 switches to the extended view. I select the INVITE to read the dialog identifiers, headers and SDP beside the messages. Enter on a message opens its raw view. F2 saves the selected calls as pcap or as text, the format I paste into the [call flow tool](./sip-flow).

In this capture, `100 Trying` and `180 Ringing` precede the `200 OK` to the INVITE. The caller sends ACK and later ends the call with BYE. The answer to BYE has the same status code as the answer to INVITE, so I check the `CSeq` method before drawing a conclusion.

## Open the same packets in Wireshark

![Wireshark with the INVITE selected and the SIP fields expanded](assets/wireshark-sip.png "The display filter keeps the dialog in view while the expanded SIP section shows the Call-ID and CSeq.")

I paste each of these into the display filter bar. The values match the example capture.

| Display filter | What I look for |
| --- | --- |
| `sip.Call-ID == "lab-call-01@lab.example"` | Signaling for this dialog |
| `sip.Status-Code >= 400` | SIP error responses in the capture |
| `sip.CSeq.method == "INVITE" && sdp` | INVITE requests and responses that carry SDP |
| `rtp.ssrc == 0x11223344` | One RTP stream |
| `rtpevent` | Decoded RTP telephone events |

The Call-ID filter covers SIP. To select the associated media as well, I open **Telephony → VoIP Calls**, select the call and use **Prepare Filter**. **Flow Sequence** gives me the signaling ladder. On a question about audio I clear the SIP-only filter and open **Telephony → RTP → RTP Streams**.

![Wireshark displaying the RTP streams from the lab capture](assets/wireshark-rtp.png "The two directions have different SSRCs and different packet-loss counts.")

## Compare the RTP directions

I use **Find Reverse** to find the return stream and **Analyze** to see what happened in each direction.

| Field in RTP Streams or Analyze | What I check |
| --- | --- |
| SSRC, source and destination | Which stream and which leg I am looking at. I compare the addresses and ports with the SDP. |
| Payload | The codec or RTP event Wireshark recognized. I check the SDP for dynamic payload types. |
| Sequence number and Lost | Sequence gaps at this capture point. In the example, the reverse stream is missing two packets out of ten expected. |
| Delta | The time between arrivals of consecutive packets. A large delta can point me to a gap. |
| Jitter | The variation in transit time estimated from arrival times and RTP timestamps. I compare the directions before relying on an average. |

I check where I captured before blaming the network. Packets missing from one capture might still have reached the receiver if the capture itself dropped them. For one-way audio, I compare the SDP and both SSRCs at each capture point.

## Listen and estimate call quality

From **VoIP Calls**, I select the call and choose **Play Streams → Set playlist** to open **RTP Player**. I start by listening to one direction at a time. I use the waveform to find the time of a gap and then compare it with **RTP Stream Analysis**. The player can mark inserted silence, jitter drops, wrong timestamps and packets out of sequence. The player only plays codecs Wireshark decodes, such as G.711. SRTP comes out as noise.

![RTP Player showing both directions and inserted silence in the synthetic lab audio](assets/wireshark-rtp-player.png "The rows below the waveform identify the two RTP streams by address, port and SSRC.")

I take the codec, packet loss and jitter for the same direction to the [MOS estimator](./voip-quality). I bring a separate estimate of one-way delay if I have one. That gives me a calculated score to compare with what I heard.

## TShark in the terminal

```bash
tshark -r sip-lab.pcap -Y sip -T fields \
  -e frame.time_relative -e ip.src -e ip.dst -e sip.Method -e sip.Status-Code -e sip.Call-ID
tshark -r sip-lab.pcap -q -z sip,stat
tshark -r sip-lab.pcap -q -z rtp,streams
```

The first command prints one message per line, with time, source, destination, method or status code and Call-ID. It is what I use in scripts and to paste into a ticket. `sip,stat` counts requests and responses by type. `rtp,streams` gives loss and jitter per SSRC, the same table as **RTP Streams**. To browse packets without a GUI I use `termshark -r sip-lab.pcap`.

## SIP over TCP and TLS

For TCP signaling I use **Follow TCP Stream** to read the bytes carried by one connection.

With TLS the capture only shows `Application Data`. To read the SIP, Wireshark needs the session keys: the client writes them to a file (the `SSLKEYLOGFILE` variable, when it supports it) and I point to that file in **Preferences → Protocols → TLS → (Pre)-Master-Secret log filename**. The server's private key only works with suites that have no Diffie-Hellman exchange, which almost nobody uses any more. Without the keys, I read the signaling in the PBX or softphone log.

Once the signaling is readable, the SDP shows how the media was protected. With SDES the key is in the `a=crypto` line. With DTLS-SRTP it does not appear in the capture.

The [DTMF guide](./dtmf-analysis) follows a keypress in this capture. The [network guide](./network-diagnostics) shows my DNS and routing checks before capturing.

## References

- [sngrep](https://github.com/irontec/sngrep)
- [Wireshark VoIP Calls](https://www.wireshark.org/docs/wsug_html_chunked/ChTelVoipCalls.html) and [RTP analysis](https://www.wireshark.org/docs/wsug_html_chunked/ChTelRTP.html)
- [Debian packages](https://packages.debian.org/trixie/sngrep) and [Wireshark on Arch](https://wiki.archlinux.org/title/Wireshark)
