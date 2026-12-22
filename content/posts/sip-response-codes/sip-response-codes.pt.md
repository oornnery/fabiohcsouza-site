---
title: Códigos de resposta SIP
summary: Os códigos de resposta SIP, com a RFC e o que cada um costuma significar.
cover_alt: "Dez códigos de resposta SIP, do 100 Trying ao 503 Service Unavailable."
---

## O que tem na tabela

São os 75 códigos de resposta do registro "Response Codes" da IANA, agrupados por classe. Para cada um eu mostro: o código, o reason phrase como o registro escreve, a RFC que o define, o valor de causa ISDN (Q.850) que a RFC 3398 recomenda quando um gateway transforma a resposta em liberação, e uma nota sobre o que ele significa no tráfego real e onde eu olho primeiro.

## Lendo uma chamada que falhou

A resposta final ao INVITE é a primeira coisa que eu leio, e depois quem a enviou. O código não diz isso. Quem diz são o Via e os endereços do trace.

- Uma resposta do outro lado, vinda pelo caminho inteiro, é decisão daquele destino ou da operadora por trás dele: 486, 480, 603, 404, 488, 403. Aí eu olho os números, o SDP ou a conta.
- Uma resposta de um proxy ou SBC no caminho fala do caminho: 408 e 503 são os comuns. Um 408 sem nenhuma resposta no trace é a minha própria stack desistindo depois do Timer B (32 segundos com o T1 padrão). Então olho a rede, a porta e o firewall antes de mexer no lado SIP. Um 503 pede ao cliente que tente outro servidor. Um proxy não deve repassá-lo, a menos que toda requisição fosse falhar.
- 4xx: a requisição não vai funcionar como foi enviada. Corrija e mande de novo. 5xx: o servidor falhou, mas a requisição pode estar certa, então dá para repetir ou mandar para outro lugar. 6xx é final para todos os destinos.

Alguns códigos que parecem erro são normais. Um 401 ou 407 seguido da mesma requisição com credenciais é o handshake de autenticação. Um 422 seguido de um INVITE com Session-Expires maior é a negociação dos session timers. Um 487 é como um INVITE termina depois de um CANCEL. Um 200 para o CANCEL não quer dizer que a chamada foi atendida. Um 491 é glare, e os dois lados tentam de novo.

Para separar códigos parecidos:

- 408 é sem resposta a tempo.
- 480 é usuário encontrado, mas inalcançável.
- 486 é ocupado naquele aparelho.
- 487 é cancelada.
- 603 é recusada de propósito.
- 404 quer dizer que um servidor não conhece o número. 604, que ninguém conhece.
- 481 quer dizer que chegou uma requisição para um diálogo que o servidor não tem mais.

## Referências

- [IANA, parâmetros SIP: códigos de resposta](https://www.iana.org/assignments/sip-parameters/sip-parameters.xhtml)
- [RFC 3261, seção 21 (códigos de resposta)](https://www.rfc-editor.org/rfc/rfc3261#section-21) e [seção 14.1 (glare, 491)](https://www.rfc-editor.org/rfc/rfc3261#section-14.1)
- [RFC 3398, mapeamento ISUP para SIP](https://www.rfc-editor.org/rfc/rfc3398)
- [RFC 6665, notificação de eventos em SIP](https://www.rfc-editor.org/rfc/rfc6665), [RFC 4028, session timers](https://www.rfc-editor.org/rfc/rfc4028), [RFC 8224, SIP Identity](https://www.rfc-editor.org/rfc/rfc8224)
