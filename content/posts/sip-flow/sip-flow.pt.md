---
title: Fluxo de chamada SIP
summary: Cole um trace SIP e veja a escada da chamada.
cover_alt: "A escada em texto de uma chamada por um proxy: INVITE, 100, 180, 200, ACK, RTP e BYE."
---

Um trace SIP é mais fácil de ler como escada do que como bloco de texto. Cole o que você capturou. A ferramenta desenha uma coluna por endpoint e uma seta por mensagem, e anota o que consegue concluir. O texto de cada mensagem fica a um clique. A tabela embaixo do diagrama tem a mesma informação, para leitor de tela ou para colar num chamado.

## O que ela aceita

Várias mensagens em sequência, em qualquer destes formatos:

- sngrep: o texto salvo com `Save` (`F2`) ou copiado do fluxo da chamada, com linhas como `2026/12/21 10:00:01.123456 192.0.2.10:5060 -> 198.51.100.7:5060` antes de cada mensagem.
- ngrep: `U 192.0.2.10:5060 -> 198.51.100.7:5060 #1`, com ou sem timestamp.
- `sip set debug on` (chan_sip) e `pjsip set logger on` do Asterisk: as linhas `<--- SIP read from UDP:... --->` e `<--- Transmitting (NAT) to ... --->`, e a forma `<--- Received SIP request ... --->` do PJSIP. Essas linhas citam só um lado, então o outro aparece como este host.
- Mensagens soltas, com ou sem horário na frente da primeira linha. Sem endereços, o sentido é inferido.

De cada mensagem ele lê a request line ou a status line, Call-ID, CSeq, as tags de From e To, o Via do topo (sent-by e branch), o Contact e o SDP: endereço de conexão, porta de áudio, direção e os primeiros codecs. Os codecs entram no rótulo da seta.

Para conseguir um trace: no sngrep, abra o diálogo e aperte `s` para salvar. No Asterisk, rode `sip set debug on` ou `pjsip set logger on` no CLI e copie a saída do console. Com um pcap, abra no sngrep (`sngrep -I arquivo.pcap`) e salve de lá.

## Como ler a escada

O tempo corre de cima para baixo. Uma seta para a direita vai da coluna da esquerda para a da direita. A cor segue a classe da mensagem: azul para 1xx, verde para 2xx, âmbar para 3xx, vermelho para 4xx e acima, e texto comum para requisições. Seta tracejada é retransmissão: o mesmo método, branch e CSeq, ou o mesmo código de resposta, CSeq e tag, vistos de novo. Embaixo de cada rótulo ficam a hora e o intervalo desde a mensagem anterior.

Quando o trace tem mais de um Call-ID, um seletor escolhe o diálogo. Num B2BUA como o Asterisk, as duas pernas de uma chamada têm Call-IDs diferentes. Então você olha uma de cada vez.

Dá para digitar um nome para cada endpoint, como `proxy` ou `operadora`. Ele substitui o endereço no diagrama, na tabela e nos achados.

## O que os achados significam

**Resposta final.** A última resposta final ao primeiro INVITE. Um 401 ou 407 seguido de um novo INVITE com credenciais é o desafio digest normal, não uma falha, e é descrito assim. Um 486 ou 603 é decisão do lado chamado. Um 408, 480 ou 503 costuma dizer que algo no caminho não respondeu.

**Post-dial delay.** Tempo do primeiro INVITE até o primeiro 180 ou 183: quanto o chamador espera antes de ouvir qualquer coisa. O tempo até o atendimento vai até o 200 OK. Os dois precisam de timestamps. Eles incluem a ida e volta do desafio, quando houve.

**ACK depois do 200.** A transação do INVITE termina com o 200 OK. Mas o diálogo só se completa quando o chamador manda o ACK. O ACK de um 2xx é uma transação separada, enviada de ponta a ponta para o Contact ou pelo Route set. Se ele não chega, o UAS continua retransmitindo o 200 OK e desiste depois de 64 vezes o T1, ou seja, 32 segundos. Aí encerra o diálogo (RFC 3261, seção 13.3.1.4). Por isso, uma chamada que toca, é atendida e cai com uns 32 segundos quase sempre é um ACK que não passou. Pode ser um Contact com endereço privado atrás de NAT, um Record-Route ausente ou um firewall que só conhece o caminho da sinalização. O achado diz que o ACK não está no trace. Isso também pode significar que ele passou por um caminho que você não capturou.

**BYE e CANCEL.** O CANCEL vem do chamador antes do atendimento. O BYE vem de quem desliga depois. O achado diz se foi o lado do chamador ou o do chamado, para você saber quem encerrou.

**Re-INVITE.** Um INVITE com tag no To pertence a um diálogo existente. Quando o SDP é `sendonly`, `inactive` ou tem o endereço `0.0.0.0`, é um hold. O próximo com `sendrecv` é o resume. Um re-INVITE sem SDP pede ao outro lado que faça a oferta.

**Retransmissões.** O SIP sobre UDP reenvia uma requisição em T1, 2 T1 e 4 T1 (500 ms, 1 s e 2 s por padrão), até receber resposta. INVITE repetido quer dizer que a primeira cópia ou a resposta se perdeu, ou que o outro lado está lento. 200 OK repetido quer dizer que falta o ACK.

Transação e diálogo são coisas diferentes aqui. A transação é uma requisição com as suas respostas (um INVITE e o seu 200, um BYE e o seu 200). O diálogo é a chamada inteira, identificada pelo Call-ID mais as duas tags. A tabela lista as transações em ordem de tempo, e o seletor de Call-ID separa os diálogos.

## Limites

- Não analisa RTP. Lê o SDP e não diz nada sobre se o áudio passou.
- Um trace sem endereços tem o sentido inferido a partir do Via do topo e da request URI. É um bom palpite para um cliente e um proxy simples. Erra quando o proxy reescreve o Via. As setas inferidas ficam em itálico, e os achados avisam.
- Traces TCP e TLS sem as linhas de cabeçalho não têm origem nem destino, então também são inferidos. Uma mensagem dividida em vários segmentos TCP num dump de texto não é remontada.
- Só as primeiras 1500 mensagens são desenhadas.
- Tudo roda no seu navegador. O trace não é enviado, não é guardado e não vai para a URL.

## Referências

- RFC 3261, SIP: seção 17 (transações), seção 13 (diálogos INVITE, o ACK em 13.2.2.4 e 13.3.1.4), seção 22 (autenticação digest).
- RFC 3665, exemplos de fluxo básico de chamada SIP.
- sngrep: https://github.com/irontec/sngrep
