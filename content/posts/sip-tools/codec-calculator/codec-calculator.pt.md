---
title: Comparação de codecs VoIP
summary: Os codecs VoIP mais comuns lado a lado, com a banda de cada um.
cover_alt: "Um dicionário Python com os kbit/s de G.711, G.722 e G.729 com 20 ms, no nível IP e com a camada 2."
---

## O que mostra

Uma tabela com um codec por linha. Você escolhe o tempo de pacote e vê a banda de cada um, no nível IP e com camada 2.

Cada linha tem ainda payload type RTP, sample rate, clock RTP, bitrate, tamanho do frame, bytes de payload, pacotes por segundo e o teto de MOS que o E-model dá ao codec.

## Fórmulas

```
payload (bytes)     = frames inteiros × bytes por frame      (Opus: taxa × tempo de pacote ÷ 8)
pacotes por segundo = 1000 ÷ tempo de pacote (ms)
taxa IP (kbit/s)    = (payload + 12 RTP + 8 UDP + 20 ou 40 IP) × 8 × pacotes por segundo ÷ 1000
taxa com camada 2   = (o mesmo + 18 Ethernet, ou 22 com 802.1Q) × 8 × pacotes por segundo ÷ 1000
teto de MOS         = MOS(93,2 − Ie), pela fórmula da G.107, sem atraso e sem perda
```

- G.711 com 20 ms: 160 bytes, 50 pacotes por segundo, 80 kbit/s no nível IP e 87,2 kbit/s em Ethernet.
- G.729 com 20 ms: 20 bytes, 24 e 31,2 kbit/s.

## Como eu uso

Quando uma operadora ou um cliente pergunta qual codec cabe num enlace, coloco os candidatos com o mesmo tempo de pacote e a mesma pilha de cabeçalhos. Aí comparo o que importa, que muitas vezes são os pacotes por segundo e a taxa na camada 2, não a taxa do codec.

Também deixo aberta para lembrar quais payload types estáticos existem quando leio um SDP.

## Referências

- [RFC 3551, perfil RTP para áudio e vídeo](https://www.rfc-editor.org/rfc/rfc3551), tabelas 1 e 4, seções 4.5.2 e 4.5.8.
- [RFC 3952, formato de payload do iLBC](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 6716, Opus](https://www.rfc-editor.org/rfc/rfc6716) e [RFC 7587, o formato de payload RTP](https://www.rfc-editor.org/rfc/rfc7587).
- [ITU-T G.107, o E-model](https://www.itu.int/rec/T-REC-G.107).
- [ITU-T G.113, degradações de transmissão por processamento de voz](https://www.itu.int/rec/T-REC-G.113), Apêndice I.
