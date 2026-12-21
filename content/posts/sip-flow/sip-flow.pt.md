---
title: Fluxo de chamada SIP
summary: "Cole um trace SIP e veja o diagrama de escada, a tabela de mensagens e o que o diálogo mostra: resposta final, post-dial delay, ACK ausente, retransmissões."
---

Um trace SIP é mais fácil de ler como escada do que como um bloco de texto. Cole o que você capturou e a ferramenta desenha uma coluna por endpoint, uma seta por mensagem e anota o que consegue concluir. O texto de cada mensagem fica a um clique, e a tabela embaixo do diagrama tem a mesma informação para leitor de tela ou para colar num chamado.

## O que ela aceita

Várias mensagens em sequência, em qualquer destes formatos:

- sngrep: o texto salvo com `Save` (`F2`) ou copiado do fluxo da chamada, com linhas como `2026/12/21 10:00:01.123456 192.0.2.10:5060 -> 198.51.100.7:5060` antes de cada mensagem.
- ngrep: `U 192.0.2.10:5060 -> 198.51.100.7:5060 #1`, com ou sem timestamp.
- `sip set debug on` (chan_sip) e `pjsip set logger on` do Asterisk: as linhas `<--- SIP read from UDP:... --->` e `<--- Transmitting (NAT) to ... --->`, e a forma `<--- Received SIP request ... --->` do PJSIP. Essas linhas citam só um lado, então o outro aparece como este host.
- Mensagens soltas, com ou sem horário na frente da primeira linha. Sem endereços, o sentido é inferido.

De cada mensagem ele lê a request line ou status line, Call-ID, CSeq, as tags de From e To, o Via do topo (sent-by e branch), o Contact e o SDP: endereço de conexão, porta de áudio, direção e os primeiros codecs, que entram no rótulo da seta.

Para conseguir um trace: no sngrep, abra o diálogo e aperte `s` para salvar; no Asterisk, rode `sip set debug on` ou `pjsip set logger on` no CLI e copie a saída do console; com um pcap, abra no sngrep (`sngrep -I arquivo.pcap`) e salve de lá.

## Como ler a escada

O tempo corre de cima para baixo. Uma seta para a direita vai da coluna da esquerda para a da direita. A cor segue a classe da mensagem: azul para 1xx, verde para 2xx, âmbar para 3xx, vermelho para 4xx e acima, texto comum para requisições. Seta tracejada é retransmissão: mesmo método, branch e CSeq, ou mesmo código de resposta, CSeq e tag, vistos de novo. Embaixo de cada rótulo ficam a hora e o intervalo desde a mensagem anterior.

Quando o trace tem mais de um Call-ID, um seletor escolhe o diálogo. Num B2BUA como o Asterisk, as duas pernas de uma chamada têm Call-IDs diferentes, então você olha uma de cada vez.

Dá para digitar um nome para cada endpoint, como `proxy` ou `operadora`, e ele substitui o endereço no diagrama, na tabela e nos achados.

## O que os achados significam

**Resposta final.** A última resposta final ao primeiro INVITE. Um 401 ou 407 seguido de novo INVITE com credenciais é o desafio digest normal, não uma falha, e é descrito assim. Um 486 ou 603 é decisão do lado chamado; 408, 480 ou 503 costuma dizer que algo no caminho não respondeu.

**Post-dial delay.** Tempo do primeiro INVITE até o primeiro 180 ou 183: quanto o chamador espera antes de ouvir qualquer coisa. O tempo até o atendimento vai até o 200 OK. Os dois precisam de timestamps e incluem a ida e volta do desafio, quando houve.

**ACK depois do 200.** A transação do INVITE termina com o 200 OK, mas o diálogo só se completa quando o chamador manda o ACK, e o ACK de um 2xx é uma transação separada, enviada de ponta a ponta para o Contact ou pelo Route set. Se ele não chega, o UAS continua retransmitindo o 200 OK e desiste depois de 64 vezes o T1, ou seja, 32 segundos, e encerra o diálogo (RFC 3261, seção 13.3.1.4). É por isso que uma chamada que toca, é atendida e cai com uns 32 segundos quase sempre é um ACK que não passou: Contact com endereço privado atrás de NAT, Record-Route ausente, firewall que só conhece o caminho da sinalização. O achado diz que o ACK não está no trace, o que também pode significar que ele passou por um caminho que você não capturou.

**BYE e CANCEL.** O CANCEL vem do chamador antes do atendimento. O BYE vem de quem desliga depois, e o achado diz se foi o lado do chamador ou do chamado, para você saber quem encerrou.

**Re-INVITE.** Um INVITE com tag no To pertence a um diálogo existente. Quando o SDP é `sendonly`, `inactive` ou tem o endereço `0.0.0.0`, é um hold; o próximo com `sendrecv` é o resume. Um re-INVITE sem SDP pede para o outro lado fazer a oferta.

**Retransmissões.** O SIP sobre UDP reenvia uma requisição em T1, 2 T1, 4 T1 (500 ms, 1 s, 2 s por padrão) até receber resposta. INVITE repetido quer dizer que a primeira cópia ou a resposta se perdeu, ou que o outro lado está lento. 200 OK repetido quer dizer que falta o ACK.

Transação e diálogo são coisas diferentes aqui: a transação é uma requisição com suas respostas (um INVITE e seu 200, um BYE e seu 200); o diálogo é a chamada inteira, identificada pelo Call-ID mais as duas tags. A tabela lista as transações em ordem de tempo, e o seletor de Call-ID separa os diálogos.

## Limites

- Não analisa RTP. Lê o SDP e não diz nada sobre se o áudio passou.
- Um trace sem endereços tem o sentido inferido a partir do Via do topo e da request URI. É um bom palpite para um cliente e um proxy simples, e erra quando o proxy reescreve o Via. As setas inferidas ficam em itálico e os achados avisam.
- Traces TCP e TLS sem as linhas de cabeçalho não têm origem e destino, então também são inferidos. Uma mensagem dividida em vários segmentos TCP num dump de texto não é remontada.
- Só as primeiras 1500 mensagens são desenhadas.
- Tudo roda no seu navegador. O trace não é enviado, guardado nem colocado na URL.

## Referências

- RFC 3261, SIP: seção 17 (transações), seção 13 (diálogos INVITE, o ACK em 13.2.2.4 e 13.3.1.4), seção 22 (autenticação digest).
- RFC 3665, exemplos de fluxo básico de chamada SIP.
- sngrep: https://github.com/irontec/sngrep
