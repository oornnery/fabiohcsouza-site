---
title: Command-line SIP clients
summary: sipsak, sipexer, baresip, pjsua, simple-phone and sipx, and what I use each one for.
cover: assets/cover.png
cover_alt: "Examples of command-line clients for probing SIP and placing test calls."
created: 2026-12-22
status: published
category: voice
tags: [SIP, CLI, Python]
part: 6
labs: [sipp-scenarios, sip-message-parser]
---

When I only have a terminal, or want to test from inside the server, I use a command-line client. Each one is good for one thing.

| Tool | What I use it for |
| --- | --- |
| sipsak | A quick OPTIONS to see whether the server answers |
| sipexer | OPTIONS, REGISTER or INVITE with the message on screen, over UDP, TCP, TLS and WebSocket |
| baresip | A terminal softphone, for a call with real audio |
| pjsua | The PJSIP reference client, with everything set by option |
| [simple-phone](https://github.com/oornnery/simple-phone) | My tool: a test call with a report and an exit code, for scripts |
| [sipx](https://github.com/oornnery/sipx) | My library: building SIP requests in Python |

## Installation

```bash
sudo apt install sipsak baresip          # Debian
paru -S sipsak baresip                   # Arch
go install github.com/miconda/sipexer@latest
uvx simple-phone doctor                  # runs without installing, with uv
pip install simple-phone sipx
```

pjsua comes with [pjproject](https://github.com/pjsip/pjproject), built from source. simple-phone ships PJSIP inside the package, so there is nothing to build.

## sipsak and sipexer

```bash
sipsak -vv -s sip:pbx.lab.example
sipexer -vl 3 udp:pbx.lab.example:5060
sipexer -register -au 1001 -ap "$SIP_PASSWORD" -ex 60 udp:pbx.lab.example:5060
```

sipsak sends an OPTIONS and shows the response. sipexer does the same by default, and with `-register` goes through the 401 and shows the four messages of a [registration](./sip-registration).

## baresip and pjsua

```bash
baresip -e '/dial sip:1002@pbx.lab.example'
pjsua --id sip:1001@pbx.lab.example --registrar sip:pbx.lab.example \
  --realm '*' --username 1001 --password "$SIP_PASSWORD" \
  --null-audio --log-level 5 sip:1002@pbx.lab.example
```

baresip reads the account from `~/.baresip/accounts`. pjsua with `--null-audio` runs on a server with no sound card, and `--log-level 5` prints every SIP message.

## simple-phone

```bash
export SIP_PASSWORD=...
simple-phone doctor --server pbx.lab.example --user 1001
simple-phone options pbx.lab.example
simple-phone call 1002 --server pbx.lab.example --user 1001 --duration 30 --trace --stats
simple-phone call 600 --server pbx.lab.example --user 1001 --dtmf '1234#' --dtmf-delay 2
simple-phone answer --server pbx.lab.example --user 1002 --media echo --timeout 600
```

`doctor` checks codecs, audio, REGISTER and OPTIONS. `call` prints the SIP status, the time to answer, and loss, jitter, RTT and MOS for each RTP stream. It exits with 0 when the call was answered with audio, so it fits in a monitoring script:

```bash
simple-phone call 1002 --profile account.json --json report.json && echo "route ok"
```

With `answer --media echo` on one host and `call --media wav --record back.wav` on another, a single call tests signaling, audio in both directions and DTMF.

## sipx

```python
import asyncio
from sipx import AsyncClient, AuthDigest, Settings

async def main() -> None:
    settings = Settings(from_uri="sip:1001@pbx.lab.example", timeout=10.0)
    auth = AuthDigest(username="1001", password="...")
    async with AsyncClient(settings=settings, auth=auth) as client:
        response = await client.register("sip:pbx.lab.example:5060")
        print(response.status_code, response.reason)

asyncio.run(main())
```

I use it when I need a request no client builds the way I want: an extra header, an unusual method, a sequence outside the standard. `response.history` keeps the 1xx and the 401 that came before the final response.

## References

- [sipsak](https://github.com/nils-ohlmeier/sipsak), [sipexer](https://github.com/miconda/sipexer), [baresip](https://github.com/baresip/baresip) and [pjsua](https://docs.pjsip.org/en/latest/pjsua/index.html)
- [simple-phone, the command line](https://github.com/oornnery/simple-phone/blob/main/docs/cli.md)
- [sipx](https://github.com/oornnery/sipx)
