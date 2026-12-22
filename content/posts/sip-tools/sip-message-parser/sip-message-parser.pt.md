---
title: SIP Message Parser
summary: Lê uma mensagem SIP crua e explica cada header.
cover_alt: "Um INVITE SIP com os headers Via, From, To, Call-ID, CSeq e Contact."
---

## O que faz

Você cola uma mensagem SIP e a ferramenta lista os headers na ordem em que chegaram, expande as formas compactas e
separa os headers que carregam lista. Embaixo vêm os hops de Via, From e To com as tags, CSeq, Call-ID, Contact, o
route set e o corpo. Roda no navegador.

## O que confere

- Headers obrigatórios da requisição e da resposta (RFC 3261 §8.1.1 e §8.2.6)
- Método do CSeq igual ao da request line
- `branch` em todo Via, com o magic cookie `z9hG4bK`
- Tags de From e To
- Contact no INVITE e no 2xx
- `lr` em Route e Record-Route
- Content-Length contra o tamanho real do corpo
- Content-Type quando há corpo
- Max-Forwards 0
- WWW-Authenticate no 401 e Proxy-Authenticate no 407

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §7 (mensagens), §8.1.1 e §8.2.6 (headers obrigatórios), §18.3 (framing), §20 (headers)
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263), localização de servidores SIP
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118) §5, SIP sobre WebSocket
- [RFC 3265](https://www.rfc-editor.org/rfc/rfc3265) e [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), as formas compactas de Event e Refer-To
