---
title: Reading SIP in Asterisk, FreeSWITCH and Kamailio
summary: The commands that turn on the SIP trace in each server, and Homer for when there are several.
cover: assets/cover.png
cover_alt: "A short Asterisk trace session correlated by Call-ID."
created: 2026-12-22
status: published
category: voice
tags: [SIP, Asterisk, FreeSWITCH, Kamailio]
part: 10
labs: [sip-flow, sip-message-parser]
---

When I cannot capture packets, or signaling is on TLS, I read the SIP in the server's own log. Each one has a command for that.

## Asterisk

```bash
asterisk -rvvv
```

```text
pjsip set logger on
pjsip set logger host 198.51.100.20
core set verbose 5
core show channels verbose
pjsip show endpoint 1001
rtp set debug on
```

`pjsip set logger host` limits the trace to one address, which helps on a busy server. The history is in `/var/log/asterisk/full`, and I search by Call-ID:

```bash
grep -n 'lab-call-01@lab.example' /var/log/asterisk/full
```

Asterisk is a B2BUA: each leg has its own Call-ID. I find the second one by the time and the dialed number.

## FreeSWITCH

```bash
fs_cli
```

```text
sofia global siptrace on
sofia loglevel all 9
sofia status profile internal reg
show channels
uuid_dump <uuid>
```

The log is in `/var/log/freeswitch/freeswitch.log`. `uuid_dump` shows every variable of a channel, including the codec and the media addresses.

## Kamailio and OpenSIPS

```bash
kamcmd cfg.set_now_int core debug 3
kamctl ul show
kamcmd dlg.list
opensips-cli -x mi log_level 4
opensips-cli -x mi ul_dump
```

A proxy does not write SIP to the log by default. With a high debug level it records the path of the message through the routing, and `xlog` in the script prints what I ask for. To see the messages themselves, I use [sngrep](./sip-capture) on the same host.

## Homer, when there are several servers

With an SBC, a proxy and a PBX on different machines, each one sends a copy of the messages over HEP to a [Homer](https://github.com/sipcapture/homer) server. Kamailio uses the `siptrace` module, OpenSIPS `proto_hep`, Asterisk `res_hep`, and FreeSWITCH the `capture-server` of the Sofia profile. On a host without support, the `heplify` agent captures on the interface.

In Homer I search by number, Call-ID or time and see the ladder of the call across all the servers.

## What I do with the trace

I copy the messages of the call and paste them into the [call flow tool](./sip-flow), which accepts the Asterisk log and sngrep formats. For a single message I use the [SIP Message Parser](./sip-message-parser).

## References

- [Asterisk, PJSIP documentation](https://docs.asterisk.org/)
- [FreeSWITCH, mod_sofia](https://developer.signalwire.com/freeswitch/FreeSWITCH-Explained/Modules/mod_sofia_1048909/)
- [Kamailio, siptrace module](https://www.kamailio.org/docs/modules/stable/modules/siptrace.html)
- [Homer](https://github.com/sipcapture/homer) and [heplify](https://github.com/sipcapture/heplify)
