---
title: Áudio unilateral e NAT
summary: Onde olho quando a chamada completa e o áudio passa num sentido só, ou em nenhum.
cover_alt: "O SDP anuncia um endereço privado e a captura vê o destino RTP traduzido."
---

Quando a chamada completa e falta áudio em um sentido, começo conferindo para onde o RTP foi enviado. A sinalização funcionou, então o problema está no SDP ou no caminho da mídia.

## Onde olho

1. O `c=` e a porta do `m=` na oferta e na resposta, no [SDP Inspector](./sdp-inspector). Com endereço privado no `c=`, o outro lado manda RTP para um endereço que não existe na internet.
2. A captura dos dois lados. Em **Telephony → RTP → RTP Streams** do [Wireshark](./sip-capture), uma chamada boa tem dois streams. Com um só, vejo qual sentido falta e comparo a origem e o destino dos pacotes com o SDP.
3. O firewall. A faixa de portas RTP do servidor precisa estar liberada em UDP, e não só a 5060.

## O que resolve

- No servidor, RTP simétrico: mandar o áudio para o endereço de onde o RTP do cliente chegou e ignorar o que o SDP disse. No PJSIP do Asterisk é `rtp_symmetric=yes`, junto com `force_rport=yes`, `rewrite_contact=yes` e `direct_media=no`.
- No servidor atrás de NAT: `external_media_address` e `external_signaling_address` no transport, com `local_net` para a rede interna.
- No cliente: STUN, para ele descobrir o endereço público e colocar no SDP. ICE quando os dois lados suportam.
- No roteador: desligar o SIP ALG, que reescreve o SDP e costuma errar.

## Sem áudio nos dois sentidos

- A faixa RTP está bloqueada no firewall.
- Um lado está cifrando e o outro não. Em geral isso dá 488 antes, mas com SRTP opcional a chamada completa e sai ruído ou silêncio. Vejo no [guia de TLS e SRTP](./sip-tls-srtp).

## Chamada que cai sozinha

- Por volta de 32 segundos, com T1 padrão: procuro respostas 200 repetidas ao INVITE e se faltou o ACK. Quem atendeu repete o 200 OK por 64 × T1 e desliga. A causa comum é o Contact do 200 OK com endereço privado, que faz o ACK ir para o lugar errado.
- Em 15 ou 30 minutos exatos: o session timer. O re-INVITE ou UPDATE de renovação não teve resposta.
- Depois de alguns segundos em silêncio: o servidor desliga por falta de RTP (`rtp_timeout`).

## Referências

- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 4961](https://www.rfc-editor.org/rfc/rfc4961), RTP simétrico
- [RFC 8489](https://www.rfc-editor.org/rfc/rfc8489), STUN, e [RFC 8445](https://www.rfc-editor.org/rfc/rfc8445), ICE
- [RFC 4028](https://www.rfc-editor.org/rfc/rfc4028), session timers
