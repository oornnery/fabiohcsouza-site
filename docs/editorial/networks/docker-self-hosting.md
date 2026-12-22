# Docker and self-hosting: how I run my services

[Back to the backlog](../README.md)

| Field | Value |
| --- | --- |
| Working title (EN) | Docker and self-hosting: how I run my services |
| Working title (PT) | Docker e self-hosting: como eu rodo meus serviços |
| Slug | `docker-self-hosting` |
| Category | `web` (Web & Systems) |
| Tags | docker, compose, self-hosting, homelab |
| Series | `homelab-ops`, part 3 |
| Project | `self-hosted` |
| Labs tools | none |
| State | outline |

## Reader and outcome

Someone running a home server: after reading, they can structure independent Compose stacks, share networks, order startup and validate config in CI.

## Angle: questions for Fabio

The article is his only if he answers these from his own experience. Nothing here is an answer.

- Question: Why independent stacks instead of one big Compose file?
- Question: Which stack gave you the most trouble, and what did you change after?
- Question: What happens after a power cut or a host reinstall: how long to rebuild?

## Outline

1. The layout: one folder per stack with its own `.env.example`, started with `docker compose` from that folder.
1. Shared state: one PostgreSQL for several stacks with an idempotent bootstrap; external Docker networks created once.
1. Startup order and health checks; the troubleshooting section.: 
1. Limits for a small host: CPU and memory limits, log rotation.
1. CI: `docker compose config` against each `.env.example`, markdown lint. What CI does not prove (nothing runs).
1. The catalog without detail you should not publish: reverse proxy, DNS filtering, private VPN control plane, telemetry, local models, a gateway for LLMs, dashboards.
1. Rebuild from scratch: the documented procedure.

## Material to collect

- The structure of the `self-hosted` repo (tree) with real compose excerpts that contain no addresses or secrets.
- A rebuild test: from a clean VM to a healthy stack, timed on your machine.
- Which services you actually run now (the repo's last commit is 2026-03).

## References to check

- Compose: https://docs.docker.com/compose/
- Repository: https://github.com/oornnery/self-hosted

## Risks: what not to publish

- Private LAN addresses in the example env files (one appears as a DNS bind address), real domains, tokens in compose files, VPN node names.
