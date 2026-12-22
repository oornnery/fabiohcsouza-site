---
title: simple-phone
summary: Telefone SIP para o terminal e para testes em Python.
cover_alt: Um exemplo em Python com o simple-phone, que liga para 1002, envia os dígitos DTMF 1234# e imprime o fluxo SIP da chamada e o MOS.
---

O simple-phone faz e atende chamadas SIP pelo terminal ou por código Python. O objetivo é testar um PABX, um tronco
SIP ou uma rota num script ou num job de CI: a chamada precisa atender, ter áudio e sair com código diferente de zero
quando não tiver.

## O que entrega

- Linha de comando com `call`, `answer`, `options`, `message` e `doctor`
- API em Python com asyncio (`AsyncPhone`) e sem `await` (`Phone`)
- Relatório de cada chamada: trace SIP, perda, jitter e RTT do RTP, DTMF recebidos e MOS estimado
- Hold, transferência, conferência, BLF, gravação e detecção de secretária eletrônica
- PJSIP 2.18 compilado dentro do wheel, para Linux, Windows e macOS

## Arquitetura

O PJSUA2 roda numa única thread de engine. Os comandos chegam a ela como futures e os eventos voltam para o loop do
asyncio. O PJSIP é compilado estático, embrulhado com SWIG e distribuído como wheels pelo cibuildwheel. Os testes
fazem chamadas reais em 127.0.0.1 e contra um Asterisk no Docker.

## Desafios

O PJSIP exige uma thread só e derruba o processo se o ciclo de vida de uma chamada for desrespeitado, então as regras
estão escritas no documento de arquitetura. O PJSUA2 não expõe os NOTIFY de BLF: o trace SIP sai do log do PJSIP e é
interpretado em Python. O MOS vem do E-model (G.107) com os números da rede, sem olhar o áudio.

O [Sonare](/projects/sonare) usa o simple-phone como engine SIP.
