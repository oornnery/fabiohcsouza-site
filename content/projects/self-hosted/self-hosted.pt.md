---
title: self-hosted
summary: As stacks Docker Compose do meu servidor de casa.
---

Os serviços do meu servidor de casa. O objetivo é conseguir montar tudo de novo a partir do repositório.

## O que entrega

- PostgreSQL compartilhado
- SigNoz para traces, métricas e logs
- Pi-hole com Unbound para DNS e Headscale para a rede privada
- Traefik com CrowdSec
- Uma stack de IA com Ollama, LiteLLM, Open WebUI e LibreChat

## Arquitetura

Cada stack é uma pasta com o próprio compose, `.env.example` e README, e roda com `docker compose` de dentro dela. As
stacks se encontram em três redes Docker: banco, telemetria e IA.

## Desafios

A máquina é pequena, então a maioria dos serviços tem limite de CPU e memória e rotação de logs. As stacks têm ordem
de subida: PostgreSQL primeiro, Traefik por último.
