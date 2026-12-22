---
title: sipx
summary: Cliente SIP assíncrono para Python, com API no estilo do httpx.
cover_alt: Um exemplo em Python com o sipx, que registra o ramal 1001 num PABX com autenticação digest e imprime o status da resposta.
---

O sipx é um cliente SIP em Python com a mesma forma do httpx: um `AsyncClient`, um objeto `Settings` e autenticação
Digest. O objetivo é mandar SIP de um script com poucas linhas. Não tem dependências em tempo de execução.

## O que entrega

- REGISTER, OPTIONS, MESSAGE, INVITE, SUBSCRIBE, ACK, BYE e CANCEL, e `request()` para qualquer outro método
- O `history` de cada resposta, com as provisórias e os desafios de autenticação
- Digest com MD5 e SHA-256, UDP, TCP e TLS
- Parser SIP, modelo SDP e código RTP com G.711 e DTMF, sem I/O

## Arquitetura

Em camadas: parser e serializador, depois transações, diálogos e autenticação, depois os transportes e por fim o
cliente. As camadas de baixo não fazem I/O e são testadas separadamente.

## Desafios

Seguir a RFC 3261 nos pontos que aparecem numa rede de verdade: retransmissão em UDP com backoff T1/T2, ACK
automático de resposta não-2xx, rport e PRACK. O G.711 é escrito em Python porque o `audioop` saiu da biblioteca
padrão no 3.13.
