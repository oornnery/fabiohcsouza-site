---
title: Calculadora de banda VoIP
summary: Banda de N chamadas simultâneas, a partir do codec e do tempo de pacote.
cover_alt: "Um trecho em Python que calcula a banda de uma chamada G.711 com 20 ms: 80 kbit/s no nível IP e 87,2 com Ethernet."
---

## O que calcula

Quanta banda uma chamada VoIP ocupa, e quanto dá com N chamadas ao mesmo tempo. Você escolhe o codec e o tempo de pacote, e sai o tamanho do pacote em cada camada, os pacotes por segundo e os kbit/s, no nível IP e com a camada 2.

O número é de um sentido só. A volta gasta a mesma coisa.

## Fórmulas

```
payload (bytes)    = taxa do codec (kbit/s) × tempo de pacote (ms) ÷ 8
pacote (bytes)     = payload + 12 (RTP) + [tag SRTP] + 8 (UDP) + cabeçalho IP (20 ou 40) + [túnel]
frame (bytes)      = pacote + cabeçalhos da camada 2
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

## Cabeçalhos

- RTP 12 bytes, UDP 8, IPv4 20, IPv6 40
- SRTP soma a tag de autenticação: 10 bytes, ou 4 na de 32 bits
- Ethernet 18, 802.1Q mais 4, PPPoE mais 8, cada rótulo MPLS mais 4
- GRE 24 no IPv4 e 44 no IPv6; WireGuard 60 e 80
- RTCP soma 5 % da taxa de mídia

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
