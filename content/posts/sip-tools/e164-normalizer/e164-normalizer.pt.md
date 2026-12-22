---
title: Normalizador de números E.164
summary: Transforma um número discado no Brasil em E.164.
cover_alt: "Número de celular brasileiro no formato nacional e em E.164."
---

## O que faz

Você cola um número do jeito que se disca no Brasil e recebe a forma E.164, a forma nacional e se ele parece celular ou fixo. Roda no navegador.

## O que confere

- `0` e o código de operadora de dois dígitos, o `0` inicial e o prefixo internacional `00`
- Celular: 9 dígitos começando com 9; fixo: 8 dígitos começando com 2 a 5
- DDD faltando e número curto ou longo demais (E.164 tem no máximo 15 dígitos)
- 0300, 0800, 4004 e parecidos, que ficam na forma nacional
- Número de outro país, com `+` ou `00`: só limpa e confere o tamanho

Um exemplo, com DDD 11:

```
0 15 11 91234-5678  →  +5511912345678  (11) 91234-5678  celular
```

## Como eu uso

Quando um tronco ou um header SIP pede E.164 e a lista que eu tenho mistura formatos, eu confiro os números estranhos aqui antes de escrever a regra no PBX.

## Referências

- [ITU-T E.164, o plano de numeração internacional](https://www.itu.int/rec/T-REC-E.164)
- [RFC 3966](https://www.rfc-editor.org/rfc/rfc3966), o URI `tel`
- [Anatel, numeração](https://www.gov.br/anatel/pt-br/regulado/numeracao)
