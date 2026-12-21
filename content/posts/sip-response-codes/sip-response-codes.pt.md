---
title: Códigos de resposta SIP
summary: Referência pesquisável dos códigos de resposta SIP, com a RFC que define cada um, a causa ISDN para a qual a RFC 3398 o mapeia e o que costuma significar em um trace.
---

## O que tem na tabela

Os 75 códigos de resposta do registro "Response Codes" da IANA, agrupados por classe. Para cada um: o código, o reason phrase como o registro o escreve, a RFC em que é definido, o valor de causa ISDN (Q.850) que a RFC 3398 recomenda quando um gateway transforma a resposta em uma liberação, e uma nota sobre o que significa no tráfego real e onde olho primeiro.

A seção 21 da RFC 3261 está completa: todo código dela tem a sua seção. Os demais vêm de extensões e trazem a sua RFC: 199 (RFC 6228), 202 (obsoleto para SUBSCRIBE pela RFC 6665), 204 (RFC 5839), 412 (RFC 3903), 417 (RFC 4412), 422 (RFC 4028), 424 (RFC 6442), 425 (RFC 8876), 428, 436, 437 e 438 (RFC 8224, antes RFC 4474), 429 (RFC 3892), 430 e 439 (RFC 5626), 433 (RFC 5079), 440 (RFC 5393), 469 (RFC 6086), 470 (RFC 5360), 489 (RFC 6665), 494 (RFC 3329), 555 (RFC 8599), 580 (RFC 3312), 607 (RFC 8197) e 608 (RFC 8688). Os phrases e a RFC de cada um vêm do registro da IANA, lido quando escrevi esta página.

O campo de busca filtra enquanto eu digito, pelo código, pelo phrase ou pela nota, e todas as palavras precisam casar. O menu de classe restringe a uma classe. Cada código é um link para a sua própria linha (`#c486`): abrir um link assim rola até a linha e a destaca. A tabela está na própria página, então funciona sem JavaScript, só sem o filtro.

## Lendo uma chamada que falhou

A resposta final ao INVITE é a primeira coisa que leio, e depois quem a enviou. Os códigos não dizem isso: quem diz são os Via e os endereços do trace.

- Uma resposta do outro lado, vinda de todo o caminho, é decisão daquele destino ou da operadora atrás dele: 486, 480, 603, 404, 488, 403. É aí que olho os números, o SDP ou a conta.
- Uma resposta de um proxy ou SBC no caminho trata do caminho: 408 e 503 são os comuns. Um 408 sem nenhuma resposta no trace é a minha própria stack desistindo depois do Timer B (32 segundos com o T1 padrão), então olho a rede, a porta e o firewall antes de qualquer coisa do lado SIP. Um 503 pede ao cliente que tente outro servidor, e um proxy não deve repassá-lo adiante a menos que toda requisição fosse falhar.
- 4xx quer dizer que a requisição não vai funcionar como foi enviada: corrija e envie de novo. 5xx quer dizer que o servidor falhou em uma requisição que pode estar certa, então dá para repetir ou mandar para outro lugar. 6xx é final para todos os destinos.

Alguns códigos que parecem erro são normais. Um 401 ou 407 seguido da mesma requisição com credenciais é o handshake de autenticação. Um 422 seguido de um INVITE com Session-Expires maior é a negociação dos session timers. Um 487 é como um INVITE termina depois de um CANCEL, e um 200 para o CANCEL não significa que a chamada foi atendida. Um 491 é glare, e os dois lados tentam de novo.

Para separar códigos parecidos: 408 é sem resposta a tempo, 480 é usuário encontrado mas inalcançável, 486 é ocupado naquele aparelho, 487 é cancelada, 603 é recusada de propósito. 404 quer dizer que um servidor não conhece o número, 604 que ninguém conhece. 481 quer dizer que chegou uma requisição para um diálogo que o servidor não tem mais.

## Causas ISDN

A coluna Q.850 é a tabela da seção 8.2.6.1 da RFC 3398, o mapeamento de uma resposta SIP para a causa de uma mensagem de liberação que um gateway SIP-ISUP aplica quando nenhum corpo ISUP veio com a resposta. Códigos que a tabela não lista mapeiam para a causa 31 (normal, não especificada) e aparecem vazios aqui. O 487 não tem mapeamento; 488 e 606 dependem do header Warning. A tabela da RFC 3398 imprime a linha de versão não suportada como 504, um erro de digitação para 505 (o 504 já aparece logo acima com a própria causa), então mostro a causa 127 no 505. Muitos gateways e operadoras usam a própria tabela, então isto é o que a RFC recomenda, não o que um equipamento específico faz.

## Limites

É uma referência, não um decodificador: não lê um trace e não sabe o que uma operadora específica quer dizer com um código. As notas descrevem causas comuns e são pontos de partida, não uma lista de todas as causas. O registro muda: códigos registrados depois que esta página foi escrita não estão aqui.

## Referências

- [IANA, parâmetros SIP: códigos de resposta](https://www.iana.org/assignments/sip-parameters/sip-parameters.xhtml)
- [RFC 3261, seção 21 (códigos de resposta)](https://www.rfc-editor.org/rfc/rfc3261#section-21) e [seção 14.1 (glare, 491)](https://www.rfc-editor.org/rfc/rfc3261#section-14.1)
- [RFC 3398, mapeamento ISUP para SIP](https://www.rfc-editor.org/rfc/rfc3398)
- [RFC 6665, notificação de eventos em SIP](https://www.rfc-editor.org/rfc/rfc6665), [RFC 4028, session timers](https://www.rfc-editor.org/rfc/rfc4028), [RFC 8224, SIP Identity](https://www.rfc-editor.org/rfc/rfc8224)
