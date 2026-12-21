---
title: self-hosted
summary: As stacks Docker Compose do meu servidor de casa, uma pasta cada, com redes compartilhadas, ordem de subida e o SigNoz recebendo a telemetria.
---

Os serviços do meu servidor de casa, documentados para eu conseguir montar tudo de novo. Cada stack é uma pasta com o
próprio compose, `.env.example` e README, e roda com `docker compose` de dentro dela. Não há scripts auxiliares na
raiz, de propósito.

## O que roda

Um PostgreSQL compartilhado; SigNoz para traces, métricas e logs via OTLP; Pi-hole com Unbound para DNS; Headscale
como servidor de controle privado do Tailscale; Traefik com CrowdSec na borda local e no TLS; um contêiner do meu
site; e uma stack de IA com Ollama, o gateway LiteLLM, Open WebUI e LibreChat. O Homarr é o painel. Prometheus e
Grafana ficam como reserva manual; o caminho principal é o SigNoz, e tanto o site quanto o LiteLLM mandam telemetria
para ele.

As stacks se encontram em três redes Docker (banco, telemetria e IA), e o README traz a ordem de subida: PostgreSQL
primeiro, Traefik por último. A maioria dos serviços tem limite de CPU e memória e rotação de logs, porque a máquina é
pequena. Toda stack sobe do mesmo jeito, depois de copiar o `.env.example` para `.env`:

```bash
docker compose config
docker compose up -d
docker compose ps
```

## Limites

Uma máquina só, sem orquestração e sem deploy automático. O CI passa o lint no Markdown e roda `docker compose config`
em cada stack com o env de exemplo, então ele confere a configuração, não se os serviços sobem. Traefik e Headscale
estão configurados para uso local e precisam de ajuste antes de ficar expostos na internet.
