---
title: Qualidade de chamada VoIP (E-model)
summary: Estima R e MOS de uma chamada a partir de atraso, jitter e perda.
cover_alt: "Uma função Python que converte R em MOS; R 93,2 dá 4,41."
---

## O que calcula

Com as estatísticas de rede de uma chamada, a ferramenta estima a qualidade conversacional: fator R, MOS e categoria de satisfação da G.109. Também diz qual degradação custa mais pontos, e converte MOS em R e de volta.

É estimativa de planejamento. Ela não analisa áudio, então não é PESQ nem POLQA, que comparam um sinal de referência com o degradado. Só os termos do E-model abaixo entram no modelo.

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

R = 93,2 é o que a G.107 dá com todos os outros parâmetros no padrão. Então as outras degradações (volume, ruído, eco, sidetone) ficam no padrão e o fator de vantagem em zero.

R e MOS são exatos para as fórmulas acima:

- R = 93,2 dá 4,41
- R = 80 dá 4,02
- R = 50 dá 2,58

A conversão de MOS para R inverte a fórmula numericamente. O polinômio cai um pouco abaixo de 1 para R entre 0 e cerca de 6,5, e nessa faixa eu limito em 1.

## Categorias da G.109

Por faixa de R:

- 90 a 100: muito satisfeito
- 80 a 90: satisfeito
- 70 a 80: alguns usuários insatisfeitos
- 60 a 70: muitos usuários insatisfeitos
- 50 a 60: quase todos os usuários insatisfeitos
- abaixo de 50: não recomendado

## Valores dos codecs

Ie e Bpl vêm do Apêndice I da ITU-T G.113:

| Codec | Ie | Bpl |
| --- | --- | --- |
| G.711 sem ocultação de perda | 0 | 4,3 |
| G.711 com ocultação de perda | 0 | 25,1 |
| G.729A com VAD | 11 | 19 |
| G.723.1 6,3 kbit/s | 15 | 16,1 |

São os valores que consegui conferir. GSM-FR, G.726, iLBC e os codecs de banda larga ficaram de fora: não consegui ler a tabela da norma para eles, e prefiro deixar um codec de fora a chutar os números. Os campos Ie e Bpl são editáveis. Digitar neles seleciona "personalizado", então vale um valor de outra fonte ou do datasheet de um fabricante.

## Premissas

- O buffer de jitter guarda o jitter vezes um fator, 2 por padrão, e esse tempo conta como atraso. Buffer de verdade costuma ser adaptativo, e o tamanho depende da implementação.
- O atraso do codec e da pacotização é o tempo de pacote mais o look-ahead do codec: 20 ms no G.711, 25 ms no G.729A, 37,5 ms no G.723.1. Placa de som, sistema operacional e o tempo de partida do buffer de jitter eu não conto.
- A perda é contada depois do buffer de jitter. Pacote atrasado que o buffer descarta conta como perdido.
- A fórmula do Id é a forma simplificada comum da degradação por atraso, não os termos completos Idte, Idle e Idd da G.107.

## O que fica de fora

- eco
- índices de volume
- ruído de fundo
- tandem de codecs (transcodificação)
- fator de vantagem
- perda em rajada, a não ser que você informe o BurstR

Codecs de banda larga pedem o modelo da ITU-T G.107.1 e não são cobertos.

## Sobre os avisos de atraso

Para o atraso de boca a ouvido em um sentido, a ITU-T G.114 diz:

- até 150 ms: recomendado para a maioria das aplicações
- entre 150 e 400 ms: aceitável se quem planeja conhece o efeito em algumas aplicações
- acima de 400 ms: não aceitável para planejamento geral de rede

O aviso desta página aparece quando o Ta passa desses limites.

## O MOS do softphone e do RTCP XR

O MOS que um softphone ou um SBC mostra costuma ser um resultado de E-model como este, calculado com a perda, o jitter e o atraso que o endpoint mediu. Ninguém ouviu a chamada.

O RTCP XR (RFC 3611, bloco VoIP metrics) leva o fator R de 0 a 100. Os campos MOS-LQ e MOS-CQ vão como MOS vezes 10: 41 quer dizer 4,1, e 127 quer dizer não disponível.

Dois fabricantes podem mostrar números diferentes para a mesma chamada, porque usam tabelas de Ie, modelos de buffer e premissas de atraso diferentes. Eu comparo o MOS de um mesmo produto ao longo do tempo, não entre produtos.

## Como eu uso

Para conferir um número, pego a perda, o jitter e o tempo de ida e volta que um softphone ou uma ferramenta de monitoramento informa. Coloco metade do RTT como atraso de um sentido e vejo se o MOS fica na mesma faixa do que ele mostra. Se ficar longe, o fabricante está contando algo que eu não conto, e vale descobrir o quê.

Também uso para ver a margem de um enlace: quantos milissegundos ou quantos por cento de perda levam uma chamada G.711 para baixo de R 80.

## Referências

- [ITU-T G.107, o E-model](https://www.itu.int/rec/T-REC-G.107), Anexo B para o MOS.
- [ITU-T G.109, categorias de qualidade de transmissão de voz](https://www.itu.int/rec/T-REC-G.109).
- [ITU-T G.113, degradações de transmissão por processamento de voz](https://www.itu.int/rec/T-REC-G.113), Apêndice I para Ie e Bpl.
- [ITU-T G.114, tempo de transmissão em um sentido](https://www.itu.int/rec/T-REC-G.114).
- [RFC 3611, relatórios estendidos do RTCP](https://www.rfc-editor.org/rfc/rfc3611).
