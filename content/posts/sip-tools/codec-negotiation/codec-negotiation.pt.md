---
title: Negociação de codec, transcoding e T.38
summary: Como a oferta e a resposta escolhem o codec, quando o PABX transcodifica e como o fax muda a chamada para T.38.
cover_alt: "Oferta SDP com dois codecs e resposta que mantém PCMA."
---

O codec de uma chamada sai da comparação entre duas listas no SDP. Quando a chamada falha com 488, fica sem DTMF ou o fax não passa, a resposta está nessas listas.

## Oferta e resposta

```text
oferta:    m=audio 40000 RTP/AVP 8 0 18 101
resposta:  m=audio 52000 RTP/AVP 0 101
```

A resposta mantém os formatos que aceita da oferta. Aqui PCMU (0) é o codec de áudio e `telephone-event` (101) carrega os eventos. Se a resposta lista mais de um formato de áudio, confiro o payload type no próprio RTP para saber qual codec foi enviado. Colo os dois SDPs no [SDP Inspector](./sdp-inspector) para ver os nomes.

## O que quebra

- 488 Not Acceptable Here: nenhuma interseção. O caso comum é um tronco que só aceita G.711 e um aparelho configurado só com G.729 ou Opus.
- Payload type dinâmico (96 a 127) sem `rtpmap`, ou com o mesmo número valendo coisas diferentes em cada leg. Quem diz o que é o 101 ou o 111 é o `rtpmap` daquele SDP.
- `fmtp` incompatível: G.729 com `annexb=yes` de um lado e `no` do outro, ou `ptime` que o outro lado não aceita.
- Sem `telephone-event` na resposta: o DTMF cai para in-band, que não sobrevive em G.729. A URA para de ouvir tecla.
- Lado que responde um codec e envia outro. Aparece no Wireshark como payload type diferente do negociado.

## Transcoding

Um B2BUA negocia cada leg em separado. Se uma fecha em G.729 e a outra em G.711, ele converte o áudio. Isso gasta CPU por chamada e soma a degradação dos dois codecs, o que dá para ver na [comparação de codecs](./codec-calculator).

No Asterisk, a ordem do `allow` no endpoint define a preferência, e estes comandos mostram o que está acontecendo:

```bash
asterisk -rx 'core show channels verbose'
asterisk -rx 'core show translation'
```

Para evitar a conversão, deixo o mesmo codec em primeiro nas duas legs.

## Fax e T.38

O fax começa como uma chamada de voz em G.711. Quando o gateway detecta o tom do fax, manda um re-INVITE trocando o áudio por T.38:

```text
m=image 40002 udptl t38
a=T38FaxVersion:0
a=T38MaxBitRate:14400
a=T38FaxUdpEC:t38UDPRedundancy
```

O que confiro: quem mandou o re-INVITE e o que voltou. Com 488, o outro lado não tem T.38 e o fax segue em G.711, onde qualquer perda derruba a página. Para fax em G.711, os dois lados precisam de VAD desligado e do mesmo codec nas duas legs, sem transcoding.

## Referências

- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264), oferta e resposta
- [RFC 3551](https://www.rfc-editor.org/rfc/rfc3551), payload types estáticos
- [RFC 4733](https://www.rfc-editor.org/rfc/rfc4733), `telephone-event`
- [ITU-T T.38](https://www.itu.int/rec/T-REC-T.38), fax sobre IP
