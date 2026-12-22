---
title: Clientes SIP de linha de comando
summary: sipsak, sipexer, baresip, pjsua, simple-phone e sipx, e para que uso cada um.
cover_alt: "Exemplos de clientes de linha de comando para conferir SIP e fazer chamadas de teste."
---

Quando só tenho um terminal, ou quero testar de dentro do servidor, uso um cliente de linha de comando. Cada um serve para uma coisa.

| Ferramenta | Para que uso |
| --- | --- |
| sipsak | Um OPTIONS rápido para saber se o servidor responde |
| sipexer | OPTIONS, REGISTER ou INVITE com a mensagem na tela, em UDP, TCP, TLS e WebSocket |
| baresip | Softphone de terminal, para uma chamada com áudio de verdade |
| pjsua | O cliente de referência do PJSIP, com tudo configurável por opção |
| [simple-phone](https://github.com/oornnery/simple-phone) | Minha ferramenta: chamada de teste com relatório e exit code, para script |
| [sipx](https://github.com/oornnery/sipx) | Minha biblioteca: montar requisições SIP em Python |

## Instalação

```bash
sudo apt install sipsak baresip          # Debian
paru -S sipsak baresip                   # Arch
go install github.com/miconda/sipexer@latest
uvx simple-phone doctor                  # roda sem instalar, com uv
pip install simple-phone sipx
```

O pjsua vem com o [pjproject](https://github.com/pjsip/pjproject), compilado do código. O simple-phone traz o PJSIP dentro do pacote, então não precisa compilar nada.

## sipsak e sipexer

```bash
sipsak -vv -s sip:pbx.lab.example
sipexer -vl 3 udp:pbx.lab.example:5060
sipexer -register -au 1001 -ap "$SIP_PASSWORD" -ex 60 udp:pbx.lab.example:5060
```

O sipsak manda um OPTIONS e mostra a resposta. O sipexer faz o mesmo por padrão, e com `-register` passa pelo 401 e mostra as quatro mensagens do [registro](./sip-registration).

## baresip e pjsua

```bash
baresip -e '/dial sip:1002@pbx.lab.example'
pjsua --id sip:1001@pbx.lab.example --registrar sip:pbx.lab.example \
  --realm '*' --username 1001 --password "$SIP_PASSWORD" \
  --null-audio --log-level 5 sip:1002@pbx.lab.example
```

O baresip lê a conta em `~/.baresip/accounts`. O pjsua com `--null-audio` roda num servidor sem placa de som, e o `--log-level 5` imprime cada mensagem SIP.

## simple-phone

```bash
export SIP_PASSWORD=...
simple-phone doctor --server pbx.lab.example --user 1001
simple-phone options pbx.lab.example
simple-phone call 1002 --server pbx.lab.example --user 1001 --duration 30 --trace --stats
simple-phone call 600 --server pbx.lab.example --user 1001 --dtmf '1234#' --dtmf-delay 2
simple-phone answer --server pbx.lab.example --user 1002 --media echo --timeout 600
```

O `doctor` confere codecs, áudio, REGISTER e OPTIONS. O `call` imprime o status SIP, o tempo até atender e perda, jitter, RTT e MOS de cada stream RTP. Ele sai com 0 quando a chamada foi atendida com áudio, então cabe num script de monitoramento:

```bash
simple-phone call 1002 --profile conta.json --json relatorio.json && echo "rota ok"
```

Com `answer --media echo` num host e `call --media wav --record volta.wav` em outro, uma chamada só testa sinalização, áudio nos dois sentidos e DTMF.

## sipx

```python
import asyncio
from sipx import AsyncClient, AuthDigest, Settings

async def main() -> None:
    settings = Settings(from_uri="sip:1001@pbx.lab.example", timeout=10.0)
    auth = AuthDigest(username="1001", password="...")
    async with AsyncClient(settings=settings, auth=auth) as client:
        response = await client.register("sip:pbx.lab.example:5060")
        print(response.status_code, response.reason)

asyncio.run(main())
```

Uso quando preciso de uma requisição que nenhum cliente monta do jeito que quero: um header a mais, um método incomum, uma sequência fora do padrão. O `response.history` guarda os 1xx e o 401 que vieram antes da resposta final.

## Referências

- [sipsak](https://github.com/nils-ohlmeier/sipsak), [sipexer](https://github.com/miconda/sipexer), [baresip](https://github.com/baresip/baresip) e [pjsua](https://docs.pjsip.org/en/latest/pjsua/index.html)
- [simple-phone, a linha de comando](https://github.com/oornnery/simple-phone/blob/main/docs/cli.md)
- [sipx](https://github.com/oornnery/sipx)
