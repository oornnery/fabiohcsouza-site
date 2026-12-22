---
title: Yealink Manager
summary: Classe Python que controla um telefone Yealink por HTTP.
cover_alt: Um exemplo em Python com o yealink-manager, que seleciona a linha 1 de um telefone, lê o status, disca 1234 e desliga.
---

O Yealink Manager controla um telefone IP Yealink por Python. O objetivo é discar, atender e ler o status do
telefone a partir de um script.

## O que entrega

- Discar, atender, desligar, rediscar, hold, mudo, viva-voz, linha, volume e DTMF
- Status do telefone, screenshot do display, reboot e auto provisioning

## Arquitetura

Uma classe, `YealinkController`, manda requisições HTTP GET para a Action URI do telefone com httpx. Cada método é uma
requisição.

## Desafios

A Action URI vem bloqueada: o endereço do computador precisa estar na Allow IP List e alguém precisa apertar OK no
telefone na primeira requisição. As requisições vão por HTTP, com usuário e senha em texto claro.
