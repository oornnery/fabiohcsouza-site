---
title: Como investigo um registro SIP
summary: O que leio no REGISTER, no 401 e no 200 OK quando um ramal ou tronco não registra.
cover_alt: "Desafio do REGISTER, resposta de sucesso e validade de 300 segundos do contato."
---

Quando um ramal ou um tronco não registra, leio a troca de REGISTER na captura. Este é um exemplo de registro bem-sucedido com desafio 401.

## A troca normal

```text
REGISTER sip:pbx.lab.example SIP/2.0        CSeq: 1 REGISTER
SIP/2.0 401 Unauthorized                    WWW-Authenticate: Digest realm="lab", nonce="8f2c…"
REGISTER sip:pbx.lab.example SIP/2.0        CSeq: 2 REGISTER, Authorization: Digest username="1001", response="…"
SIP/2.0 200 OK                              Contact: <sip:1001@192.0.2.10:5060>;expires=300
```

O primeiro 401 faz parte da autenticação. Só é problema quando o segundo REGISTER também volta com erro. Um proxy usa 407, com `Proxy-Authenticate` e `Proxy-Authorization`.

No Wireshark filtro com `sip.CSeq.method == "REGISTER"`.

## O que cada resposta quer dizer

- Segundo 401: senha, username ou realm errado. Confiro a resposta na [calculadora de digest](./digest-calculator). Com `stale=true` o nonce venceu e o cliente só precisa repetir.
- 403: o servidor recusou o registro. O comum é ACL por IP ou bloqueio depois de várias senhas erradas.
- 404: o usuário ou o domínio do To não existe no servidor.
- 423 Interval Too Brief: o `Expires` pedido é menor que o mínimo. O servidor manda o valor aceito em `Min-Expires`.
- Sem resposta: confiro se o REGISTER chegou ao servidor e se houve resposta no outro ponto de captura. O cliente retransmite em 0,5, 1, 2 e 4 s, como mostra a [calculadora de timers](./sip-timers), e eu vou para o [guia de rede](./network-diagnostics).

## Expires e Contact

No 200 OK leio o `expires` do Contact. Quem decide o valor é o servidor, e o cliente registra de novo antes de vencer.

Atrás de NAT o Contact sai com endereço privado. O servidor precisa guardar o endereço de onde o REGISTER chegou. No Via isso aparece como `received=` e `rport=`. Se ele guarda o Contact como veio, o ramal registra e não recebe chamada.

## Keepalive

O NAT esquece um mapeamento UDP parado em 30 a 120 segundos, conforme o roteador. Com `expires` de 3600 e sem keepalive, o ramal registra, liga para fora e para de receber chamada depois de alguns minutos. Resolvo com um `expires` menor, com OPTIONS periódico do servidor ou com o keepalive do cliente.

## Conferir no servidor

```bash
asterisk -rx 'pjsip show contacts'
kamctl ul show
fs_cli -x 'sofia status profile internal reg'
```

Comparo o Contact e o tempo que falta para vencer com o que a captura mostrou.

## Referências

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §10 (registro) e §22 (autenticação)
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 5626](https://www.rfc-editor.org/rfc/rfc5626), keepalive e outbound
- [RFC 7616](https://www.rfc-editor.org/rfc/rfc7616), digest
