# Using simple-phone to test calls

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Using simple-phone to test calls |
| Working title (PT) | Usando o simple-phone para testar chamadas |
| Slug | `simple-phone` |
| Category | `voice` (Voice & SIP) |
| Tags | simple-phone, pjsip, testing, cli, python |
| Series | `voip-test-tools`, part 2 |
| Project | `simple-phone` |
| Labs tools | `sip-message-parser`, `sip-flow` |
| State | outline |

## Reader and outcome

Someone who tests routes or PBXes: after reading, they can place a test call from the terminal or a Python script, get an exit code, a JSON report and a ladder.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Which real problem did simple-phone find or help prove for you, in the lab or without naming a client?
- Question: Where does it not replace a human listening?
- Question: What do you run it from: cron, CI, a monitoring item?

## Outline

1. What it is: a SIP test phone with PJSIP 2.18 compiled into the wheel, as a CLI and a Python library.
1. Install and `doctor`: the checks it runs (versions, codecs, devices, NAT with STUN, REGISTER, OPTIONS).
1. The CLI: `call` (exit 0 only when answered with audio; other exit codes), `answer`, `options`, `message`, `--json`, profiles.
1. Media sources: tone, echo, WAV, noise; `--record`; `--dtmf` with delay.
1. Reports: the ladder from the trace, RTP statistics, estimated MOS (network only: a call can be ANSWERED and still inaudible).
1. Python API: `AsyncPhone` or sync `Phone`, `call.wait_for(...)`, assertions on the report.
1. Limits: host networking in containers, one sound card per process, wheels only, GPL.

## Material to collect

- A lab run of `simple-phone call` with its output and JSON report, a failing one (wrong number, 404) and its exit code.
- A short Python test that asserts on `call.report.mos`.
- A cron or CI line using the exit code, if you have one.

## References to check

- PyPI: https://pypi.org/project/simple-phone/
- Repository: https://github.com/oornnery/simple-phone
- ITU-T G.107 for the MOS estimate

## Ladder sketch

A sketch of the flow to reproduce with a real capture, in the blog's `ladder` syntax (see the README). Replace it with what the lab shows.

```ladder
UA simple-phone | PBX
simple-phone -> PBX: INVITE
simple-phone <- PBX: 200 OK
simple-phone -> PBX: ACK
...: RTP (tone, 5 s)
simple-phone -> PBX: BYE
note: exit 0 only if answered with audio
```

## Risks: what not to publish

- Real IPs, hostnames, extensions or numbers from any production or employer system. Use only the lab, with documentation addresses.
- Public demo credentials found in other projects: do not copy them.
