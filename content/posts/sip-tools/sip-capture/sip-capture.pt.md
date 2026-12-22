---
title: Como analiso uma captura SIP no sngrep e no Wireshark
summary: Acompanhe uma chamada SIP, filtre pelo Call-ID e compare o RTP nos dois sentidos.
cover_alt: sngrep com o diálogo SIP expandido e o INVITE com SDP.
---

Abro a mesma captura de laboratório nas duas ferramentas. No sngrep acompanho a sinalização. No Wireshark confiro os pacotes, o SDP e a mídia em cada sentido.

## Instalação

### Debian

```bash
sudo apt update
sudo apt install sngrep wireshark tshark termshark
```

### Arch Linux

```bash
sudo pacman -S wireshark-cli wireshark-qt termshark
paru -S sngrep
```

No Arch, o último comando usa o AUR e assume que o `paru` já está instalado. Abro arquivos de captura com meu usuário normal. Para capturar ao vivo, configuro a permissão do `dumpcap` da distribuição e deixo a interface gráfica fora do root.

## Acompanhar o diálogo no sngrep

```bash
sngrep -I sip-lab.pcap
```

Para capturar ao vivo, passo a interface e um filtro. O `-r` inclui o RTP e o `-O` grava tudo num arquivo que abro depois no Wireshark.

```bash
sudo sngrep -d eth0 -r -O sip-lab.pcap port 5060
```

Seleciono a chamada e pressiono Enter para abrir o ladder. F4 alterna para o modo expandido. Seleciono o INVITE para ler os identificadores do diálogo, os headers e o SDP ao lado das mensagens. Enter sobre uma mensagem abre o conteúdo bruto. F2 salva as chamadas selecionadas em pcap ou em texto, que é o formato que colo no [fluxo de chamada](./sip-flow).

Na captura, `100 Trying` e `180 Ringing` vêm antes do `200 OK` do INVITE. Quem ligou confirma com ACK e depois encerra com BYE. A resposta ao BYE tem o mesmo código da resposta ao INVITE, por isso confiro o método no `CSeq` antes de concluir o que ocorreu.

## Abrir os mesmos pacotes no Wireshark

![Wireshark com o INVITE selecionado e a seção SIP expandida](assets/wireshark-sip.png "O filtro mantém o diálogo na tela enquanto a seção SIP expandida mostra Call-ID e CSeq.")

Colo cada um destes filtros na barra de filtros de exibição. Os valores são os da captura de exemplo.

| Filtro de exibição | O que procuro |
| --- | --- |
| `sip.Call-ID == "lab-call-01@lab.example"` | A sinalização desse diálogo |
| `sip.Status-Code >= 400` | Respostas SIP de erro na captura |
| `sip.CSeq.method == "INVITE" && sdp` | Requisições e respostas de INVITE com SDP |
| `rtp.ssrc == 0x11223344` | Um fluxo RTP |
| `rtpevent` | Eventos telefônicos RTP que o Wireshark decodificou |

O filtro por Call-ID pega a sinalização SIP. Para selecionar também a mídia, abro **Telephony → VoIP Calls**, escolho a chamada e uso **Prepare Filter**. Em **Flow Sequence** vejo o ladder. Se o problema é áudio, limpo o filtro SIP e abro **Telephony → RTP → RTP Streams**.

![Wireshark mostrando os fluxos RTP da captura de laboratório](assets/wireshark-rtp.png "Cada sentido tem seu próprio SSRC e sua contagem de perda.")

## Comparar os dois sentidos do RTP

Uso **Find Reverse** para achar o fluxo de volta e **Analyze** para ver o que aconteceu em cada sentido.

| Campo no RTP Streams ou no Analyze | O que confiro |
| --- | --- |
| SSRC, origem e destino | Qual fluxo e trecho estou olhando. Comparo os endereços e as portas com o SDP. |
| Payload | O codec ou evento RTP que o Wireshark reconheceu. Para tipos dinâmicos, confiro o SDP. |
| Número de sequência e Lost | Lacunas no ponto da captura. No exemplo, faltam dois dos dez pacotes esperados no sentido de volta. |
| Delta | O intervalo entre a chegada de dois pacotes. Um intervalo grande pode indicar onde olhar mais de perto. |
| Jitter | A variação no tempo de trânsito estimada pelos horários de chegada e timestamps RTP. Comparo os dois sentidos antes de olhar só a média. |

Antes de atribuir a perda à rede, confiro de onde veio a captura. Um pacote pode ter chegado ao destino e faltado no arquivo se a própria captura descartou pacotes. Para áudio unilateral, comparo os endereços do SDP e os SSRCs nos dois pontos de captura.

## Ouvir o áudio e estimar a qualidade

Em **VoIP Calls**, seleciono a chamada e abro **Play Streams → Set playlist** para chegar ao **RTP Player**. Começo ouvindo um sentido por vez. Localizo o horário de um corte na forma de onda e comparo com a análise RTP. O player marca silêncio inserido, descartes por jitter, timestamps incorretos e pacotes fora de ordem. O player só toca codec que o Wireshark decodifica, como G.711. SRTP aparece como ruído.

![RTP Player com os dois sentidos e trechos de silêncio inserido no áudio sintético](assets/wireshark-rtp-player.png "As linhas abaixo da forma de onda identificam os fluxos por endereço, porta e SSRC.")

Levo o codec, a perda e o jitter daquele sentido à [calculadora de MOS](./voip-quality). Se tenho uma medição separada do atraso de um sentido, uso esse valor. Assim posso comparar a estimativa com o que ouvi.

## TShark no terminal

```bash
tshark -r sip-lab.pcap -Y sip -T fields \
  -e frame.time_relative -e ip.src -e ip.dst -e sip.Method -e sip.Status-Code -e sip.Call-ID
tshark -r sip-lab.pcap -q -z sip,stat
tshark -r sip-lab.pcap -q -z rtp,streams
```

O primeiro comando lista uma mensagem por linha, com horário, origem, destino, método ou código e Call-ID. É o que uso em script e para colar num chamado. O `sip,stat` conta requisições e respostas por tipo. O `rtp,streams` dá perda e jitter por SSRC, a mesma tabela do **RTP Streams**. Para navegar pelos pacotes sem interface gráfica, uso `termshark -r sip-lab.pcap`.

## SIP sobre TCP e TLS

Se a sinalização usa TCP, uso **Follow TCP Stream** para ler os bytes da conexão.

Com TLS a captura só mostra `Application Data`. Para ler o SIP, o Wireshark precisa das chaves da sessão: o cliente grava num arquivo (a variável `SSLKEYLOGFILE`, quando ele suporta) e eu aponto esse arquivo em **Preferences → Protocols → TLS → (Pre)-Master-Secret log filename**. A chave privada do servidor só serve em suites sem troca Diffie-Hellman, que quase ninguém usa mais. Quando não tenho as chaves, leio a sinalização no log do PABX ou do softphone.

Com a sinalização aberta, o SDP mostra como a mídia foi protegida. Em SDES a chave está na linha `a=crypto`. Em DTLS-SRTP ela não aparece na captura.

No [guia de DTMF](./dtmf-analysis), acompanho uma tecla dessa captura. No [guia de redes](./network-diagnostics), mostro como confiro DNS e rota antes de capturar.

## Referências

- [sngrep](https://github.com/irontec/sngrep)
- [Chamadas VoIP no Wireshark](https://www.wireshark.org/docs/wsug_html_chunked/ChTelVoipCalls.html) e [análise de RTP](https://www.wireshark.org/docs/wsug_html_chunked/ChTelRTP.html)
- [Pacotes Debian](https://packages.debian.org/trixie/sngrep) e [Wireshark no Arch](https://wiki.archlinux.org/title/Wireshark)
