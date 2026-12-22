---
title: Eventos DTMF (RFC 4733)
summary: Frequências e códigos de evento das teclas DTMF, e duração do evento em ms.
---

## O que mostra

As 16 teclas DTMF com as duas frequências e os códigos de evento da RFC 4733. Converte a duração do evento entre unidades de timestamp RTP e milissegundos, e o campo volume em dBm0.

## Fórmulas

```
duração (ms)  = duração (unidades de timestamp) × 1000 / clock rate
nível (dBm0)  = −volume

800 unidades × 1000 / 8000 Hz = 100 ms
volume 10 = −10 dBm0
```

## Como eu uso

Na captura, abro os pacotes telephone-event e leio o evento, a duração e o volume. Olho a duração do último pacote, com o bit E marcado, para saber quanto tempo a tecla durou.

## Referências

- [RFC 4733, payload RTP para dígitos DTMF](https://www.rfc-editor.org/rfc/rfc4733).
- [ITU-T Q.23, características dos telefones de teclas](https://www.itu.int/rec/T-REC-Q.23).
