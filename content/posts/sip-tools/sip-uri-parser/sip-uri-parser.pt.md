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

## Exemplo

```text
"Alice" <sip:+5511912345678@example.com;transport=tls;user=phone>;tag=1928
```

| Parte | Valor |
| --- | --- |
| Display name | Alice |
| Esquema | sip |
| Usuário | +5511912345678, lido como número por causa do `user=phone` |
| Host | example.com |
| Porta | não tem; o padrão de `transport=tls` é 5061 |
| Parâmetros da URI | `transport=tls`, `user=phone` |
| Parâmetro do header | `tag=1928`, porque vem depois do `>` |

A ferramenta avisa que, sem porta e com hostname, o cliente consulta NAPTR e SRV antes de usar a 5061.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (URI SIP e SIPS) e §25 (a gramática)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), a URI `tel`
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, localizar um servidor a partir de uma URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP sobre WebSocket
