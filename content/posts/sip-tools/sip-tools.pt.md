---
title: Ferramentas SIP
summary: Ferramentas e guias de diagnóstico para SIP, VoIP e redes.
---

Começo pela rede, faço uma chamada de teste e leio a captura antes de estimar a qualidade ou reproduzir a falha. O que você digita nas ferramentas interativas fica no seu navegador.

## O caminho que sigo

1. [Confiro a rede](./network-diagnostics): DNS, rota, porta, TLS, NAT e MTU.
2. [Faço uma chamada de teste no Sonare](./sonare-call-quality) ou num [cliente de linha de comando](./sip-cli-clients). Anoto o horário e o Call-ID.
3. [Abro a captura](./sip-capture), ou o [log do servidor](./pbx-sip-logs), e sigo a sinalização até a resposta final.
4. [Confiro o SDP](./sdp-inspector) e comparo o RTP nos dois sentidos.
5. [Repito o teste com SIPp](./sipp-scenarios) para ver se a mudança resolveu.

## Por sintoma

- Não registra: [registro e autenticação](./sip-registration), [digest](./digest-calculator), [TLS](./sip-tls-srtp).
- Chamada recusada: [códigos de resposta](./sip-response-codes), [negociação de codec](./codec-negotiation), [caller ID](./caller-id-headers).
- Sem áudio, áudio num sentido ou chamada que cai: [NAT e áudio unilateral](./nat-one-way-audio), [timers](./sip-timers).
- Áudio ruim: [RTCP](./rtcp-reports), [MOS](./voip-quality), [codecs](./codec-calculator).
- URA não ouve tecla: [DTMF na captura](./dtmf-analysis), [tabela de DTMF](./dtmf-events).
- Espera, transferência ou toque: [hold, transferência e early media](./hold-transfer-early-media).

## Ferramentas

- SIP: [URI](./sip-uri-parser), [mensagem](./sip-message-parser), [SDP](./sdp-inspector), [fluxo de chamada](./sip-flow), [códigos](./sip-response-codes), [digest](./digest-calculator), [timers](./sip-timers).
- Números e rotas: [plano de discagem](./dialplan-tester), [E.164](./e164-normalizer).
- Dimensionamento: [banda](./voip-bandwidth), [codecs](./codec-calculator), [Erlang B](./erlang-b), [MOS](./voip-quality).
- Rede: [sub-redes](./subnet-calculator), [conversor de IP](./ip-converter).
