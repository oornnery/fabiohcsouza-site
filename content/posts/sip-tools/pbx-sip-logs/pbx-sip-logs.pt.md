---
title: Onde leio o SIP no Asterisk, FreeSWITCH e Kamailio
summary: Os comandos que ligam o trace SIP em cada servidor, e o Homer para quando são vários.
cover_alt: "Uma captura curta no Asterisk, correlacionada pelo Call-ID."
---

Quando não posso capturar pacotes, ou a sinalização está em TLS, leio o SIP no log do próprio servidor. Cada um tem um comando para isso.

## Asterisk

```bash
asterisk -rvvv
```

```text
pjsip set logger on
pjsip set logger host 198.51.100.20
core set verbose 5
core show channels verbose
pjsip show endpoint 1001
rtp set debug on
```

O `pjsip set logger host` limita o trace a um endereço, o que ajuda num servidor com tráfego. O histórico fica em `/var/log/asterisk/full`, e procuro pelo Call-ID:

```bash
grep -n 'lab-call-01@lab.example' /var/log/asterisk/full
```

O Asterisk é um B2BUA: cada leg tem o seu Call-ID. Acho a segunda pelo horário e pelo número discado.

## FreeSWITCH

```bash
fs_cli
```

```text
sofia global siptrace on
sofia loglevel all 9
sofia status profile internal reg
show channels
uuid_dump <uuid>
```

O log fica em `/var/log/freeswitch/freeswitch.log`. O `uuid_dump` mostra todas as variáveis de um canal, incluindo o codec e os endereços da mídia.

## Kamailio e OpenSIPS

```bash
kamcmd cfg.set_now_int core debug 3
kamctl ul show
kamcmd dlg.list
opensips-cli -x mi log_level 4
opensips-cli -x mi ul_dump
```

Um proxy não escreve o SIP no log por padrão. Com o nível de debug alto ele registra o caminho da mensagem pelo roteamento, e o `xlog` no script imprime o que eu pedir. Para ver as mensagens em si, uso o [sngrep](./sip-capture) no mesmo host.

## Homer, quando são vários servidores

Com SBC, proxy e PABX em máquinas diferentes, cada um manda uma cópia das mensagens por HEP para um servidor [Homer](https://github.com/sipcapture/homer). O Kamailio usa o módulo `siptrace`, o OpenSIPS o `proto_hep`, o Asterisk o `res_hep`, e o FreeSWITCH o `capture-server` do perfil Sofia. Num host sem suporte, o agente `heplify` captura na interface.

No Homer procuro por número, Call-ID ou horário e vejo o ladder da chamada atravessando todos os servidores.

## O que faço com o trace

Copio as mensagens da chamada e colo no [fluxo de chamada](./sip-flow), que aceita o formato do log do Asterisk e do sngrep. Para uma mensagem só, uso o [SIP Message Parser](./sip-message-parser).

## Referências

- [Asterisk, documentação do PJSIP](https://docs.asterisk.org/)
- [FreeSWITCH, mod_sofia](https://developer.signalwire.com/freeswitch/FreeSWITCH-Explained/Modules/mod_sofia_1048909/)
- [Kamailio, módulo siptrace](https://www.kamailio.org/docs/modules/stable/modules/siptrace.html)
- [Homer](https://github.com/sipcapture/homer) e [heplify](https://github.com/sipcapture/heplify)
