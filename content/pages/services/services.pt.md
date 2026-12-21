---
title: Serviços
lead: "Pego trabalhos como freelancer em VoIP, PABX IP, redes, servidores e software, junto com meu trabalho de engenheiro de voz."
---

## Troubleshooting e consultoria VoIP

Chamada que não completa, que cai depois de 30 segundos, que toca sem áudio, que perde DTMF ou fica picotada. Eu acho
a causa na troca SIP e SDP e no fluxo RTP. Normalmente começo com uma captura de pacotes ou um export do sngrep de
uma chamada com falha, e os logs do PABX ou do SBC, se você tiver. Se você está escolhendo operadora, codec ou o jeito
de ligar seu PABX a uma operadora, também posso olhar o desenho antes de montar.

- análise de traces SIP e pcaps de chamadas com falha
- áudio de um lado só, NAT e problemas de mídia
- DTMF que não chega do outro lado
- qualidade de chamada: jitter, perda de pacotes, escolha de codec, banda

Trabalhos relacionados: [sipx](/projects/sipx).

## PABX IP e troncos SIP

Instalo e configuro PABX IP com Asterisk e Issabel: ramais, troncos, rotas de entrada e de saída. Também subo troncos
SIP entre o seu PABX e a operadora, ou resolvo aquele que registra mas não completa chamada. Num PABX que já existe,
começo com acesso a ele e uma lista do que deve acontecer com cada chamada.

Trabalhos relacionados: [automação de telefones Yealink](/projects/yealink-manager), [Sonare](/projects/sonare).

## Automação de testes de telefonia

Scripts que fazem e atendem chamadas, para testar um PABX, uma URA ou um tronco sem ninguém discando na mão. Escrevo
em Python, com as minhas bibliotecas SIP ou com cenários do SIPp, e eles podem rodar no CI contra um PABX de teste.
Me diga o que as chamadas devem fazer e o que conta como sucesso.

Trabalhos relacionados: [simple-phone](/projects/simple-phone), [sipx](/projects/sipx).

## Redes, Linux e infraestrutura

Monto e mantenho servidores Linux, faço deploy de aplicações com Docker e CI/CD, configuro firewalls e VPNs e trabalho
com BGP, VLANs e roteamento. No monitoramento, monto painéis no Grafana ou no Zabbix e alertas que disparam quando um
serviço para. Começo com acesso SSH, ou com uma descrição da rede e do que precisa rodar nela.

- instalação e hardening de servidores Linux
- stacks de Docker Compose e deploys pelo GitHub Actions
- monitoramento, alertas e logs

Trabalhos relacionados: [self-hosted](/projects/self-hosted), [icmpx](/projects/icmpx),
[este site](/projects/fabiohcsouza).

## Desenvolvimento de software

Python e TypeScript: APIs, integração entre sistemas que não conversam, CLIs que automatizam uma tarefa manual,
sistemas internos, aplicativos desktop e sites. Começo pelo repositório, se já existir, ou por como o trabalho é feito
hoje e onde ele emperra.

- integração com APIs REST e SOAP
- CLIs que operam um portal web por você
- ferramentas internas com FastAPI
- aplicativos desktop em Python
- sites em Astro e Cloudflare

Trabalhos relacionados: [um sistema de chamados](/projects/abr-system), [ponto](/projects/ponto),
[Store POS](/projects/store-pos), [Ardor](/projects/ardor), [tuitela](/projects/tuitela),
[Grade Livre](/projects/grade-livre), [o site de uma cliente](/projects/lohanapaz).

## Telefonia e IA

Construo agentes de LLM com RAG e servidores MCP, e escrevo software de telefonia. O
[simple-phone](/projects/simple-phone) fala numa chamada com o Piper e transcreve com o Whisper, e é por aí que começa
um agente de voz ou um teste que escuta uma URA. Se você quer um agente na sua linha ou ferramentas que leiam os dados
das suas chamadas, me conte como são as chamadas e o que o agente deveria fazer.

## Como eu trabalho

Trabalho remoto, de São Paulo, em português ou inglês. Use o formulário abaixo: conte qual é o sistema, o que está
dando errado ou o que você quer construir, e desde quando.
