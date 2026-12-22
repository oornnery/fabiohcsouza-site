---
title: icmpx
summary: Ping e traceroute em Python, com interface de terminal e de desktop.
cover_alt: A interface de desktop do icmpx no tema escuro depois de 40 pings para 1.1.1.1, com os cartões de enviados, perda, média e mínimo/máximo e um gráfico de latência.
gallery:
  - image: assets/gui-light.png
    alt: A mesma tela de ping no tema claro, com o gráfico de latência em laranja.
  - image: assets/gui-settings.png
    alt: A tela de configurações da interface de desktop, com timeout, tamanho do payload e intervalo do ping, os saltos e as sondas do traceroute e do MTR, o tema e os atalhos de teclado.
---

O icmpx faz ping e traceroute por ICMP em Python, no Linux, no Windows e no macOS. Tem funções simples para scripts,
um `Client` para laços e uma linha de comando com interface de terminal e de desktop.

```python
import icmpx

for reply in icmpx.ping("1.1.1.1", count=3):
    print(reply)

for hop in icmpx.traceroute("1.1.1.1"):
    print(hop)
```

## A biblioteca

`icmpx.ping`, `icmpx.traceroute` e `icmpx.probe` abrem o próprio socket e fecham quando retornam. Para várias
chamadas eu uso o `Client`, que mantém um socket aberto até o bloco `with` terminar.

- `Reply` tem `target`, `addr`, `rtt` em ms (`None` no timeout), `ttl`, `type`, `ok` e `error`.
- `Hop` tem `ttl`, `replies`, `addr` e, com `resolve_dns=True`, `hostname`.
- `Stats` soma as respostas com `add(reply)` e dá `sent`, `received`, `loss`, `min`, `avg`, `max` e `stdev`.

## Linha de comando

```bash
uvx icmpx@latest                  # interface de terminal
uvx icmpx@latest ping 1.1.1.1 -c 4
uvx icmpx@latest trace 1.1.1.1
```

## As duas interfaces

As duas têm as mesmas quatro ferramentas: Ping, Multi-ping, Traceroute e MTR.

- A de terminal é feita com o [tuitela](/projects/tuitela). Tem gráficos ao vivo, paleta de comandos, 13 temas,
  configurações, e o `ctrl+s` salva um relatório da última execução em `.txt` e `.svg`.
- A de desktop é feita com o [Ardor](/projects/ardor). Tem gráfico de latência, paleta de comandos, temas claro,
  escuro e do sistema e uma tela de configurações. Precisa de Python 3.14 e do extra `desktop`:
  `pip install 'icmpx[desktop]'`.

Configurações e tema valem só para a sessão, nas duas.

## Permissões

O Windows usa a API de ICMP do sistema e não precisa de administrador. O macOS usa o socket ICMP sem privilégio e
não precisa de root. No Linux ele tenta primeiro o socket de ping sem privilégio, que funciona quando o seu grupo
está em `net.ipv4.ping_group_range`, e cai para o raw socket, que precisa de root ou `CAP_NET_RAW`. Se nenhum dos
dois funcionar, levanta `SocketPermissionError`.

## Limites

A biblioteca precisa de Python 3.11 ou mais novo. A 0.2 trocou os objetos da 0.1 e não deixou nenhum alias: o
`AsyncClient` saiu, então em código async eu chamo o `Client` de uma thread. Está na versão 0.2.2, com licença MIT.
