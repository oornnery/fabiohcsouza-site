---
title: Yealink Manager
summary: Uma classe Python pequena que controla um telefone de mesa Yealink por HTTP, pela Action URI, para discar, desligar, apertar teclas e ler o status.
cover_alt: Um exemplo em Python com o yealink-manager, que seleciona a linha 1 de um telefone, lê o status, disca 1234 e desliga.
---

Uma classe, `YealinkController`, manda requisições HTTP GET para o endpoint `/servlet` do telefone com httpx. Cada
método é uma requisição Action URI: um aperto de tecla virtual (`key=X` para desligar, `key=RD` para rediscar, `L1`
para escolher a linha) ou uma das consultas especiais para discar, ler o status e pegar a tela.

```python
yl = YealinkController("admin", "admin", "192.168.1.10")
yl.set_line(1)
yl.get_status()
yl.dial("1234")
yl.hangup()
```

Os métodos cobrem discar, atender, desligar, cancelar, rediscar, hold, mudo, viva-voz, headset, linha, volume, DTMF,
não perturbe, reboot e auto provisioning. `get_status()` devolve a resposta crua do telefone (contas, DND, firmware)
em texto. `screenshot()` devolve os bytes da imagem do display; salvar fica com quem chama. Os apertos de tecla não
esperam resultado: a única checagem é o status HTTP.

## Configuração no telefone

A Action URI vem bloqueada. O endereço do computador precisa estar na Action URI Allow IP List, em Features > Remote
Control na interface web. No print, o campo está com o curinga `*.*.*.*`, que aceita qualquer endereço; um IP exato é
a opção mais segura.

![A página Remote Control da interface web de um Yealink T27G, com o campo Action URI Allow IP List preenchido com o curinga *.*.*.*](assets/action-uri-allowed.png)

Na primeira requisição o telefone pergunta se libera o controle remoto, e alguém precisa apertar OK nele:

![O display do telefone perguntando "Allow Remote Control?", com as teclas Block e OK](assets/allow-remote-control.png)

## Limites

As requisições vão por HTTP puro, com usuário e senha na URL, então passam em texto claro. Os comandos seguem o
manual da Yealink para a série SIP-T2, e os prints são de um T27G. É a versão 0.1.0, de 2024: não tem testes, nem
documentação além do README, nem licença, nem pacote no PyPI.
