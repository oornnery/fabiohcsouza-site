---
title: Calculadora de sub-redes (IPv4 e IPv6)
summary: Rede, faixa e máscara de um endereço IPv4 ou IPv6 com prefixo.
cover_alt: "192.0.2.130/26 separado em rede, máscara, wildcard, broadcast e faixa de hosts."
---

## O que aceita

Um endereço com prefixo: `192.0.2.130/26` ou `2001:db8:abcd::1/56`. Em IPv4 também vale um endereço seguido de máscara pontuada: netmask (`192.0.2.130 255.255.255.192`) ou wildcard (`192.0.2.130 0.0.0.63`), com espaço ou barra entre os dois. Um endereço sem prefixo é um host único: /32 ou /128. O IPv6 pode vir entre colchetes. Um zone id (`fe80::1%eth0`) é ignorado.

## Como os valores IPv4 são calculados

Tudo é aritmética de inteiros sobre os 32 bits do endereço, para o prefixo p:

```
netmask   = (2^32 − 1) XOR (2^(32−p) − 1)       p uns, depois 32−p zeros
wildcard  = 2^(32−p) − 1                          os bits de host
rede      = endereço AND netmask
broadcast = rede OR wildcard
endereços = 2^(32−p)
utilizáveis = 2^(32−p) − 2                        rede e broadcast não são hosts
```

Em `192.0.2.130/26` o último octeto é 130 = `10000010`. A máscara mantém os dois primeiros bits (`10`). Então a rede termina em `10000000` = 128, e o broadcast em `10111111` = 191. O primeiro host é 129, o último 190. São 64 endereços e 62 hosts utilizáveis. A visão binária marca os bits de rede em negrito e os de host em cor.

## /31 e /32

De /30 para baixo vale a conta acima. Um /31 tem dois endereços e não tem broadcast. Os dois são hosts, que é como a RFC 3021 usa em enlaces ponto a ponto. Um /32 é um endereço só, uma rota de host, e o número de utilizáveis é 1. Nos dois casos, o campo de broadcast fica vazio.

## Referências

- [RFC 4632, CIDR](https://www.rfc-editor.org/rfc/rfc4632), [RFC 3021, /31 em enlaces ponto a ponto](https://www.rfc-editor.org/rfc/rfc3021)
- [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), [RFC 6598](https://www.rfc-editor.org/rfc/rfc6598), [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737), [RFC 6890](https://www.rfc-editor.org/rfc/rfc6890)
- [Registro IANA de endereços IPv4 de uso especial](https://www.iana.org/assignments/iana-ipv4-special-registry/)
- [Registro IANA de endereços IPv6 de uso especial](https://www.iana.org/assignments/iana-ipv6-special-registry/)
- [RFC 4291, endereçamento IPv6](https://www.rfc-editor.org/rfc/rfc4291), [RFC 5952, representação textual](https://www.rfc-editor.org/rfc/rfc5952), [RFC 6164, /127](https://www.rfc-editor.org/rfc/rfc6164), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
