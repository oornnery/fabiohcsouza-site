---
title: Calculadora de banda VoIP
summary: Banda de N chamadas simultâneas, a partir do codec e do tempo de pacote.
cover_alt: "Um trecho em Python que calcula a banda de uma chamada G.711 com 20 ms: 80 kbit/s no nível IP e 87,2 com Ethernet."
---

## O que calcula

Quanta banda uma chamada VoIP ocupa, e quanto dá com N chamadas ao mesmo tempo. Você escolhe o codec e o tempo de pacote, e sai o tamanho do pacote em cada camada, os pacotes por segundo e os kbit/s, no nível IP e com a camada 2.

O número é de um sentido só. A volta gasta a mesma coisa.

A conta aparece embaixo do resultado com os seus valores, então dá para conferir na mão.

## Fórmulas

```
payload (bytes)    = taxa do codec (kbit/s) × tempo de pacote (ms) ÷ 8
pacote (bytes)     = payload + 12 (RTP) + [tag SRTP] + 8 (UDP) + cabeçalho IP (20 ou 40) + [túnel]
quadro (bytes)     = pacote + cabeçalhos da camada 2
pacotes por segundo = 1000 ÷ tempo de pacote (ms)
taxa (kbit/s)      = bytes × 8 × pacotes por segundo ÷ 1000 × atividade × fator RTCP
total              = taxa por chamada × número de chamadas
```

Um exemplo com G.711, 20 ms, IPv4 e Ethernet:

- payload: 64 × 20 ÷ 8 = 160 bytes
- pacote: 160 + 12 + 8 + 20 = 200 bytes
- 50 pacotes por segundo
- no nível IP: 200 × 8 × 50 = 80 kbit/s
- com os 18 bytes do Ethernet: (200 + 18) × 8 × 50 = 87,2 kbit/s

Com 100 chamadas são 8,72 Mbit/s por sentido.

Codec manda quadro inteiro, então nem todo tempo de pacote vale para todo codec:

- G.729: qualquer múltiplo de 10 ms
- GSM-FR: múltiplos de 20 ms, 33 bytes por quadro
- iLBC de 20 ms: 20, 40 e 60 ms, 38 bytes por quadro
- iLBC de 30 ms: 30 e 60 ms, 50 bytes por quadro

O Opus não tem quadro fixo. Para ele eu uso taxa × tempo de pacote ÷ 8 e arredondo para bytes. Na rede o pacote Opus varia de tamanho, e o byte de TOC já está dentro desse valor.

## Cabeçalhos e opções

- RTP tem 12 bytes, UDP 8, IPv4 20 e IPv6 40. Sem opções IP, sem lista CSRC e sem extensão RTP.
- SRTP não muda o payload, só soma a tag de autenticação: 10 bytes na de 80 bits (HMAC-SHA1, o padrão) ou 4 na de 32 bits (RFC 3711). O MKI, que é opcional, fica fora.
- Ethernet são 14 bytes de cabeçalho e 4 de FCS, 18 no total. 802.1Q soma 4, PPPoE soma 8 e cada rótulo MPLS soma 4. Preâmbulo e intervalo entre quadros são mais 20 bytes e só contam se você quer a taxa no fio. O quadro mínimo de 64 bytes do Ethernet nunca se aplica a esses tamanhos de pacote.
- GRE são 4 bytes mais um cabeçalho IP externo: 24 no IPv4 e 44 no IPv6.
- WireGuard é o cabeçalho IP externo, 8 bytes de UDP e 32 do cabeçalho e da tag dele: 60 no IPv4 e 80 no IPv6. Ele ainda completa os dados até um múltiplo de 16 bytes, e isso eu não conto.
- IPsec ESP em modo túnel é estimativa. Considerei AES-CBC com HMAC-SHA1-96: cabeçalho IP externo, 8 bytes de SPI e número de sequência, IV de 16, padding até fechar o bloco de 16, 2 bytes de tamanho do padding e próximo cabeçalho, e ICV de 12. O cabeçalho externo usa a mesma versão de IP do interno. Com NAT traversal são mais 8 bytes de UDP, e com outra cifra os números mudam.
- RTCP, se ligado, soma 5 % da taxa de mídia. É a fatia que a RFC 3550 recomenda na seção 6.2. Na rede depende do intervalo dos relatórios e de quantos participantes tem.
- Supressão de silêncio vem desligada. Ligada, a taxa é multiplicada pela porcentagem do tempo em que você diz que tem voz. É estimativa: muda com o codec, com quem fala e com o envio ou não dos descritores de silêncio. Os 60 % que vêm preenchidos são um chute meu, não medi.

## O que fica de fora

Ruído de conforto, FEC e redundância (RED, FEC em banda do Opus), compressão de cabeçalho (cRTP), extensões RTP, retransmissões, a sinalização SIP e o resto do tráfego do enlace. A ferramenta dá a média. Jitter e rajada pedem folga em cima dela, e isso ela não calcula.

## Como eu uso

Para dimensionar um tronco ou um uplink, eu fixo o codec e o tempo de pacote que a operadora aceita, escolho a camada que bate com o que é vendido ou medido e somo uma margem para sinalização e outros tráfegos.

Antes de comparar dois números eu confiro de que camada cada um é: o provedor pode contar no nível IP e o meu switch na camada 2. Com o enlace perto de saturar, ligo o preâmbulo e o intervalo para ver a taxa no fio.

Dá para usar ao contrário também. Com os contadores da interface e o número de chamadas ativas, os kbit/s por chamada mostram se o tráfego bate com o codec esperado. Se não bate, tem algo saindo com tempo de pacote maior, em IPv6 ou por um túnel que ninguém esperava.

## Referências

- [RFC 3550, RTP](https://www.rfc-editor.org/rfc/rfc3550), seção 5.1 para o cabeçalho e 6.2 para a banda do RTCP.
- [RFC 3551, perfil RTP para áudio e vídeo](https://www.rfc-editor.org/rfc/rfc3551), seção 4.5 para os codecs.
- [RFC 3711, SRTP](https://www.rfc-editor.org/rfc/rfc3711), a tag de autenticação.
- [RFC 3952, formato de payload do iLBC](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 7587, formato de payload do Opus](https://www.rfc-editor.org/rfc/rfc7587).
- [RFC 4303, IPsec ESP](https://www.rfc-editor.org/rfc/rfc4303).
- [RFC 2784, GRE](https://www.rfc-editor.org/rfc/rfc2784).
