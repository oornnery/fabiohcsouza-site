---
title: icmpx
summary: Ping e traceroute em Python, com interface de terminal e de desktop.
cover_alt: A interface de desktop do icmpx no tema escuro depois de 40 pings para 1.1.1.1, com os cartões de enviados, perda, média e mínimo/máximo e um gráfico de latência.
gallery:
  - image: assets/gui-light.png
    alt: A mesma tela de ping no tema claro, com o gráfico de latência em laranja.
  - image: assets/gui-settings.png
    alt: A tela de configurações da interface de desktop, com timeout, tamanho do payload e intervalo do ping, os hops e os probes do traceroute e do MTR, o tema e os atalhos de teclado.
---

O icmpx faz ping e traceroute por ICMP em Python, no Linux, no Windows e no macOS. O objetivo é usar a mesma
biblioteca num script, no terminal e numa janela.

## O que entrega

- `icmpx.ping`, `icmpx.traceroute` e `icmpx.probe` para scripts, e um `Client` que mantém o socket aberto
- Linha de comando: `uvx icmpx@latest ping 1.1.1.1`
- Interface de terminal e de desktop com Ping, Multi-ping, Traceroute e MTR

## Arquitetura

A biblioteca devolve `Reply`, `Hop` e `Stats`. A interface de terminal é feita com o [tuitela](/projects/tuitela) e a
de desktop com o [Ardor](/projects/ardor), as duas em cima da mesma biblioteca.

## Desafios

Cada sistema abre ICMP de um jeito. O Windows usa a API de ICMP do sistema e o macOS o socket sem privilégio. No Linux
ele tenta o socket de ping sem privilégio e cai para o raw socket, que precisa de root ou `CAP_NET_RAW`.
