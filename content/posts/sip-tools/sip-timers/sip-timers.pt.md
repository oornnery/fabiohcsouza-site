---
title: Calculadora de timers SIP
summary: Tempos de retransmissão e timers da RFC 3261 a partir de T1, T2, T4 e do transporte.
cover_alt: "Tempos acumulados das primeiras retransmissões UDP do REGISTER com T1 de 500 ms."
---

## O que calcula

Quando um INVITE e um request não INVITE são retransmitidos em UDP, quando a transação desiste e o valor dos timers A, B, D, E, F, G, H, I, J e K.

## Fórmulas

```
Timer A, E, G = T1, depois dobra   (E e G param de crescer em T2)
Timer B, F, H = 64 × T1
Timer D       ≥ 32 s em UDP
Timer J       = 64 × T1 em UDP
Timer I, K    = T4 em UDP
D, I, J, K    = 0 em transporte confiável

T1 = 500 ms: Timer B = 64 × 500 ms = 32 s
INVITE retransmitido em 0,5, 1,5, 3,5, 7,5, 15,5 e 31,5 s
```

## Como eu uso

Em uma captura com INVITE repetido, comparo o tempo entre as cópias com esta tabela. Se o intervalo dobra a partir de T1, quem enviou não está recebendo resposta, e eu procuro onde o pacote ou a resposta se perde.

## Referências

- [RFC 3261, seção 17 e Tabela 4](https://www.rfc-editor.org/rfc/rfc3261#section-17).
