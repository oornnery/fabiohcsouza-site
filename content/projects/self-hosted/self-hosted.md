---
title: self-hosted
kind: open_source
category: networks
updated: 2026-03-10
summary: The Docker Compose stacks of my home server, one folder each, with shared networks, a start order and SigNoz receiving the telemetry.
tags: [docker, compose, traefik, signoz, postgres]
repo: https://github.com/oornnery/self-hosted
---

The services of my home server, written down so I can rebuild it. Each stack is a folder with its own compose file,
`.env.example` and README, and runs with `docker compose` from that folder. There are no helper scripts at the root,
on purpose.

## What runs

A shared PostgreSQL; SigNoz for traces, metrics and logs over OTLP; Pi-hole with Unbound for DNS; Headscale as a
private Tailscale control plane; Traefik with CrowdSec as the local edge and TLS; a container of my site; and an AI
stack with Ollama, a LiteLLM gateway, Open WebUI and LibreChat. Homarr is the dashboard. Prometheus and Grafana stay as
a manual backup; SigNoz is the main path, and both the site and LiteLLM send their telemetry to it.

The stacks meet on three Docker networks (database, telemetry and AI), and the README gives the start order:
PostgreSQL first, Traefik last. Most services have CPU and memory limits and log rotation, because the host is small.
Every stack starts the same way, after copying `.env.example` to `.env`:

```bash
docker compose config
docker compose up -d
docker compose ps
```

## Limits

One host, no orchestration and no automated deploy. CI lints the Markdown and runs `docker compose config` on each
stack with its example env, so it checks the configuration, not that the services start. Traefik and Headscale are set
up for local use and need editing before they face the internet.
