---
title: icmpx
summary: Biblioteca Python que envia ICMP echo por raw socket para ping e traceroute, com uma interface de terminal em Textual.
cover_alt: A tela de ping da interface do icmpx, pingando 8.8.8.8 com o resumo de enviados, recebidos, perda e RTT ao vivo.
gallery:
  - image: assets/ping-tui.png
    alt: A tela de ping, com uma resposta por linha e o resumo de enviados, recebidos, perda, mínimo, média e máximo embaixo.
  - image: assets/multiping-tui.png
    alt: A tela MultiPing, com quatro pacotes para 8.8.8.8 e quatro para 1.1.1.1 e uma linha de resumo por host.
---

O icmpx monta o ICMP Echo Request sozinho, manda por raw socket e lê os cabeçalhos IP e ICMP da resposta. O
resultado do ping e do traceroute vem em dataclasses do Python, sem precisar interpretar a saída das ferramentas do
sistema.

```python
from icmpx import Client

with Client(timeout=1.5) as client:
    for result in client.ping("8.8.8.8", count=3):
        if result.error:
            print(f"{result.request.addr}: {result.error}")
        else:
            print(f"reply from {result.reply.received_packet.ip_header.src_addr} in {result.reply.rtt:.2f} ms")
```

## A biblioteca

O `Client` abre o socket e fecha na saída. `probe()` manda um pacote com TTL, tamanho de payload e timeout
escolhidos; `ping()` repete; `traceroute()` sobe o TTL a partir de 1 até o destino responder, com ICMP echo (não
UDP). As respostas são casadas pelo identificador e pela sequência do ICMP, inclusive o echo original que vem dentro
de uma mensagem Time Exceeded. O identificador é aleatório em cada client, então dois clients rodando juntos não pegam
a resposta um do outro. O DNS reverso é opcional, em cada chamada ou como padrão do client. Sem `CAP_NET_RAW`, ele
levanta `RawSocketPermissionError`.

## A interface de terminal

O `uvx icmpx` abre um app em Textual com quatro telas: ping com resumo de perda e RTT em tempo real, MultiPing para
vários hosts na mesma tela, traceroute e MTR, que fica percorrendo os saltos e atualiza perda, mínimo, média e máximo
de cada um. O MultiPing testa os hosts um depois do outro, não em paralelo. O `uvx icmpx --bootstrap-cap` roda
`sudo setcap cap_net_raw+ep` no interpretador Python, confere com `getcap` e abre a interface. O `examples/mtr.py` é a
tela MTR como tabela ao vivo do Rich.

## Limites

Só Linux, WSL incluído, e só IPv4. Precisa de root ou `CAP_NET_RAW`. O socket é bloqueante; a interface roda os testes
em threads. O `AsyncClient` é um placeholder vazio e não há testes. Perda e mínimo/média/máximo são calculados na
interface e no exemplo, não na biblioteca. A última versão é a 0.1.6, de outubro de 2025, com licença MIT.
