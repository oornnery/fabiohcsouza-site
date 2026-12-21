---
title: simple-phone
summary: Telefone SIP de teste para o terminal e para testes em Python, com o PJSIP 2.18 compilado no wheel, trace SIP, métricas de RTP e MOS estimado por chamada.
cover_alt: Um exemplo em Python com o simple-phone, que liga para 1002, envia os dígitos DTMF 1234# e imprime o fluxo SIP da chamada e o MOS.
---

O simple-phone faz e atende chamadas SIP pelo terminal ou por código Python, e mostra o que aconteceu em cada uma:
todas as mensagens SIP, os contadores de RTP, os DTMF recebidos e um MOS estimado. A ideia é testar um PABX, um
tronco SIP ou uma rota num script ou num job de CI, em que a chamada precisa atender, ter áudio e sair com código
diferente de zero quando não tiver. O PJSIP 2.18 vem compilado dentro do wheel, então `pip install simple-phone`
basta no Linux x86_64, no Windows x64 e no macOS arm64.

## Pelo terminal

```bash
export SIP_PASSWORD=...
# Call, stay 30 s, hang up and print the report
simple-phone call 1002 --server pbx.example.com --user 1001 --duration 30
# Press keys 2 s after the answer (RFC 4733 DTMF)
simple-phone call 600 --server pbx.example.com --user 1001 --dtmf '1234#' --dtmf-delay 2
# Watch every SIP message and the RTP counters as they happen
simple-phone call 1002 --server pbx.example.com --user 1001 --trace --stats
# No account: dial a host directly, ping it with OPTIONS
simple-phone call 1002@192.0.2.10
simple-phone options pbx.example.com
```

O `call` só sai com 0 quando a chamada é atendida e a mídia passa; sai com 1 quando não tem mídia ou falha, e com 130
quando é interrompido. Com `--json` ele também grava o relatório, então a checagem de uma rota cabe numa linha:

```bash
simple-phone call 1002 --profile account.json --json report.json && echo "route ok"
```

O `answer` espera uma chamada e faz o mesmo do lado de quem recebe. Com `--media echo` num host, uma chamada só, feita
de outro host, cobre sinalização, áudio nos dois sentidos e DTMF: manda um WAV, grava o que volta, e o receptor
imprime os dígitos que recebeu.

```bash
simple-phone answer --server pbx.example.com --user 1002 --media echo --timeout 600
simple-phone call 1002 --server pbx --user 1001 --media wav --wav reference.wav \
  --record back.wav --dtmf '1234#'
```

Os outros comandos são `message` para SIP MESSAGE, `devices` para as placas de som, `amd` para passar um WAV gravado
pela detecção de secretária eletrônica, offline, e `doctor`, que confere versões, codecs, dispositivos de áudio, NAT
quando há servidores STUN configurados, REGISTER e um ping de OPTIONS.

## Pelo Python

O `AsyncPhone` é a API com asyncio; o `Phone` é a mesma API sem `await`, com o loop numa thread própria.

```python route_check.py
import asyncio
from simple_phone import AsyncPhone


async def main():
    async with AsyncPhone(server="pbx", user="1001", password="...") as phone:
        async with phone.call("1002") as call:
            await call.dtmf("1234#")
        print(call.trace.flow())  # ['INVITE', '100', '180', '200', 'ACK', 'BYE', '200']
        print(call.report.mos)


asyncio.run(main())
```

Num teste, a chamada pode esperar um evento e conferir os números:

```python
async with phone.call("1002") as call:
    event = await call.wait_for(Call.Stats, lambda e: e.stats.rx_packets >= 100)
    assert event.stats.rx_loss_percent < 1
assert call.report.mos >= 3.8
```

A API também cobre hold, transferência cega e assistida, conferência, DTMF por RFC 4733, SIP INFO ou in-band,
assinatura de presença, BLF e MWI, texto em tempo real, gravação e as fontes de mídia (silêncio, eco, WAV, microfone,
tom, ruído). Até 128 chamadas e 64 contas rodam num processo, em UDP, TCP ou TLS, com SRTP. O repositório tem 14
exemplos que rodam sem PABX, de um discador e um servidor de URA até um agente de voz com Piper e Whisper.

## O que o relatório mede

O trace SIP é cada mensagem que a chamada mandou e recebeu, tirada do log do PJSIP e interpretada em Python. O mesmo
parser lê os NOTIFY de dialog-event para o BLF, que o PJSUA2 não expõe. Perda, jitter e RTT do RTP saem por stream e
por sentido: a recepção é medida localmente, o envio vem do RTCP do outro lado. O MOS é uma estimativa pelo E-model
da ITU-T G.107 com parâmetros de G.711. Ele é calculado com os números da rede e nunca olha o áudio, então uma
chamada atendida com MOS bom ainda não prova que alguém ouviu alguma coisa. Valor que não foi medido aparece vazio,
não como zero.

A detecção de secretária eletrônica classifica quem atendeu como humano, máquina, caixa postal, SIT, silêncio, URA ou
incerto, a partir do tempo do SIP, do padrão de fala, da detecção de tons com Goertzel e da early media. É uma
heurística, e "incerto" é um resultado possível.

## Como é construído

O PJSUA2 roda numa única thread de engine, como o PJSIP exige. Os comandos chegam a ela como futures, os eventos
voltam para o loop do asyncio com `call_soon_threadsafe`, e os callbacks de mídia na thread do PJMEDIA só mexem em
buffers do Python. As regras de ciclo de vida que evitam crash (soltar o objeto da chamada no callback DISCONNECTED,
um objeto Call novo para REFER com Replaces) estão escritas no documento de arquitetura. O PJSIP é compilado
estático, sem vídeo, com OpenSSL no Linux e no macOS e Schannel no Windows, embrulhado com SWIG e distribuído como
wheels pelo cibuildwheel. Os testes fazem chamadas reais em 127.0.0.1, e uma segunda suíte roda contra um Asterisk
no Docker.

## Limites

Só os wheels são publicados; a distribuição de código-fonte não compila sozinha. O build de Windows não tem Opus. No
macOS o wheel é compilado e testado no CI, mas microfone e alto-falante ainda não foram testados num Mac de verdade.
No Linux precisa da `libasound2`. Em container precisa da rede do host, porque com bridge o SDP anuncia o endereço do
container. Um processo usa uma placa de som para todas as contas. O PJSUA manda OPTIONS e MESSAGE fora de chamada sem
credenciais, então um PABX que pede autenticação responde 401. A licença é GPL-2.0-or-later, porque o PJSIP é
linkado.

O [Sonare](/projects/sonare), meu softphone desktop, usa o simple-phone como engine SIP.
