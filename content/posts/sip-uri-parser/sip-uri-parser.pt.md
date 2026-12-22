---
title: SIP URI Parser
summary: Separa uma URI SIP em partes e aponta o que está malformado.
cover_alt: "Uma URI SIP separada em esquema, usuário, host, porta, parâmetro e header."
---

## O que ele lê

Você cola uma URI SIP e a ferramenta separa as partes. Pode ser uma URI pura, como `sip:alice@example.com;transport=tcp`, ou um name-addr, a forma de `From`, `To`, `Contact` e `Route`: `"Alice" <sip:alice@example.com>;tag=1`.

Sai esquema, display name, usuário, senha, host com o tipo (hostname, IPv4, IPv6), porta, parâmetros e headers da URI e os parâmetros depois do `>`.

URIs `tel:` e URIs `sip:` com `user=phone` também funcionam. Nelas aparece o número, se é global (`+` e dígitos E.164) ou local, e os parâmetros.

Tudo roda na página, nada é enviado nem guardado. Dá para colar URIs de um trace real.

## O que cada verificação significa

- Parâmetros depois do `>` são do header, os de dentro do `<>` são da URI. `<sip:a@example.com;lr>;tag=1` tem um parâmetro de URI e um de header. Num header, URI com parâmetros, `?` ou vírgula tem que ir entre colchetes angulares (RFC 3261 §20). Sem isso o `;tag=1` fica ambíguo. Se você cola uma URI pura, a ferramenta lê os parâmetros como sendo da URI e avisa.
- Porta padrão. Sem porta, `sip:` vai para 5060 em UDP e TCP, e `sips:` ou `transport=tls` para 5061. Com `transport=ws` (RFC 7118) é 80 no `sip:` e 443 no `sips:`. O `transport=wss`, comum em cliente de navegador, eu leio como 443. `sips:` vale sobre TCP ou SCTP, sobre UDP não (RFC 3261 §26.2.2). A ferramenta mostra a porta que seria usada e se o transporte estava escrito ou foi deduzido.
- Hostname sem porta. Aqui o cliente não vai direto no 5060. Ele consulta NAPTR e SRV (RFC 3263) e só usa o padrão se eles não existirem. Com porta numérica ele pula o SRV e resolve o nome direto para um endereço. Por isso `sip:example.com` e `sip:example.com:5060` podem cair em servidores diferentes.
- IPv6. O endereço vai entre colchetes: `sip:[2001:db8::1]:5060`. Sem eles os dois-pontos se confundem com a porta, e a gramática não deixa.
- Senha. `sip:usuario:senha@host` é aceito, mas obsoleto, porque a senha vai em texto puro (RFC 3261 §19.1.1). A ferramenta esconde a senha, a não ser que você marque a caixa.
- Escape. O que não for letra, dígito, algumas marcas ou reservado tem que ir como `%HH`. Espaço, aspas ou `<` na parte do usuário normalmente quer dizer URI montada concatenando string. Isso quebra no primeiro proxy mais rígido.
- `maddr`, `ttl`, `lr`. O `maddr` troca o host como destino. O `ttl` só faz sentido com `maddr` multicast. Na RFC 3261 o `lr` vai sem valor. `lr=true` é o jeito antigo da RFC 2543, que ainda aparece por aí.
- `user=phone`. Diz que a parte do usuário é um número de telefone. Número com `+` e sem `user=phone`, para o proxy, é nome de usuário comum, e ele pode rotear de outro jeito. Número local (sem `+`) precisa de `phone-context`, e número global não pode ter (RFC 3966).
- Parâmetros duplicados. Uma URI não pode ter o mesmo parâmetro duas vezes.

## Limites

Eu confiro a sintaxe, não o significado.

- Não faz consulta DNS e não sabe se o host existe.
- Não compara duas URIs para ver se são equivalentes. As regras de maiúsculas e escape para isso estão na RFC 3261 §19.1.4.
- Parâmetro desconhecido aparece na lista, mas não é julgado.
- Só lê `sip`, `sips` e `tel`.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §19.1 (URI SIP e SIPS) e §25 (a gramática)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), a URI `tel`
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263) §4, localizar um servidor a partir de uma URI
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118), SIP sobre WebSocket
