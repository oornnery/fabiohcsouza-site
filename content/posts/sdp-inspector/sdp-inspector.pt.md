---
title: SDP Inspector
summary: Lê um SDP e aponta o que costuma quebrar o áudio.
cover_alt: "Uma oferta SDP com um stream de áudio: PCMU, PCMA e telephone-event."
---

## O que faz

Você cola o corpo SDP de um INVITE, de um 183 ou de um 200 OK. A ferramenta mostra os campos da sessão e cada seção
`m=`: porta, protocolo, endereço de conexão, direção e payload types, com o codec de cada um. Lê também ICE, DTLS,
SRTP, `ptime` e RTCP. Roda no navegador.

## O que confere

- Endereço privado no `c=`, a causa comum de áudio num sentido só
- `0.0.0.0` no `c=` e porta 0
- Payload type dinâmico sem `rtpmap`
- `telephone-event`, para DTMF por RFC 4733
- Direção: `sendonly`, `recvonly` e `inactive`
- Porta RTP ímpar
- `ice-ufrag`, `ice-pwd` e os tipos de candidato
- `fingerprint` com `a=setup` e o tamanho da chave de cada suite `crypto`

## Referências

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (substitui a RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (resposta), §8.2 (remover um stream), §8.4 (espera)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, payload types estáticos
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE no SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) e [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
