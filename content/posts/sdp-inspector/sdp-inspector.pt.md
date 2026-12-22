---
title: SDP Inspector
summary: Lê um SDP e aponta o que costuma quebrar o áudio.
cover_alt: "Uma oferta SDP com um stream de áudio: PCMU, PCMA e telephone-event."
---

## O que ele lê

Você cola o corpo de um INVITE, de um 183 ou de um 200 OK, as linhas de `v=0` para baixo. A ferramenta mostra os campos da sessão (`v`, `o` separado em partes, `s`, `c`, `t`, `b`) e depois cada seção `m=`: porta, protocolo, endereço de conexão efetivo, direção e payload types. Se você tem a mensagem SIP inteira, cola primeiro no [SIP Message Parser](/pt/posts/sip-message-parser) e segue o link que ele mostra para o corpo.

Cada payload type vira o codec. Os estáticos vêm da tabela da RFC 3551 (0 é PCMU, 8 é PCMA, 9 é G722, 18 é G729…). Os dinâmicos (96 a 127) só querem dizer algo pelo `a=rtpmap`, e do lado aparecem o clock rate, os canais e os parâmetros do `a=fmtp`. O `telephone-event` aparece com os eventos.

Por mídia, ela lê ainda:

- `ptime` e `maxptime`
- `rtcp` e `rtcp-mux`
- credenciais e candidatos ICE
- fingerprint DTLS e `setup`
- linhas `crypto` do SRTP
- banda

As chaves SRTP ficam mascaradas até você marcar a caixa. Nada é enviado nem guardado, a análise roda na página.

## O que cada verificação significa

- Endereço privado no `c=`. Se o endereço de conexão está em 10/8, 172.16/12, 192.168/16 (RFC 1918) ou é um ULA IPv6, o outro lado não consegue mandar RTP para ele pela Internet. Se a chamada atravessa NAT e nada reescreve esse endereço (SBC, ajuda de NAT, ICE), fica áudio num sentido só ou nenhum. A sinalização funciona e a mídia não vai a lugar nenhum. É a primeira coisa que eu olho numa chamada de "eu ouço, ele não me ouve". Com ICE o aviso é mais leve, porque quem decide o caminho são os candidatos.
- `0.0.0.0` no `c=`. Não vai mídia nenhuma para ele. É o jeito da RFC 2543 de colocar a chamada em espera, que a RFC 3264 §8.4 trocou por `a=sendonly`. Com ICE é um placeholder, e os endereços de verdade estão nos candidatos.
- Porta 0. O stream foi rejeitado, ou removido numa nova oferta (RFC 3264 §6 e §8.2). Linha de vídeo com porta 0 na resposta é o jeito normal de recusar vídeo.
- Payload type dinâmico sem `rtpmap`. Um número de 96 a 127 no `m=` não diz nada sobre o codec. Quem recebe tem que adivinhar, e a maioria descarta o stream. Número estático funciona sem `rtpmap`. Mas se o `rtpmap` redefine um (por exemplo, 0 como PCMA), a ferramenta avisa, porque o outro lado pode confiar na tabela.
- `telephone-event`. Sem ele não tem DTMF RFC 4733 no stream. Aí os dígitos só podem ir dentro do áudio (in-band, que codec com compressão destrói) ou fora da banda, como SIP INFO. Se o outro lado só faz RFC 4733, os dígitos se perdem. Sem `a=fmtp` para ele, os eventos são de 0 a 15 (0-9, `*`, `#`, A-D), e o 16 é flash.
- Direção. `sendonly` e `inactive` colocam o stream em espera. A direção da seção de mídia ganha da do nível de sessão, e o padrão é `sendrecv`. Um `recvonly` na resposta é o retorno normal para uma oferta `sendonly`.
- Porta RTP ímpar. O RTP deve usar porta par e o RTCP a seguinte (RFC 3550 §11). Com `rtcp-mux` o RTCP divide a porta com o RTP e a regra não importa.
- ICE. `ice-ufrag` e `ice-pwd` vêm juntos, com 4 a 256 e 22 a 256 caracteres (RFC 8839 §5.4). Se só tem candidato `host`, dois peers atrás de NATs diferentes não conseguem se conectar. Para isso falta um candidato `srflx` ou `relay`.
- DTLS e SRTP. Um `fingerprint` precisa de `a=setup`, que decide quem começa o handshake. Numa oferta ele é `actpass` (RFC 5763 §5). A chave de cada suite `crypto` tem que ter o tamanho de chave e salt daquela suite (30 bytes para AES_CM_128, 46 para AES_256_CM, 28 para AEAD_AES_128_GCM). Mídia com `crypto` e `fingerprint` oferece duas trocas de chave, e quem responde tem que escolher.

## Limites

Eu leio um SDP só e não sei se é oferta ou resposta. Por isso não confiro a resposta contra a oferta: codecs em comum, mesmo número de linhas `m=`, mesma ordem.

Eu também não:

- interpreto o que os parâmetros `fmtp` de cada codec querem dizer
- valido o conteúdo de atributos `a=` que não conheço
- confiro os candidatos ICE contra as regras de conectividade

Os atributos `rtcp-fb`, `extmap`, `ssrc` e `msid` aparecem como estão.

## Referências

- [RFC 8866](https://www.rfc-editor.org/rfc/rfc8866), SDP (substitui a RFC 4566)
- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), offer/answer: §6 (resposta), §8.2 (remover um stream), §8.4 (espera)
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551) §6, payload types estáticos
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [RFC 8839](https://www.rfc-editor.org/rfc/rfc8839), ICE no SDP
- [RFC 5763](https://www.rfc-editor.org/rfc/rfc5763) e [RFC 5764](https://www.rfc-editor.org/rfc/rfc5764), DTLS-SRTP
- [RFC 4568](https://www.rfc-editor.org/rfc/rfc4568), SDES (`a=crypto`)
