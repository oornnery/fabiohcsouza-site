---
title: Hold, transferência e early media no trace
summary: Como cada um aparece na sinalização e onde costuma falhar.
cover_alt: "Três exemplos de sinalização: mídia antecipada, espera e transferência."
---

Os três mudam uma chamada que já existe, ou que ainda não foi atendida. No trace aparecem como re-INVITE, REFER e 183. Sabendo o desenho normal de cada um, fica fácil ver onde quebrou.

## Hold

Quem põe em espera manda um re-INVITE com a direção trocada no SDP:

```text
INVITE (re-INVITE)     a=sendonly
200 OK                 a=recvonly
ACK
```

Aparelho antigo usa `c=IN IP4 0.0.0.0` no lugar do `a=sendonly`. Para retomar, vem outro re-INVITE com `a=sendrecv`. A música de espera é RTP enviado por quem pôs em hold.

Quando o áudio não volta depois da retomada, leio o segundo re-INVITE. O comum é ele ter recebido 488, porque o SDP veio com outro codec, ou 491, porque os dois lados mandaram re-INVITE ao mesmo tempo.

## Transferência

A transferência cega é um REFER:

```text
REFER        Refer-To: <sip:1003@pbx.lab.example>
202 Accepted
NOTIFY       Content-Type: message/sipfrag    SIP/2.0 100 Trying
NOTIFY       Content-Type: message/sipfrag    SIP/2.0 200 OK
BYE
```

O corpo de cada NOTIFY é o andamento da nova chamada. Um `SIP/2.0 486 Busy Here` ali quer dizer que o destino da transferência recusou.

Na transferência assistida, o `Refer-To` leva um `Replaces` com o Call-ID e as tags da chamada de consulta. O destino recebe um INVITE com o header `Replaces` e troca uma chamada pela outra. Um 481 nesse INVITE quer dizer que a chamada a substituir já não existe.

Um B2BUA como o Asterisk costuma tratar o REFER ele mesmo. A outra leg só vê um re-INVITE.

## Early media

É o áudio antes do atendimento: o ringback da operadora ou a gravação de número inexistente.

```text
INVITE
183 Session Progress   com SDP
(RTP do destino para quem ligou)
200 OK
```

Um 180 sem SDP manda o telefone gerar o toque local. Um 183 com SDP manda tocar o RTP que chegar.

O que falha:

- Silêncio até atender: veio 183 com SDP, o telefone parou de gerar o toque e o RTP não chegou. É o mesmo problema de [NAT e firewall](./nat-one-way-audio), só que antes do 200 OK.
- Chamada que cai no meio do toque: o 183 veio com `Require: 100rel` e `RSeq`. Quem ligou precisa responder com PRACK. Sem o PRACK, o 183 é retransmitido e o destino desiste.

## Referências

- [RFC 3264](https://www.rfc-editor.org/rfc/rfc3264) §8.4, espera
- [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), REFER, [RFC 3891](https://www.rfc-editor.org/rfc/rfc3891), Replaces, e [RFC 5589](https://www.rfc-editor.org/rfc/rfc5589), transferência
- [RFC 3262](https://www.rfc-editor.org/rfc/rfc3262), PRACK, e [RFC 3960](https://www.rfc-editor.org/rfc/rfc3960), early media
