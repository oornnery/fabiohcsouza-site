# Automated SIP tests with SIPp

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Automated SIP tests with SIPp |
| Working title (PT) | Testes automatizados de SIP com SIPp |
| Slug | `sipp-automated-tests` |
| Category | `voice` (Voice & SIP) |
| Tags | sipp, testing, sip, load-test |
| Series | `voip-test-tools`, part 1 |
| Project | none |
| Labs tools | `sipp-scenarios` |
| State | outline |

## Reader and outcome

Someone who needs repeatable SIP tests: after reading, they write a scenario, run it at a set rate against a PBX and read the pass/fail result and the statistics.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: What did you test with SIPp that a softphone could not (rate, retransmission, malformed messages)?
- Question: What happened when you took a PBX to its limit, and which metric showed it first?
- Question: How do you put it in CI or a scheduled check?

## Outline

1. What SIPp is for: UAC/UAS scenarios in XML, rate and concurrency control, response and timer assertions.
1. Anatomy of a scenario: `<send>`, `<recv response=...>`, `<pause>`, `optional`, `rrs`, variables, CSV injection for numbers (`-inf`).
1. Running: `-sn uac|uas`, `-sf`, `-s`, `-r` rate, `-l` limit, `-m` calls, `-trace_msg`, `-trace_err`, `-i`/`-p` addresses; read the exit status in the docs for your version.
1. Media: `-rtp_echo` and playing a pcap file in a scenario action.
1. Reading the output: call rate, response times, retransmissions, failed calls and why.
1. Scenarios worth having: registration, basic call, call with DTMF, OPTIONS check, 486 busy, call under load.
1. Compare with `simple-phone` (one real call with audio checks) and `sipx` (programmatic).: 

## Material to collect

- Two scenarios you actually ran in the lab (XML) with the command lines and the statistics screen.
- A load run against the lab PBX with a conservative rate; note the VM's size so the numbers mean something.
- The same scenario generated or shown in `sipp-scenarios`.

## References to check

- SIPp documentation: https://sipp.readthedocs.io/
- RFC 3261 §17 for the timers SIPp reproduces
RFC pages: `https://www.rfc-editor.org/rfc/rfcNNNN`. Confirm section numbers against the text before citing them.

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA SIPp | PBX
SIPp -> PBX: INVITE
SIPp <- PBX: 100 Trying
SIPp <- PBX: 180 Ringing
SIPp <- PBX: 200 OK
SIPp -> PBX: ACK
SIPp -> PBX: BYE
SIPp <- PBX: 200 OK
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Load tests against any system you do not own: say it plainly.
