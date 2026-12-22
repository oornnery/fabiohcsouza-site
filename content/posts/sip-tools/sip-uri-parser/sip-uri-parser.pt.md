---
title: SIP URI Parser
summary: Separa uma URI SIP em partes e aponta o que está malformado.
cover_alt: "Uma URI SIP separada em esquema, usuário, host, porta, parâmetro e header."
---

## O que faz

Você cola uma URI SIP e a ferramenta separa esquema, display name, usuário, host, porta, parâmetros e headers. Aceita
URI pura, name-addr como `"Alice" <sip:alice@example.com>;tag=1` e URIs `tel:`. Roda no navegador.

## O que confere

- Parâmetros da URI e do header: o que vem depois do `>` é do header (RFC 3261 §20)
- Porta padrão por transporte: 5060, 5061 em TLS, 80 e 443 em WebSocket
- Hostname sem porta, que passa por NAPTR e SRV antes de usar o padrão (RFC 3263)
- IPv6 entre colchetes
- Senha na URI, que é obsoleta
- Caractere que deveria estar como `%HH`
- `maddr`, `ttl` e `lr`
- `user=phone` e `phone-context` (RFC 3966)
- Parâmetro duplicado

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (URI SIP e SIPS) e §25 (a gramática)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), a URI `tel`
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, localizar um servidor a partir de uma URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP sobre WebSocket
