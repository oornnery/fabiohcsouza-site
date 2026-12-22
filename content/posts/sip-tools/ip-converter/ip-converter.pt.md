---
title: Conversor de endereços IP
summary: Converte um endereço IPv4 ou IPv6 entre as notações.
cover_alt: "192.0.2.130 como inteiro, em hexadecimal, octal e binário, IPv4-mapped e como nome DNS reverso."
---

## O que faz

Converte um endereço IPv4 ou IPv6 entre as notações. A ferramenta detecta a notação digitada: decimal pontuado,
inteiro, hexadecimal, octal, binário, nome DNS reverso ou IPv6. Roda no navegador.

## O que mostra

- IPv4: inteiro, hexadecimal, octal, binário, IPv4-mapped, NAT64, 6to4 e DNS reverso
- IPv6: comprimido (RFC 5952), expandido, decimal, hexadecimal, binário e nome reverso
- O IPv4 embutido num endereço IPv4-mapped, NAT64 ou 6to4
- O MAC a partir de um EUI-64

## Exemplo

Para `192.0.2.130`:

| Notação | Valor |
| --- | --- |
| Inteiro | `3221226114` |
| Hexadecimal | `0xC0000282` |
| Octal | `030000001202` |
| Binário | `11000000.00000000.00000010.10000010` |
| IPv4-mapped | `::ffff:192.0.2.130` |
| NAT64 | `64:ff9b::c000:282` |
| DNS reverso | `130.2.0.192.in-addr.arpa` |

Uso quando um log ou um CDR traz o endereço como inteiro ou em hexadecimal, e para montar o nome do PTR.

## Referências

- [RFC 4291, arquitetura de endereçamento IPv6](https://www.rfc-editor.org/rfc/rfc4291) (endereços mapped, EUI-64 no apêndice A)
- [RFC 5952, representação textual de endereços IPv6](https://www.rfc-editor.org/rfc/rfc5952)
- [RFC 6052, endereçamento IPv6 de tradutores IPv4/IPv6](https://www.rfc-editor.org/rfc/rfc6052), [RFC 3056, 6to4](https://www.rfc-editor.org/rfc/rfc3056), [RFC 7526, o fim do prefixo anycast 6to4](https://www.rfc-editor.org/rfc/rfc7526)
- [RFC 1035, in-addr.arpa](https://www.rfc-editor.org/rfc/rfc1035), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
- [RFC 7217](https://www.rfc-editor.org/rfc/rfc7217) e [RFC 8981](https://www.rfc-editor.org/rfc/rfc8981), endereços que não embutem o MAC
