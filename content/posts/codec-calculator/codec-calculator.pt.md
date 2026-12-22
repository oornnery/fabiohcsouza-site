---
title: Comparação de codecs VoIP
summary: Os codecs VoIP mais comuns lado a lado, com a banda de cada um.
cover_alt: "Um dicionário Python com os kbit/s de G.711, G.722 e G.729 com 20 ms, no nível IP e com a camada 2."
---

## O que mostra

Uma tabela com um codec por linha. Você escolhe o tempo de pacote e vê a banda de cada um, no nível IP e com camada 2.

Cada linha tem ainda payload type RTP, taxa de amostragem, clock RTP, taxa de bits, tamanho do quadro, bytes de payload, pacotes por segundo e o teto de MOS que o E-model dá ao codec.

A tabela vem montada do servidor com 20 ms, IPv4 e Ethernet, então dá para ler sem JavaScript. Os controles recalculam tudo.

## Fórmulas

```
payload (bytes)     = quadros inteiros × bytes por quadro      (Opus: taxa × tempo de pacote ÷ 8)
pacotes por segundo = 1000 ÷ tempo de pacote (ms)
taxa IP (kbit/s)    = (payload + 12 RTP + 8 UDP + 20 ou 40 IP) × 8 × pacotes por segundo ÷ 1000
taxa com camada 2   = (o mesmo + 18 Ethernet, ou 22 com 802.1Q) × 8 × pacotes por segundo ÷ 1000
teto de MOS         = MOS(93,2 − Ie), pela fórmula da G.107, sem atraso e sem perda
```

- G.711 com 20 ms: 160 bytes, 50 pacotes por segundo, 80 kbit/s no nível IP e 87,2 kbit/s em Ethernet.
- G.729 com 20 ms: 20 bytes, 24 e 31,2 kbit/s.

## Lendo as colunas

- Payload type: os números estáticos vêm da tabela 4 da RFC 3551 (PCMU 0, GSM 3, PCMA 8, G.722 9, G.729 18). Opus, iLBC e G.726 não têm número estático utilizável e usam um dinâmico, negociado no SDP.
- O G.722 amostra a 16 kHz, mas o clock RTP é 8000 Hz. Esse valor foi atribuído por engano na RFC 1890, e a RFC 3551 seção 4.5.2 manteve por compatibilidade. O timestamp anda 8000 por segundo, não 16000.
- O Opus usa sempre clock RTP de 48000 Hz, seja qual for a largura de banda do áudio (RFC 7587). O tamanho de payload aqui é estimativa para taxa constante.
- Codec só aceita tempo de pacote que seja um número inteiro de quadros. Traço quer dizer que o tempo escolhido não é um deles.
- G.729: as patentes expiraram em 2017. O Ie da tabela é o do G.729A com VAD.

## Teto de MOS

É a melhor nota que uma chamada com aquele codec consegue: R = 93,2 − Ie, sem atraso, sem perda e com o resto da G.107 no padrão. O MOS sai do R pela fórmula do Anexo B da G.107.

Só uso Ie que consegui ler no Apêndice I da ITU-T G.113:

- 0 para o G.711
- 11 para o G.729A com VAD

Nos outros a célula mostra traço, porque não quero copiar um número que não sei rastrear. Codec de banda larga (G.722, Opus) fica fora do E-model de banda estreita da G.107 e pede o modelo de banda larga da G.107.1.

## O que fica de fora

Tudo que depende da configuração do codificador:

- complexidade, largura de banda e VBR do Opus
- negociação do modo do iLBC
- anexos do G.729
- ruído de conforto

AMR e AMR-WB não estão na lista. O formato de payload tem cabeçalho e modos que mudam o tamanho do pacote, e não quis mostrar um número que não consigo conferir. Licenciamento só aparece no G.729.

## Como eu uso

Quando uma operadora ou um cliente pergunta qual codec cabe num enlace, coloco os candidatos com o mesmo tempo de pacote e a mesma pilha de cabeçalhos. Aí comparo o que importa, que muitas vezes são os pacotes por segundo e a taxa na camada 2, não a taxa do codec.

Também deixo aberta para lembrar quais payload types estáticos existem quando leio um SDP.

## Referências

- [RFC 3551, perfil RTP para áudio e vídeo](https://www.rfc-editor.org/rfc/rfc3551), tabelas 1 e 4, seções 4.5.2 e 4.5.8.
- [RFC 3952, formato de payload do iLBC](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 6716, Opus](https://www.rfc-editor.org/rfc/rfc6716) e [RFC 7587, o formato de payload RTP](https://www.rfc-editor.org/rfc/rfc7587).
- [ITU-T G.107, o E-model](https://www.itu.int/rec/T-REC-G.107).
- [ITU-T G.113, degradações de transmissão por processamento de voz](https://www.itu.int/rec/T-REC-G.113), Apêndice I.
