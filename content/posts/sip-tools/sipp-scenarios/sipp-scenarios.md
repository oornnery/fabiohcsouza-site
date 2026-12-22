---
title: SIPp scenarios
summary: Eight SIPp scenarios, each with its command.
cover: assets/cover.png
cover_alt: "Two sipp commands: one answers on port 5070, the other places one call to 1002."
created: 2026-12-21
updated: 2026-12-22
status: published
category: voice
tags: [SIP, SIPp]
part: 29
tool: sipp-scenarios
---

SIPp plays a SIP call from an XML file. These are the scenarios I start from when I test a PBX, an SBC or a trunk: a call, an answering side, a keepalive, authentication, DTMF and a load run. The generator above rewrites the command line and the XML of the scenario you pick. It runs in your browser, and the XML is only downloaded if you press the button.

## Installation

### Debian

```bash
sudo apt update
sudo apt install sip-tester
sipp -v
```

### Arch Linux

On Arch, I install [`sipp` from the AUR](https://aur.archlinux.org/packages/sipp) with `paru`.

```bash
paru -S sipp
sipp -v
```

## Before you run

To try a scenario on one machine, I start the answering side in one terminal and the caller in another. Both default to port 5060, so I give them different ports:

```bash
sipp -sf uas.xml -i 127.0.0.1 -p 5070
sipp -sf uac.xml -s 1002 -i 127.0.0.1 -p 5071 -m 1 127.0.0.1:5070
```

## Pick the scenario by symptom

I select the scenario above, download the XML and run the command the generator prints. I start with one call to a lab endpoint and keep the SIP trace so I can compare the result after changing one setting.

| Scenario | What I look for |
| --- | --- |
| UAC, basic call | INVITE, the final answer, ACK and BYE. I compare setup time across runs. |
| UAS, answers calls | The two sides complete the dialog and the BYE gets a response. This scenario sends no audio by default. |
| OPTIONS | The target answers the OPTIONS. This checks signaling reachability, separate from call routing or media. |
| REGISTER with digest | I expect a challenge followed by a successful registration with test credentials. |
| INVITE with 407 | I check the authentication retry and whether the proxy then lets the call proceed. |
| DTMF in RTP | I check whether the receiver recognizes the event. The PCAP files and payload types must match the scenario's SDP. |
| DTMF in SIP INFO | I follow INFO, its response and the IVR's record of the digit. |
| CSV load test | I check whether the failure only appears with several calls. I start with a controlled rate, keeping the test in the lab. |

For the RTP DTMF scenario, I use SIPp's example captures `pcap/g711a.pcap` and `pcap/dtmf_2833_1.pcap`. I run from a directory where those relative paths exist and use a SIPp build with PCAP playback. The [DTMF guide](./dtmf-analysis) shows the events I look for in Wireshark.

## Read the generated command

- `-m` limits the total number of calls. I use `-m 1` for a single reproduction.
- `-r` is the number of calls per rate period. `-rp` sets that period in milliseconds.
- `-l` limits concurrent calls. I check it alongside the rate and call duration.
- `-trace_err` logs scenario errors. I add `-trace_msg` for a short run when I need the full messages.

For the CSV scenario, the first row controls how SIPp reads the data. The XML uses `[field0]` for the caller and `[field1]` for the callee in each row passed with `-inf`.

```text users.csv
SEQUENTIAL
1001;1002
1003;1004
```

## References

- SIPp documentation: https://sipp.readthedocs.io/
- SIPp source and pcap files: https://github.com/SIPp/sipp
- RFC 3261, SIP, section 22 for digest authentication and section 17 for transactions
- RFC 4733, RTP payload for DTMF digits (telephone-event)
- RFC 3665, SIP basic call flow examples
