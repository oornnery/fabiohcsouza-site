---
title: SDP Inspector
summary: "Lê um corpo SDP e mostra cada seção de mídia, o codec de cada payload type, direção, DTMF, RTCP, atributos de ICE, DTLS e SRTP, e aponta o que costuma quebrar o áudio."
---

## O que ele lê

Cole o corpo de um INVITE, de um 183 ou de um 200 OK: as linhas de `v=0` para baixo. A ferramenta mostra os campos da sessão (`v`, `o` separado em partes, `s`, `c`, `t`, `b`) e depois cada seção `m=` com porta, protocolo, endereço de conexão efetivo, direção e payload types. Se você tem a mensagem SIP inteira, cole primeiro no [SIP Message Parser](/pt/posts/sip-message-parser) e siga o link que ele mostra para o corpo.

Cada payload type é resolvido para o codec. Os estáticos vêm da tabela da RFC 3551 (0 é PCMU, 8 é PCMA, 9 é G722, 18 é G729…). Os dinâmicos (96 a 127) só significam algo por meio do `a=rtpmap`, e a ferramenta mostra ao lado o clock rate, os canais e os parâmetros do `a=fmtp`. O `telephone-event` aparece com os eventos. O resto é lido por mídia: `ptime` e `maxptime`, `rtcp` e `rtcp-mux`, credenciais e candidatos ICE, fingerprint DTLS e `setup`, linhas `crypto` do SRTP e banda.

As chaves SRTP ficam mascaradas até você marcar a caixa. Nada é enviado nem guardado: a análise roda na página.

## O que cada verificação significa

- Endereço privado no `c=`. Se o endereço de conexão está em 10/8, 172.16/12, 192.168/16 (RFC 1918) ou é um ULA IPv6, o outro lado não consegue mandar RTP para ele a partir da Internet. Quando a chamada atravessa NAT e nada reescreve esse endereço (SBC, ajuda de NAT, ICE), você tem áudio num sentido só ou nenhum: a sinalização funciona e a mídia não vai a lugar nenhum. É a primeira coisa que olho numa chamada de "eu ouço, ele não me ouve". Com ICE o aviso é mais leve, porque os candidatos decidem o caminho.
- `0.0.0.0` no `c=`. Nenhuma mídia é enviada para ele. É o jeito da RFC 2543 de colocar a chamada em espera, que a RFC 3264 §8.4 trocou por `a=sendonly`. Com ICE é um placeholder e os endereços reais estão nos candidatos.
- Porta 0. O stream foi rejeitado, ou removido numa nova oferta (RFC 3264 §6 e §8.2). Uma linha de vídeo com porta 0 na resposta é a forma normal de recusar vídeo.
- Payload type dinâmico sem `rtpmap`. Um número de 96 a 127 no `m=` não diz nada sobre o codec. O receptor tem que adivinhar, e a maioria descarta o stream. Números estáticos funcionam sem `rtpmap`, mas se o `rtpmap` redefine um (por exemplo, 0 como PCMA) a ferramenta avisa, porque o outro lado pode confiar na tabela.
- `telephone-event`. Sem ele não há DTMF RFC 4733 no stream, então os dígitos só podem ir dentro do áudio (in-band, que codecs com compressão destroem) ou fora da banda, como SIP INFO. Se o outro lado só faz RFC 4733, os dígitos se perdem. Sem `a=fmtp` para ele, os eventos são 0 a 15 (0-9, `*`, `#`, A-D), e o 16 é flash.
- Direção. `sendonly` e `inactive` colocam o stream em espera. A direção da seção de mídia vale mais que a do nível de sessão, e o padrão é `sendrecv`. Um `recvonly` na resposta é o retorno normal a uma oferta `sendonly`.
- Porta RTP ímpar. O RTP deve usar porta par e o RTCP a seguinte (RFC 3550 §11). Com `rtcp-mux` o RTCP divide a porta do RTP e a regra não importa.
- ICE. `ice-ufrag` e `ice-pwd` vêm em par, com 4 a 256 e 22 a 256 caracteres (RFC 8839 §5.4). Só candidatos `host` significam que dois peers atrás de NATs diferentes não têm como se conectar sem um candidato `srflx` ou `relay`.
- DTLS e SRTP. Um `fingerprint` precisa de `a=setup`: ele decide quem inicia o handshake, e uma oferta usa `actpass` (RFC 5763 §5). A chave de cada suite `crypto` precisa ter o tamanho de chave e salt daquela suite (30 bytes para AES_CM_128, 46 para AES_256_CM, 28 para AEAD_AES_128_GCM). Uma mídia com `crypto` e `fingerprint` oferece duas trocas de chave e quem responde precisa escolher.

## Limites

Eu leio um SDP só e não sei se é oferta ou resposta, então não confiro a resposta contra a oferta: codecs em comum, mesmo número de linhas `m=`, mesma ordem. Não interpreto o que os parâmetros `fmtp` de cada codec querem dizer, não valido o conteúdo de atributos `a=` que não conheço e não confiro os candidatos ICE contra as regras de conectividade. Os atributos `rtcp-fb`, `extmap`, `ssrc` e `msid` são listados como estão.

## Referências

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (substitui a RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (resposta), §8.2 (remover um stream), §8.4 (espera)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, payload types estáticos
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE no SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) e [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
