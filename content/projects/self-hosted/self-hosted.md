---
title: self-hosted
kind: open_source
category: networks
updated: 2026-03-10
summary: The Docker Compose stacks of my home server.
tags: [docker, compose, traefik, signoz, postgres]
repo: https://github.com/oornnery/self-hosted
---

The services of my home server. The goal is to be able to rebuild everything from the repository.

## What it delivers

- A shared PostgreSQL
- SigNoz for traces, metrics and logs
- Pi-hole with Unbound for DNS and Headscale for the private network
- Traefik with CrowdSec
- An AI stack with Ollama, LiteLLM, Open WebUI and LibreChat

## Architecture

Each stack is a folder with its own compose file, `.env.example` and README, and runs with `docker compose` from
inside it. The stacks meet on three Docker networks: database, telemetry and AI.

## Challenges

The machine is small, so most services have CPU and memory limits and log rotation. The stacks have a start order:
PostgreSQL first, Traefik last.
