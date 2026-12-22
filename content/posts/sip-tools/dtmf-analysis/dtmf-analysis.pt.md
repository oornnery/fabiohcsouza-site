---
title: Como rastreio um dígito DTMF
summary: Confira se o dígito passou como evento RTP, SIP INFO ou áudio.
cover_alt: Wireshark com seis pacotes RTP para o dígito DTMF 5.
---

Quando uma URA ignora uma tecla, começo conferindo como o dígito foi enviado. Aperto uma tecla numa chamada de laboratório, anoto o horário e olho as duas legs se houver um PABX ou SBC no caminho.

A tabela acima mostra as duas frequências de cada tecla e o código do evento. Para converter a duração em milissegundos, multiplico as unidades por 1000 e divido pelo clock negociado.

## Eventos RTP

Procuro `telephone-event` no SDP negociado. Nesta chamada, `a=rtpmap:101 telephone-event/8000` associa o payload type 101 ao `telephone-event` com clock de 8000 Hz. Leio o número no SDP da leg que estou analisando, porque o payload type é dinâmico e muda de uma leg para outra.

## Achar o dígito no fluxo da chamada

No Wireshark, limpo o filtro que deixava só SIP, abro **Telephony → VoIP Calls**, seleciono a chamada e clico em **Flow Sequence**. Nesta captura, a linha `RTP (telephone-event) DTMF Five 5` aparece aos 0,700 s, depois do ACK e antes do BYE. A seta vai da porta 40000 à 40002. Uso o horário e o sentido para achar o pacote na lista. Se o gráfico mostra só sinalização, confiro se a captura pegou RTP naquele sentido e o SDP que mapeia o payload.

![Flow Sequence do Wireshark com o dígito DTMF 5 em RTP entre ACK e BYE](assets/wireshark-flow-sequence.png "A linha aos 0,700 s mostra o dígito, o sentido e as portas.")

## Ler os campos do evento RTP

Aplico `rtpevent.event_id == 5`, abro o header RTP e expando **RFC 2833 RTP Event** nos detalhes do pacote. É nesse bloco do Wireshark que leio os campos do evento.

| Campo | O que mostra nesta captura |
| --- | --- |
| Event ID | `5` é o dígito 5. Nos eventos DTMF padronizados, 0–9 são os dígitos, 10 é `*` e 11 é `#`. |
| Marcador RTP | Está ligado no primeiro pacote deste exemplo e marca o início do evento. |
| Número de sequência | Vai de 110 a 115. Uso para procurar pacotes faltando, sem confundir a sequência com a quantidade de teclas. |
| Timestamp RTP | Fica em 11600. Indica quando o evento começou no relógio RTP do fluxo. |
| Event Duration | Cresce de 160 até 640 unidades. A 8000 Hz, 640 ÷ 8000 dá 80 ms. |
| End of Event | Está ligado nos três últimos pacotes. Eles repetem a duração final, então conto só uma tecla. |
| Volume | `10` representa −10 dBm0 para o evento. É o nível informado no pacote. |
| Reserved | Está zerado, como esperado. É um bit reservado e não informa nada sobre a tecla. |

![Wireshark mostrando o evento 5, a marca de fim e a duração 640](assets/rtp-event-end.png "Um dos pacotes finais mostra o evento 5, End of Event ligado e a duração final de 640 unidades.")

O dígito passou como evento RTP neste exemplo. Confirmo a tecla pelos campos mesmo que não ouça um tom ao reproduzir o fluxo de voz. Para diagnosticar o áudio, uso o [RTP Player e a análise do fluxo](./sip-capture) e comparo as medições com a [estimativa de MOS](./voip-quality).

## SIP INFO e áudio in-band

Para SIP INFO começo com `sip.CSeq.method == "INFO"` e leio o corpo da requisição. O formato mais comum é este:

```text
INFO sip:1002@198.51.100.20 SIP/2.0
CSeq: 3 INFO
Content-Type: application/dtmf-relay
Content-Length: 24

Signal=5
Duration=160
```

Comparo o INFO e sua resposta nas duas legs. Um `200 OK` ao INFO confirma que a requisição SIP foi aceita. Depois olho o log da URA para ver se ela usou o dígito.

No DTMF in-band, sigo o áudio decodificado no sentido e horário certos. Os tons fazem parte do áudio. Codecs de voz de taxa baixa podem deformar o par de frequências, por isso confiro se as duas pontas usam o mesmo modo de DTMF. No [Sonare](./sonare-call-quality) consigo escolher o modo de DTMF por conta e acompanhar os eventos locais em **Logs → DTMF**.

## Referências

- [RFC 4733, `telephone-event` em RTP](https://www.rfc-editor.org/rfc/rfc4733)
- [Campos de filtro dos eventos RTP no Wireshark](https://www.wireshark.org/docs/dfref/r/rtpevent.html)
- [ITU-T Q.23](https://www.itu.int/rec/T-REC-Q.23)
