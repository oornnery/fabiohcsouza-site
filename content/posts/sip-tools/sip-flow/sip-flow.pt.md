---
title: Fluxo de chamada SIP
summary: Cole um trace SIP e veja o ladder da chamada.
cover_alt: "O ladder em texto de uma chamada por um proxy: INVITE, 100, 180, 200, ACK, RTP e BYE."
---

Um trace SIP é mais fácil de ler como ladder do que como bloco de texto. Cole o que você capturou. A ferramenta desenha uma coluna por endpoint e uma seta por mensagem, e anota o que consegue concluir. O texto de cada mensagem fica a um clique. A tabela embaixo do diagrama tem a mesma informação, para leitor de tela ou para colar num chamado.

## O que ela aceita

Várias mensagens em sequência, em qualquer destes formatos:

- sngrep: o texto salvo com `Save` (`F2`) ou copiado do fluxo da chamada, com linhas como `2026/12/21 10:00:01.123456 192.0.2.10:5060 -> 198.51.100.7:5060` antes de cada mensagem.
- ngrep: `U 192.0.2.10:5060 -> 198.51.100.7:5060 #1`, com ou sem timestamp.
- `sip set debug on` (chan_sip) e `pjsip set logger on` do Asterisk: as linhas `<--- SIP read from UDP:... --->` e `<--- Transmitting (NAT) to ... --->`, e a forma `<--- Received SIP request ... --->` do PJSIP. Essas linhas citam só um lado, então o outro aparece como este host.
- Mensagens soltas, com ou sem horário na frente da primeira linha. Sem endereços, o sentido é inferido.

Também abre um arquivo `.pcap` ou `.pcapng` direto, sem passar pelo sngrep. O arquivo é lido no navegador e vira o mesmo texto, que fica na caixa para você editar. SIP sobre TLS não aparece, porque está cifrado.

## Exemplo

```text
2026/12/21 10:00:01.000000 192.0.2.10:5060 -> 198.51.100.20:5060
INVITE sip:1002@pbx.lab.example SIP/2.0
Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK1
From: <sip:1001@pbx.lab.example>;tag=a1
To: <sip:1002@pbx.lab.example>
Call-ID: lab-call-01@lab.example
CSeq: 1 INVITE

2026/12/21 10:00:01.500000 192.0.2.10:5060 -> 198.51.100.20:5060
INVITE sip:1002@pbx.lab.example SIP/2.0
Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK1
From: <sip:1001@pbx.lab.example>;tag=a1
To: <sip:1002@pbx.lab.example>
Call-ID: lab-call-01@lab.example
CSeq: 1 INVITE

2026/12/21 10:00:01.620000 198.51.100.20:5060 -> 192.0.2.10:5060
SIP/2.0 486 Busy Here
Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK1
From: <sip:1001@pbx.lab.example>;tag=a1
To: <sip:1002@pbx.lab.example>;tag=b2
Call-ID: lab-call-01@lab.example
CSeq: 1 INVITE
```

Saem três setas: o INVITE, o mesmo INVITE tracejado 500 ms depois e o 486 em vermelho. Os achados dizem que a resposta final foi 486 Busy Here e que o INVITE foi retransmitido uma vez, ou seja, a primeira cópia ficou sem resposta dentro do T1.

## Como ler o ladder

O tempo corre de cima para baixo. Uma seta para a direita vai da coluna da esquerda para a da direita. A cor segue a classe da mensagem: azul para 1xx, verde para 2xx, âmbar para 3xx, vermelho para 4xx e acima, e texto comum para requisições. Seta tracejada é retransmissão: o mesmo método, branch e CSeq, ou o mesmo código de resposta, CSeq e tag, vistos de novo. Embaixo de cada rótulo ficam a hora e o intervalo desde a mensagem anterior.

Quando o trace tem mais de um Call-ID, um seletor escolhe o diálogo. Num B2BUA como o Asterisk, as duas pernas de uma chamada têm Call-IDs diferentes. Então você olha uma de cada vez.

Dá para digitar um nome para cada endpoint, como `proxy` ou `operadora`. Ele substitui o endereço no diagrama, na tabela e nos achados.

## Referências

- RFC 3261, SIP: seção 17 (transações), seção 13 (diálogos INVITE, o ACK em 13.2.2.4 e 13.3.1.4), seção 22 (autenticação digest).
- RFC 3665, exemplos de fluxo básico de chamada SIP.
- sngrep: https://github.com/irontec/sngrep
