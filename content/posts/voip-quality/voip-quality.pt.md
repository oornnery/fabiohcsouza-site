---
title: Qualidade de chamada VoIP (E-model)
summary: Estima R e MOS de uma chamada a partir de atraso, jitter e perda.
cover_alt: "Uma função Python que converte R em MOS; R 93,2 dá 4,41."
---

## O que calcula

Com as estatísticas de rede de uma chamada, a ferramenta estima a qualidade conversacional: fator R, MOS e categoria de satisfação da G.109. Também diz qual degradação custa mais pontos, e converte MOS em R e de volta.

## Fórmulas

```
Ta      = atraso de rede + jitter × fator do buffer + atraso do codec e da pacotização
Id      = 0,024 × Ta + 0,11 × (Ta − 177,3) × H(Ta − 177,3)        H(x) = 1 para x > 0, senão 0
Ie-eff  = Ie + (95 − Ie) × Ppl / (Ppl / BurstR + Bpl)
R       = 93,2 − Id − Ie-eff
MOS     = 1                                             para R < 0
        = 4,5                                           para R > 100
        = 1 + 0,035 R + R (R − 60) (100 − R) × 7·10⁻⁶   nos outros casos
```

Na fórmula:

- Ppl: perda de pacotes em porcentagem
- BurstR: razão de rajada (1 para perda aleatória)
- Ie: fator de degradação do equipamento do codec
- Bpl: fator de robustez a perda do codec

## Categorias da G.109

Por faixa de R:

- 90 a 100: muito satisfeito
- 80 a 90: satisfeito
- 70 a 80: alguns usuários insatisfeitos
- 60 a 70: muitos usuários insatisfeitos
- 50 a 60: quase todos os usuários insatisfeitos
- abaixo de 50: não recomendado

## Como eu uso

Para conferir um número, pego a perda, o jitter e o tempo de ida e volta que um softphone ou uma ferramenta de monitoramento informa. Coloco metade do RTT como atraso de um sentido e vejo se o MOS fica na mesma faixa do que ele mostra. Se ficar longe, o fabricante está contando algo que eu não conto, e vale descobrir o quê.

Também uso para ver a margem de um enlace: quantos milissegundos ou quantos por cento de perda levam uma chamada G.711 para baixo de R 80.

## Referências

- [ITU-T G.107, o E-model](https://www.itu.int/rec/T-REC-G.107), Anexo B para o MOS.
- [ITU-T G.109, categorias de qualidade de transmissão de voz](https://www.itu.int/rec/T-REC-G.109).
- [ITU-T G.113, degradações de transmissão por processamento de voz](https://www.itu.int/rec/T-REC-G.113), Apêndice I para Ie e Bpl.
- [ITU-T G.114, tempo de transmissão em um sentido](https://www.itu.int/rec/T-REC-G.114).
- [RFC 3611, relatórios estendidos do RTCP](https://www.rfc-editor.org/rfc/rfc3611).
