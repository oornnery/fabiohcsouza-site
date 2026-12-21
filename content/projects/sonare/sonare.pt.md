---
title: Sonare
summary: Softphone SIP desktop em Python que roda várias contas e chamadas ao mesmo tempo e guarda, de cada chamada, a escada SIP e um relatório de RTP.
cover_alt: A página de histórico do Sonare com uma chamada encerrada aberta, codec, MOS, jitter e perda numa linha, e a escada SIP da chamada, do INVITE ao ACK. Uma chamada local de teste entre duas contas de exemplo.
gallery:
  - image: assets/home-dark.png
    alt: A página inicial no tema escuro, com as chamadas do dia, MOS médio, jitter e perda, os modos de chamada, as duas contas de teste e as chamadas recentes.
  - image: assets/rtp-report.png
    alt: O relatório de RTP da mesma chamada, com pacotes recebidos e enviados, perda, jitter, MOS estimado e RTT, e um gráfico de cada um ao longo dos 14 segundos de mídia.
  - image: assets/script-editor.png
    alt: O editor de scripts com o modelo Validate MOS aberto, um fluxo de passos do gatilho até número, chamada, espera, verificação de qualidade e desligar, e a lista de tipos de passo à esquerda.
  - image: assets/dashboard.png
    alt: O dashboard com contadores de contas e chamadas, a taxa de sucesso, o tempo médio para atender, um gráfico em anel dos códigos SIP finais e o MOS por dia.
  - image: assets/accounts.png
    alt: A página de contas com duas contas locais de teste, Desk 1001 e Desk 1002, ambas prontas em UDP, cada uma com um botão de teste e uma chave.
---

O Sonare é um softphone SIP para desktop: faz e atende chamadas em várias contas ao mesmo tempo e, de cada chamada,
guarda a sinalização e os números da mídia para eu ler depois o que aconteceu. A janela é feita com o
[Ardor](/projects/ardor) e a engine SIP é o [simple-phone](/projects/simple-phone), que traz o PJSIP compilado. Está
na versão 0.0.12.

## Chamadas e contas

As contas são de três tipos: com registro, por IP (para tronco SIP que autentica pelo endereço) e local. Várias rodam
juntas, cada uma com o seu estado, dial plan, regras de discagem, cabeçalhos extras com variáveis, limite de chamadas
e um keep alive por OPTIONS que mostra a latência. Também dá para ligar direto para um IP ou uma URI, sem conta, como
`1002@10.0.0.5`.

Na chamada tem atender, recusar (486 ou 480), desligar, espera, mudo, DTMF (RFC 4733, SIP INFO ou in-band, escolhido
por conta), early media, gravação em WAV, transferência cega e conferência local, com várias chamadas ao mesmo tempo.
Um telefone flutuante (Ctrl+D) fica sobre qualquer página com o teclado e os contatos, o Ctrl+R repete a última
ligação e a paleta de comandos (Ctrl+K) também liga para o número ou a URI SIP digitada nela. `sonare sip:1002@pbx`
abre o app com o destino no discador, sem discar.

## Lendo uma chamada

O histórico fica em SQLite. Ao escolher uma chamada abrem, ao vivo ou depois que ela termina:

- a escada SIP, com cada mensagem crua, por cabeçalho e SDP, e a diferença entre mensagens, além do PDD e de quem
  encerrou
- o relatório de RTP por sentido: pacotes, perda, jitter, MOS e codecs, com gráficos
- o log daquela chamada

O lado de envio do relatório de RTP depende do RTCP do outro lado. Valor que não foi medido aparece como travessão,
nunca como zero. A escada mostra só o que a engine viu: SIP, sem linhas de RTP ou DTMF. As exportações da escada, das
mensagens e do relatório ocultam Authorization e Proxy-Authorization, mas ainda levam números, endereços e Call-IDs.

A página inicial tem um cartão de qualidade das últimas 24 horas e dos últimos 7 dias. A página de Logs filtra por
erros, SIP, RTP e DTMF e sugere uma causa provável para cada erro.

## Scripts de teste

Um script é um fluxo de passos editado em cartões: são 26 tipos de passo e 10 modelos. Ele começa na mão, por
intervalo, por cron, numa chamada recebida, numa mudança de registro ou depois de outro script, numa corrente de até
cinco. Pode pedir entradas na hora de rodar. Termina com um resumo por número e um CSV, e cada execução tem no máximo
100 chamadas. As únicas integrações para fora são um passo de notificação e um passo de webhook assinado com
HMAC-SHA256.

## Ferramentas e contatos

A página de ferramentas manda um OPTIONS avulso, inspeciona URIs, SDP e mensagens SIP inteiras, testa o dial plan,
consulta DNS A, AAAA e SRV com teste de TCP e lista os códigos de resposta SIP. Os contatos importam de vCard e de CSV
do Google ou do Outlook, mostram BLF por SUBSCRIBE (livre ou ocupado) e trocam SIP MESSAGE com estado de entrega.

## Como é construído

O `telephony/engine.py` é o único módulo que importa o simple-phone. A engine roda o loop asyncio numa thread própria
e põe os eventos numa fila; a thread de eventos do Ardor esvazia essa fila a cada 100 ms e atualiza o estado. Usei um
timer em vez de uma tarefa em background porque uma tarefa que nunca termina trava o `Tester` do Ardor, que é com o
que os testes dirigem o app. Algumas escolhas vieram do jeito do PJSIP. Uma conta âncora, sem registro, é dona do
endpoint, porque a primeira conta no simple-phone derruba tudo se o REGISTER dela falhar. O estado do registro vem só
de eventos finais, já que o PJSUA responde sozinho aos 401 e 407. Um evento atrasado nunca reabre uma chamada que já
terminou.

As senhas vão para o cofre do sistema operacional, ou ficam só na memória até fechar o app. Nunca vão para o banco,
para os logs nem para uma exportação. Não há telemetria. O transporte padrão é UDP sem criptografia; TLS e SRTP se
ligam por conta.

## Limites

Tudo foi testado só no Linux. Uma chamada real entre duas contas locais foi conferida na janela, mas registro num
registrar de verdade, áudio real passando por um PABX, NAT e presença ou caixa postal vindas de um servidor ainda não
foram verificados. O registro por TLS foi testado, mas não uma chamada completa com SRTP contra um PABX de verdade. A transferência assistida está implementada, mas não foi conferida com três pessoas de verdade.
Transporte, STUN, IP público e user agent valem para a engine inteira, e mudar qualquer um reinicia a engine. Não
tem exportação de PCAP nem instalador. A licença é GPL-2.0-or-later, a mesma do simple-phone, que embute o PJSIP.
