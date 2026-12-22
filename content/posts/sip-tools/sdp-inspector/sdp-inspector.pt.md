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

## Exemplo

```text
v=0
o=- 1 1 IN IP4 192.168.1.20
s=-
c=IN IP4 192.168.1.20
t=0 0
m=audio 40001 RTP/AVP 0 8 101
a=rtpmap:101 telephone-event/8000
a=sendonly
```

A ferramenta lista PCMU (0), PCMA (8) e `telephone-event` (101) e aponta:

- Endereço privado no `c=`: quem está na internet não consegue mandar RTP para `192.168.1.20`.
- `a=sendonly`: este lado pôs a chamada em espera ou não recebe áudio.
- Porta RTP ímpar sem `rtcp-mux`: o normal é RTP em porta par e RTCP na seguinte.

## Referências

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (substitui a RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (resposta), §8.2 (remover um stream), §8.4 (espera)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, payload types estáticos
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE no SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) e [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
