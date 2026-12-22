---
title: De onde vem o número de quem liga
summary: From, P-Asserted-Identity, Remote-Party-ID, Privacy e Diversion, e o que confiro quando o número chega errado.
cover_alt: "Exemplo dos cabeçalhos From, identidade declarada e privacidade."
---

O número que aparece no destino pode vir de mais de um header, e cada operadora lê um. Quando o caller ID chega errado, vazio ou trocado pelo número principal do tronco, comparo estes headers no INVITE que saiu.

## Os headers

| Header | O que diz |
| --- | --- |
| `From` | O que o telefone ou o PABX afirma. Qualquer um preenche. |
| `P-Asserted-Identity` | A identidade confirmada por uma rede confiável. É o que a maioria das operadoras lê. |
| `P-Preferred-Identity` | Qual identidade o cliente quer que a rede afirme. |
| `Remote-Party-ID` | O antecessor do PAI. Nunca virou RFC, mas ainda aparece em Cisco e em PABX antigo. |
| `Privacy` | `id` pede para a rede remover o PAI antes de entregar fora do domínio confiável. |
| `Diversion` e `History-Info` | O número que desviou a chamada, e o motivo. |
| `Identity` | A assinatura STIR/SHAKEN do número de origem. |

```text
From: "Fabio" <sip:1001@pbx.lab.example>;tag=a1
P-Asserted-Identity: <sip:+551140001234@operadora.example>
Privacy: none
Diversion: <sip:+551140005678@operadora.example>;reason=unconditional;counter=1
```

`Privacy: id` pede privacidade para a identidade declarada pela rede. Confiro se o proxy retirou o P-Asserted-Identity antes de enviar a mensagem a uma ponta fora do domínio de confiança. Se o From também foi anonimizado, confiro esse cabeçalho à parte.

## O que confiro

- Qual header a operadora usa. Está na documentação do tronco, ou descubro mudando um de cada vez numa chamada de teste.
- O formato do número: E.164 com `+`, nacional com DDD, com ou sem o `0`. O [normalizador E.164](./e164-normalizer) mostra as formas.
- Se o número pertence ao tronco. Operadora rejeita com 403, ou troca pelo número principal, quando o PAI traz um número que não é do cliente.
- Se o PABX está mandando. No PJSIP do Asterisk o PAI só sai com `send_pai=yes`, e o RPID com `send_rpid=yes`.
- Chamada desviada: sem `Diversion`, a operadora vê o número de quem ligou originalmente, que não é do tronco, e rejeita.

## Referências

- [RFC 3325](https://www.rfc-editor.org/rfc/rfc3325), P-Asserted-Identity e P-Preferred-Identity
- [RFC 3323](https://www.rfc-editor.org/rfc/rfc3323), Privacy
- [RFC 5806](https://www.rfc-editor.org/rfc/rfc5806), Diversion, e [RFC 7044](https://www.rfc-editor.org/rfc/rfc7044), History-Info
- [RFC 8224](https://www.rfc-editor.org/rfc/rfc8224), Identity
