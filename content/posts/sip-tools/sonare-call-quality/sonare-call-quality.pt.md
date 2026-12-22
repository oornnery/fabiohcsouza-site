---
title: Como confiro uma chamada no Sonare
summary: Faça uma chamada de teste e compare o ladder SIP, o relatório RTP e as ferramentas de diagnóstico do Sonare.
cover_alt: Histórico de chamadas do Sonare com métricas de qualidade RTP e o ladder SIP aberto.
---

Uso o Sonare para fazer uma chamada de teste e ver quais mensagens e qual mídia chegaram ao softphone. O histórico reúne o ladder SIP, os logs e o relatório RTP da mesma chamada.

## Instalação no Debian e no Arch

Começo pelo AppImage do Linux em [Sonare Releases](https://github.com/oornnery/sonare/releases) quando a versão disponibiliza um. Para rodar a partir do código, uso Python 3.14 e uv nas duas distribuições.

```bash
git clone https://github.com/oornnery/sonare.git
cd sonare
uv sync --python 3.14
uv run sonare
```

## O que confiro antes de discar

Em **Ferramentas**, envio OPTIONS para minha ponta de laboratório, inspeciono a URI, a mensagem SIP e o SDP, e consulto códigos de resposta. Uso DNS para conferir A, AAAA e SRV e o testador de plano de discagem para ver como um número é transformado. Nas **Calculadoras**, estimo a banda por codec e a quantidade de canais com Erlang B.

![Tela inicial do Sonare com contagem de chamadas, códigos SIP finais e resumo de MOS](assets/home.png "Uso a tela inicial para perceber mudanças nos resultados das chamadas e na qualidade antes de abrir uma chamada individual.")

## O que confiro depois de discar

Faço uma chamada entre duas contas de laboratório, falo dos dois lados, envio um dígito DTMF e desligo. Abro o **Histórico** e leio o ladder SIP e o relatório RTP. Anoto codec, jitter, perda, RTT e MOS junto do Call-ID. Para conferir o dígito, olho o modo DTMF da conta e **Logs → DTMF**.

O relatório é o que o softphone viu. Uso uma captura quando preciso comparar o que chegou a dois pontos diferentes ou ver como um [evento DTMF](./dtmf-analysis) passou pela rede. Comparo o Call-ID no mesmo trecho SIP e os destinos da mídia no SDP.

## Repetir o mesmo teste

Em **Scripts** posso rodar etapas como ligar, aguardar, enviar DTMF e checar a qualidade. Mantenho o destino e as etapas quando comparo uma mudança na rede ou na conta.

![Tela de scripts do Sonare com exemplos de medição, monitoramento e URA](assets/scripts.png "Uso um script quando quero repetir a mesma chamada e o teste de URA.")

## Referências

- [Instalação do Sonare](https://github.com/oornnery/sonare/blob/main/docs/installation.md) e [guia de uso em português](https://github.com/oornnery/sonare/blob/main/docs/pt-BR/user-guide/README.md)
