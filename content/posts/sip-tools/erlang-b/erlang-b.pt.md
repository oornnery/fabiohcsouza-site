---
title: Calculadora Erlang B
summary: Carga oferecida, probabilidade de bloqueio e troncos para um bloqueio alvo.
cover_alt: "Dez Erlangs oferecidos a 18 canais, com cerca de 0,71 por cento de bloqueio."
---

## O que calcula

A carga oferecida em erlangs a partir das chamadas na hora de maior movimento, a probabilidade de bloqueio com uma quantidade de troncos e quantos troncos atendem um bloqueio alvo.

## Fórmulas

```
A     = chamadas por hora × duração média (s) / 3600
B(0)  = 1
B(n)  = A × B(n−1) / (n + A × B(n−1))

200 chamadas/h × 180 s / 3600 = 10 erlangs
B(10 erlangs, 17 troncos) = 1,29 %
B(10 erlangs, 18 troncos) = 0,71 %   → 18 troncos para 1 %
```

O Erlang B supõe chamadas chegando ao acaso e sem fila: a chamada bloqueada é perdida.

## Como eu uso

Pego no CDR as chamadas e a duração média da hora mais cheia. Defino o bloqueio alvo e comparo o resultado com os canais que o tronco tem.

## Referências

- [ITU-T E.501, estimativa do tráfego oferecido na rede](https://www.itu.int/rec/T-REC-E.501).
- [ITU-T E.520, número de circuitos em operação automática](https://www.itu.int/rec/T-REC-E.520).
