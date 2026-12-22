---
title: "RTCP: de onde vêm jitter, perda e RTT"
summary: Os campos do receiver report e do RTCP-XR que viram os números de qualidade de um softphone.
cover_alt: "Leitura de perda e jitter num relatório RTCP para um sentido."
---

O softphone pode medir jitter e perda no fluxo que recebe. Com RTCP, as pontas trocam estatísticas de recepção e podem medir RTT. Cada lado conta o que recebeu e manda um relatório para o outro, a cada poucos segundos. Quando o número parece errado, leio o relatório na captura.

## Onde ele trafega

Por padrão, na porta seguinte à do RTP. O SDP pode indicar outra porta com `a=rtcp` ou negociar a mesma porta com `a=rtcp-mux`. No Wireshark o filtro é `rtcp`.

| Pacote | Tipo | O que leva |
| --- | --- | --- |
| Sender Report (SR) | 200 | Quanto o lado enviou, e o relógio dele |
| Receiver Report (RR) | 201 | Como ele recebeu o stream do outro lado |
| SDES | 202 | O CNAME que identifica a origem |
| BYE | 203 | Fim do stream |
| XR | 207 | Métricas estendidas, quando negociadas |

## O receiver report

| Campo | Como leio |
| --- | --- |
| Fraction lost | Perda desde o último relatório, em 1/256. `13` é 13 ÷ 256 = 5 %. |
| Cumulative lost | Pacotes perdidos desde o começo. |
| Interarrival jitter | Em unidades do clock RTP. A 8000 Hz, `160` é 160 ÷ 8000 = 20 ms. |
| LSR e DLSR | A hora do último SR recebido e quanto tempo passou até este relatório sair. |

O relatório fala do que o lado recebeu. A perda no RR que B manda descreve o caminho de A para B.

## As contas

```text
jitter = jitter + (|D| − jitter) ÷ 16      D = diferença entre o espaçamento na chegada e no envio
RTT    = hora de chegada do RR − LSR − DLSR
```

O RTT só existe quando os dois lados mandam RTCP. LSR e DLSR vêm em unidades de 1/65536 de segundo.

## Quando o número não aparece

- RTT zerado ou em branco: o RTCP do outro lado não chega. O firewall liberou a porta par do RTP e não a ímpar, ou o gateway não envia RTCP.
- Jitter alto num lado só: olho o caminho naquele sentido, com captura perto de quem recebe.
- Perda no relatório e nenhuma na captura: a captura foi feita antes do ponto onde o pacote se perde.

## RTCP-XR

Com `a=rtcp-xr:voip-metrics` no SDP, o XR leva um bloco com perda, descarte no jitter buffer, densidade de rajada, atraso de ida e volta, fator R e MOS já calculados pelo aparelho. Alguns telefones mandam o mesmo resumo num PUBLISH com `application/vq-rtcpxr` no fim da chamada.

Levo perda e jitter daquele sentido à [calculadora de MOS](./voip-quality). Para o atraso, prefiro uma medição de ida. Uso RTT ÷ 2 apenas como aproximação quando o caminho parece simétrico.

## Referências

- [RFC 3550](https://www.rfc-editor.org/rfc/rfc3550) §6.4 (os relatórios) e apêndice A.8 (o jitter)
- [RFC 3605](https://www.rfc-editor.org/rfc/rfc3605), porta RTCP no SDP
- [RFC 5761](https://www.rfc-editor.org/rfc/rfc5761), `rtcp-mux`
- [RFC 3611](https://www.rfc-editor.org/rfc/rfc3611), RTCP-XR
- [RFC 6035](https://www.rfc-editor.org/rfc/rfc6035), o relatório de qualidade por SIP
