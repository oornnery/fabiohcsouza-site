---
title: sipx
summary: Biblioteca cliente SIP assíncrona para Python, com API no estilo do httpx, Digest, UDP/TCP/TLS e módulos SIP, SDP e RTP sem I/O.
cover_alt: Um exemplo em Python com o sipx, que registra o ramal 1001 num PABX com autenticação digest e imprime o status da resposta.
---

O sipx manda SIP com Python do jeito que o httpx manda HTTP: um `AsyncClient`, um objeto `Settings` e autenticação
Digest opcional. O pacote não tem dependências em tempo de execução e exige Python 3.14.

```python register.py
import asyncio
from sipx import AsyncClient, AuthDigest, Settings

settings = Settings(from_uri="sip:1001@example.com", timeout=10.0)
auth = AuthDigest(username="1001", password="secret")

async def main() -> None:
    async with AsyncClient(settings=settings, auth=auth) as client:
        response = await client.register("sip:pbx.example.com:5060")
        print(response.status_code, response.reason)

asyncio.run(main())
```

## O cliente

Tem métodos para REGISTER, OPTIONS, MESSAGE, INVITE, SUBSCRIBE, ACK, BYE e CANCEL, e `request()` para qualquer outro
método, como INFO ou NOTIFY. A resposta guarda o `history`: as provisórias e os desafios de autenticação que vieram
antes da resposta final.

```python
response = await client.invite("sip:6000@pbx.example.com")
for item in response.history:
    print(item.status_code, item.reason)
print(response.status_code)  # final
```

O comportamento segue a RFC 3261 nos pontos que aparecem numa rede de verdade:

- retransmissão em UDP com backoff T1/T2, que para quando chega uma provisória no INVITE e não acontece em TCP e TLS
- o ACK de uma resposta final não-2xx ao INVITE, enviado automaticamente
- rport, com o endereço que o outro lado viu guardado em `learned_address`
- PRACK enviado sozinho quando uma provisória pede 100rel
- Digest com MD5, MD5-sess, SHA-256 e SHA-256-sess, com uma nova tentativa por 401 ou 407
- respostas casadas por Call-ID, CSeq, branch do Via do topo e porta de destino
- TLS com verificação de certificado e certificado de cliente opcional

Os event hooks (`{"request": [...], "response": [...]}`) recebem cada requisição e cada resposta, na ida e na volta.
`SIPX_DEBUG=1 uv run python -m sipx.examples.options` roda um dos exemplos que vêm no pacote imprimindo as mensagens.

## Por baixo

O parser e o serializador SIP, o modelo SDP com offer/answer para PCMU, PCMA e telephone-event, e o código RTP
(pacotes, G.711, DTMF pela RFC 4733, jitter buffer, estatísticas) não fazem I/O e são testados separadamente. O G.711
é escrito em Python porque o `audioop` saiu da biblioteca padrão no 3.13. Os parsers têm limite de tamanho e recusam
CR/LF injetado em tokens SIP. Transações, diálogos e autenticação ficam acima deles, depois os transportes, depois o
cliente.

## O que não faz

O cliente não roda mídia. O exemplo `call` negocia o SDP e manda ACK e BYE, mas nenhum áudio sai; os módulos de RTP
estão lá como base. Responder requisições se resume a handlers registrados com decorators (`@client.on_options`,
`on_invite`, `on_message`, `on_subscribe`) que recebem uma requisição entregue a `handle_request()`: o loop de
recepção não roteia requisições de entrada, então não é um servidor SIP. O `invite()` espera a resposta final, por
isso o CANCEL roda em outra task com um Call-ID explícito. As extensões de PRACK, DNS, eventos, presença e outbound
existem, mas não estão ligadas ao cliente. Não há transporte WebSocket nem SRTP, e a licença ainda não foi definida.
