---
title: Services
lead: "I take freelance jobs on VoIP, IP PBXs, networks, servers and software, alongside my work as a voice engineer."
---

## VoIP troubleshooting and consulting

Calls that fail to set up, drop after 30 seconds, ring with no audio, lose DTMF or sound choppy. I find the cause in
the SIP and SDP exchange and in the RTP stream. A job usually starts with a packet capture or an sngrep export of a
failing call, plus the logs of the PBX or SBC if you have them. If you are choosing between providers, codecs or how
to connect your PBX to a carrier, I can also look at the design before anything is set up.

- reading SIP traces and pcaps of failed calls
- one-way audio, NAT and media problems
- DTMF that doesn't reach the other side
- call quality: jitter, packet loss, codec choice, bandwidth

Related work: [sipx](/projects/sipx).

## IP PBX and SIP trunks

I install and configure IP PBXs on Asterisk and Issabel: extensions, trunks, inbound and outbound routes. I also
bring up SIP trunks between your PBX and a carrier, or fix one that registers but won't complete calls. For an
existing PBX I start with access to it and a list of what should happen to each call.

Related work: [Yealink phone automation](/projects/yealink-manager), [Sonare](/projects/sonare).

## Telephony test automation

Scripts that place and answer calls, so you can test a PBX, an IVR or a trunk without someone dialing by hand. I
write them in Python, on my own SIP libraries or with SIPp scenarios, and they can run in CI against a test PBX.
Tell me what the calls should do and what counts as a pass.

Related work: [simple-phone](/projects/simple-phone), [sipx](/projects/sipx).

## Networks, Linux and infrastructure

I set up and maintain Linux servers, deploy applications with Docker and CI/CD, configure firewalls and VPNs, and
work on BGP, VLANs and routing. For monitoring I set up dashboards in Grafana or Zabbix and alerts that fire when a
service stops. I start with SSH access, or a description of the network and what should run
on it.

- Linux server setup and hardening
- Docker Compose stacks and deploys from GitHub Actions
- monitoring, alerts and logs

Related work: [self-hosted](/projects/self-hosted), [icmpx](/projects/icmpx), [this site](/projects/fabiohcsouza).

## Software development

Python and TypeScript: APIs, integrations between systems that don't talk to each other, CLIs that automate a
manual task, internal systems, desktop apps and websites. I start with the repository if one exists, or with how the
work is done today and where it hurts.

- REST and SOAP API integrations
- CLIs that work a web portal for you
- internal tools with FastAPI
- desktop apps in Python
- websites on Astro and Cloudflare

Related work: [a ticketing system](/projects/abr-system), [ponto](/projects/ponto),
[Store POS](/projects/store-pos), [Ardor](/projects/ardor), [tuitela](/projects/tuitela),
[Grade Livre](/projects/grade-livre), [a client site](/projects/lohanapaz).

## Telephony and AI

I build LLM agents with RAG and MCP servers, and I write telephony software. [simple-phone](/projects/simple-phone)
can speak on a call with Piper and transcribe it with Whisper, which is the starting point for a voice agent or for
tests that listen to an IVR. If you want an agent on your phone line or tools that read your call data, tell me what
the calls are and what you expect the agent to do.

## How I work

I work remotely from São Paulo, in Portuguese or English. Use the form below: say what the system is, what is going
wrong or what you want built, and since when.
