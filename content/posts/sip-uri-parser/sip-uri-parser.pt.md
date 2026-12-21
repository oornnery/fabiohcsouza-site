---
title: SIP URI Parser
summary: "Separa uma URI sip:, sips: ou tel:, ou um name-addr com os parâmetros do header, em esquema, usuário, host, porta, parâmetros e headers, e aponta o que está malformado."
---

## O que ele lê

Cole uma URI pura (`sip:alice@example.com;transport=tcp`) ou um name-addr, a forma usada em `From`, `To`, `Contact` e `Route`: `"Alice" <sip:alice@example.com>;tag=1`. A ferramenta mostra o esquema, o display name, o usuário, a senha, o host com o tipo (hostname, IPv4, IPv6), a porta, os parâmetros da URI, os headers da URI e os parâmetros depois do `>`.

Também lê URIs `tel:` e URIs `sip:` com `user=phone`. Nesses casos mostra o número, se é global (`+` e dígitos E.164) ou local, e os parâmetros.

Tudo roda na página. Nada é enviado nem guardado, então dá para colar URIs de um trace real.

## O que cada verificação significa

- Parâmetros depois do `>` são do header, dentro do `<>` são da URI. `<sip:a@example.com;lr>;tag=1` tem um parâmetro de URI e um de header. Num header, uma URI que tem parâmetros, `?` ou vírgula precisa estar entre colchetes angulares (RFC 3261 §20), senão `;tag=1` fica ambíguo. A ferramenta lê os parâmetros de uma URI pura como parâmetros da URI e avisa.
- Porta padrão. Sem porta, `sip:` implica 5060 para UDP e TCP, e `sips:` ou `transport=tls` implicam 5061. Com `transport=ws` (RFC 7118), é 80 para `sip:` e 443 para `sips:`; `transport=wss`, comum em clientes de navegador, é lido como 443. `sips:` sobre TCP ou SCTP é válido, sobre UDP não (RFC 3261 §26.2.2). A ferramenta mostra a porta que seria usada e se o transporte foi escrito ou deduzido.
- Hostname sem porta. Com hostname e sem porta, o cliente não usa simplesmente 5060: consulta registros NAPTR e SRV (RFC 3263) e só cai no padrão se eles não existirem. Com porta numérica a etapa de SRV é pulada e o nome resolve direto para um endereço. Por isso `sip:example.com` e `sip:example.com:5060` podem chegar em servidores diferentes.
- IPv6. O endereço precisa estar entre colchetes: `sip:[2001:db8::1]:5060`. Sem eles, os dois-pontos se confundem com a porta e a gramática não permite.
- Senha. Senha em `sip:usuario:senha@host` é aceita, mas obsoleta, porque trafega em texto puro (RFC 3261 §19.1.1). A ferramenta esconde a senha a menos que você marque a caixa.
- Escape. Tudo que não for letra, dígito, algumas marcas e os reservados precisa ser escrito como `%HH`. Espaço, aspas ou `<` na parte do usuário normalmente indicam uma URI montada por concatenação de string, que quebra no primeiro proxy mais rígido.
- `maddr`, `ttl`, `lr`. `maddr` substitui o host como destino. `ttl` só faz sentido com `maddr` multicast. `lr` é escrito sem valor na RFC 3261. `lr=true` é o estilo antigo da RFC 2543, ainda visto por aí.
- `user=phone`. Diz que a parte do usuário é um número de telefone. Um número com `+` mas sem `user=phone` é um nome de usuário comum para o proxy, que pode rotear de outro jeito. Número local (sem `+`) precisa de `phone-context`, e número global não pode ter (RFC 3966).
- Parâmetros duplicados. O mesmo nome de parâmetro não pode aparecer duas vezes numa URI.

## Limites

Eu verifico a sintaxe, não o significado. A ferramenta não faz consulta DNS, não sabe se o host existe e não compara duas URIs para ver se são equivalentes (a RFC 3261 §19.1.4 tem regras de maiúsculas e escape para isso). Parâmetros desconhecidos são listados, mas não julgados. Só `sip`, `sips` e `tel` são lidos.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (URI SIP e SIPS) e §25 (a gramática)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), a URI `tel`
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, localizar um servidor a partir de uma URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP sobre WebSocket
