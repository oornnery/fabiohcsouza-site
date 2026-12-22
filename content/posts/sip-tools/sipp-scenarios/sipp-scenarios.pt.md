---
title: Cenários SIPp
summary: Oito cenários SIPp, com o comando de cada um.
cover_alt: "Dois comandos sipp: um atende na porta 5070, o outro faz uma chamada para 1002."
---

O SIPp executa uma chamada SIP a partir de um arquivo XML. Estes são os cenários com que começo quando testo um PBX, um SBC ou um tronco: uma chamada, o lado que atende, um keepalive, autenticação, DTMF e um teste de carga. O gerador acima reescreve a linha de comando e o XML do cenário escolhido. Ele roda no navegador, e o XML só é baixado se você apertar o botão.

## Instalação

### Debian

```bash
sudo apt update
sudo apt install sip-tester
sipp -v
```

### Arch Linux

No Arch, instalo o [`sipp` do AUR](https://aur.archlinux.org/packages/sipp) com o `paru`.

```bash
paru -S sipp
sipp -v
```

## Antes de rodar

Para testar um cenário numa máquina só, eu subo o lado que atende num terminal e o que liga em outro. Os dois usam a porta 5060 por padrão, então eu dou portas diferentes:

```bash
sipp -sf uas.xml -i 127.0.0.1 -p 5070
sipp -sf uac.xml -s 1002 -i 127.0.0.1 -p 5071 -m 1 127.0.0.1:5070
```

## Escolher o cenário pelo sintoma

Seleciono o cenário acima, baixo o XML e rodo o comando que o gerador mostra. Começo com uma chamada para uma ponta de laboratório e guardo o trace SIP para comparar o resultado depois de mudar uma configuração.

| Cenário | O que procuro |
| --- | --- |
| UAC, chamada básica | INVITE, resposta final, ACK e BYE. Comparo o tempo de estabelecimento entre execuções. |
| UAS, atende chamadas | Os dois lados completam o diálogo e o BYE recebe resposta. Esse cenário não envia áudio por padrão. |
| OPTIONS | O destino responde ao OPTIONS. Isso confirma o alcance da sinalização. Para testar rota de chamada e mídia, faço uma chamada. |
| REGISTER com digest | Espero um desafio seguido de um registro bem-sucedido com credenciais de teste. |
| INVITE com 407 | Confiro a nova tentativa com autenticação e se o proxy deixa a chamada seguir. |
| DTMF em RTP | Confiro se o destino reconhece o evento. Os arquivos PCAP e os tipos de payload precisam bater com o SDP do cenário. |
| DTMF em SIP INFO | Acompanho o INFO, a resposta e o registro do dígito na URA. |
| Carga com CSV | Confiro se a falha só aparece com várias chamadas. Começo com uma taxa controlada no laboratório. |

No cenário de DTMF em RTP, uso as capturas de exemplo do SIPp, `pcap/g711a.pcap` e `pcap/dtmf_2833_1.pcap`. Rodo em um diretório onde esses caminhos relativos existem e uso uma versão do SIPp com reprodução de PCAP. O [guia de DTMF](./dtmf-analysis) mostra os eventos que procuro no Wireshark.

## Ler o comando gerado

- `-m` limita o total de chamadas. Uso `-m 1` para reproduzir uma vez.
- `-r` é a quantidade de chamadas por período. `-rp` define esse período em milissegundos.
- `-l` limita as chamadas simultâneas. Confiro esse valor junto da taxa e da duração.
- `-trace_err` registra erros do cenário. Adiciono `-trace_msg` a um teste curto quando preciso das mensagens completas.

No cenário com CSV, a primeira linha define como o SIPp lê o arquivo. O XML usa `[field0]` para o chamador e `[field1]` para o destino nas linhas do arquivo passado com `-inf`.

```text users.csv
SEQUENTIAL
1001;1002
1003;1004
```

## Referências

- Documentação do SIPp: https://sipp.readthedocs.io/
- Código e arquivos pcap do SIPp: https://github.com/SIPp/sipp
- RFC 3261, SIP, seção 22 para autenticação digest e seção 17 para transações
- RFC 4733, payload RTP para dígitos DTMF (telephone-event)
- RFC 3665, exemplos de fluxo básico de chamada SIP
