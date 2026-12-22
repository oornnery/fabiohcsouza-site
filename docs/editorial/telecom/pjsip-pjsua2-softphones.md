# Building softphones with PJSIP and PJSUA2

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Building softphones with PJSIP and PJSUA2 |
| Working title (PT) | Construindo softphones com PJSIP e PJSUA2 |
| Slug | `pjsip-pjsua2-softphones` |
| Category | `voice` (Voice & SIP) |
| Tags | pjsip, pjsua2, python, softphone, swig |
| Series | `building-sonare`, part 1 |
| Project | `simple-phone` |
| Labs tools | `sip-flow` |
| State | outline |

## Reader and outcome

A developer who wants a SIP client in code: after reading, they know the PJSUA2 object model, its threading rules and the traps that crash a Python binding.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why PJSIP rather than writing the stack (sipx) or using another library?
- Question: Which crash or hang taught you the most about PJSUA2's threading and object lifetimes?
- Question: How do you ship PJSIP in a wheel, and what did that cost?

## Outline

1. The layers: PJLIB, PJSIP, PJMEDIA, PJSUA2 (C++ OO API, SWIG bindings for Python and others).
1. Object model: `Endpoint` (libCreate, libInit, libStart), `TransportConfig`, `Account` and `AccountConfig`, `Call` and callbacks (`onCallState`, `onCallMediaState`, `onIncomingCall`), `AudioMedia`.
1. Threading: PJSUA2 callbacks arrive on PJSIP threads; from Python you either register threads or run the library on one engine thread and hand events to your loop.
1. Object lifetimes: who owns a `Call` or `Account`, deleting inside a callback, REFER/Replaces needing a new object.
1. Media: the conference bridge, ports, codecs, device selection, recording, tone generation.
1. Build and distribution: a static PJSIP build and a generated SWIG wrapper, license (GPL v2 or commercial from Teluu).
1. How `simple-phone` wraps this (one engine thread, `submit()` returning futures, typed events).: 

## Material to collect

- A minimal PJSUA2 Python program that registers and calls a lab extension, with its output.
- A reproduction of one crash or lifetime trap and the corrected code (only if you have one).
- The `simple-phone` architecture doc diagram as a reference.

## References to check

- PJSIP documentation: https://docs.pjsip.org/en/latest/
- PJSUA2 reference in the same docs; PJSIP licensing page on pjsip.org

## Risks: what not to publish

- Code from a private or employer codebase; code from other projects without a licence check (PJSIP is GPL).
