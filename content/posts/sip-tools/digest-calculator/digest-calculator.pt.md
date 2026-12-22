---
title: Calculadora de digest SIP
summary: Calcula HA1, HA2 e o response da autenticação digest do SIP.
cover_alt: "Desafio de registro SIP seguido de um pedido com Authorization."
---

## O que faz

Você informa usuário, realm, senha, método, digest URI e nonce, e recebe HA1, HA2 e o response. Dá para colar um header `WWW-Authenticate`, `Proxy-Authenticate` ou `Authorization` para preencher os campos. Com um header `Authorization`, a ferramenta diz se o response dele confere. Ela faz MD5, MD5-sess e SHA-256, com `qop=auth` ou sem `qop`. Roda no navegador.

## Fórmulas

O exemplo da RFC 2617, seção 3.5:

```
HA1      = MD5(username:realm:password)        = MD5(Mufasa:testrealm@host.com:Circle Of Life)
HA2      = MD5(method:digest-uri)              = MD5(GET:/dir/index.html)
response = MD5(HA1:nonce:nc:cnonce:qop:HA2)
         = 6629fae49393a05397450978507c4ef1
```

Sem `qop`, o response é `MD5(HA1:nonce:HA2)`. Com MD5-sess, o HA1 passa a ser `MD5(HA1:nonce:cnonce)`. Com SHA-256, todo `MD5` vira `SHA-256`.

## Como eu uso

Quando um REGISTER ou um INVITE fica voltando com 401 ou 407, eu colo o header `Authorization` da captura e digito a senha. Se o response não confere, a senha, o usuário ou o realm está errado. O método não vem no header, então eu pego da request line.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261#section-22) §22, autenticação digest no SIP
- [RFC 2617](https://www.rfc-editor.org/rfc/rfc2617), digest do HTTP
- [RFC 7616](https://www.rfc-editor.org/rfc/rfc7616), digest com SHA-256
- [RFC 8760](https://www.rfc-editor.org/rfc/rfc8760), novos algoritmos de digest no SIP
