---
title: Conversor de endereços IP
summary: Converte um endereço IPv4 ou IPv6 entre as notações pontuada, inteiro, hexadecimal, octal, binário, mapped, nome reverso e outras, e recupera o IPv4 e o EUI-64 embutidos em um IPv6.
---

## O que aceita

A ferramenta detecta a notação do que eu digito e diz qual leu. Tudo abaixo é o mesmo endereço, `192.0.2.130`:

| Digitado | Lido como |
| --- | --- |
| `192.0.2.130` | decimal pontuado |
| `3221226114` | inteiro de 32 bits |
| `0xC0000282` (ou oito dígitos hexadecimais com uma letra) | hexadecimal |
| `030000001202` (um 0 na frente, ou `0o`) | octal |
| `11000000.00000000.00000010.10000010` (pontos ou espaços, ou 32 dígitos) | binário |
| `130.2.0.192.in-addr.arpa` | nome DNS reverso |
| `::ffff:192.0.2.130` | IPv6 |

O IPv6 é aceito em qualquer forma válida: comprimido ou não, com `::`, com final IPv4, entre colchetes, em maiúsculas ou minúsculas, com um zone id que é ignorado, ou como um nome `ip6.arpa` completo de 32 nibbles. Dígitos soltos são decimais, então `0300` é octal e `300` é decimal; um número acima de 4294967295 dá erro. Decimal pontuado com zero à esquerda em um octeto (`192.0.02.1`) é recusado, porque as stacks divergem sobre ser octal ou não.

## Saídas IPv4

- Inteiro: `a × 2^24 + b × 2^16 + c × 2^8 + d`. Para 192.0.2.130: 192 × 16777216 + 0 × 65536 + 2 × 256 + 130 = 3221226114.
- Hexadecimal: os mesmos 32 bits em base 16, oito dígitos (`0xC0000282`). Octal: o mesmo valor em base 8 com um 0 na frente (`030000001202`).
- Binário: um grupo de oito bits por octeto.
- IPv6 IPv4-mapped (RFC 4291): o prefixo `::ffff:0:0/96` seguido dos 32 bits, na forma pontuada e na forma hexadecimal que a RFC 5952 produz (`::ffff:c000:282`).
- NAT64: o prefixo conhecido `64:ff9b::/96` da RFC 6052 seguido dos 32 bits.
- 6to4: `2002:` seguido dos 32 bits dá um /48 (`2002:c000:282::/48`) para aquele endereço (RFC 3056). O 6to4 é obsoleto: a RFC 7526 passou a RFC 3068 e a RFC 6732 para Historic e diz que os hosts não devem habilitar o 6to4 unicast por padrão.
- DNS reverso: os octetos na ordem inversa sob `in-addr.arpa` (RFC 1035).

## Saídas IPv6

- Comprimido, como na RFC 5952: minúsculo, sem zeros à esquerda em um grupo, `::` na maior sequência de grupos zero (a mais à esquerda em caso de empate, nunca um grupo só). Expandido: oito grupos de quatro dígitos.
- Decimal: os 128 bits como um inteiro, exato (`BigInt`). Hexadecimal sem dois-pontos: 32 dígitos. Binário em oito grupos de 16 bits.
- Nome reverso: os 32 dígitos hexadecimais em ordem inversa, um por label, sob `ip6.arpa` (RFC 3596).
- IPv4 embutido: quando os 96 bits de cima são `::ffff:0:0` (IPv4-mapped), `64:ff9b::` (NAT64, RFC 6052) ou os 16 primeiros bits são `2002` (6to4, o IPv4 são os bits 17 a 48), mostra o endereço IPv4 e qual das três formas é. Prefixos NAT64 diferentes do /96 conhecido, que guardam o IPv4 em outras posições, não são decodificados.
- MAC a partir do EUI-64: quando o identificador de interface de 64 bits tem `ff:fe` no meio (bytes 4 e 5), o MAC são os bytes 1 a 3 e 6 a 8, com o bit universal/local (`0x02` no primeiro byte) invertido de volta. `fe80::211:22ff:fe33:4455` dá `00:11:22:33:44:55`. É um palpite: um endereço atribuído à mão pode ter `ff:fe` por acaso, e endereços de privacidade estável ou temporários (RFC 7217, RFC 8981) não derivam do MAC.

## Limites

Só converte notação: sem DNS, sem consulta de a quem o endereço pertence, nada sai do navegador. Um nome reverso precisa estar completo (quatro octetos ou 32 nibbles). Octal e hexadecimal valem só para IPv4, porque o significado deles para um número de 128 bits não está estabelecido. As formas abreviadas do `inet_aton` (`192.168.258`, `0xc0.0.2.130`) não são aceitas.

## Referências

- [RFC 4291, arquitetura de endereçamento IPv6](https://www.rfc-editor.org/rfc/rfc4291) (endereços mapped, EUI-64 no apêndice A)
- [RFC 5952, representação textual de endereços IPv6](https://www.rfc-editor.org/rfc/rfc5952)
- [RFC 6052, endereçamento IPv6 de tradutores IPv4/IPv6](https://www.rfc-editor.org/rfc/rfc6052), [RFC 3056, 6to4](https://www.rfc-editor.org/rfc/rfc3056), [RFC 7526, o fim do prefixo anycast 6to4](https://www.rfc-editor.org/rfc/rfc7526)
- [RFC 1035, in-addr.arpa](https://www.rfc-editor.org/rfc/rfc1035), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
- [RFC 7217](https://www.rfc-editor.org/rfc/rfc7217) e [RFC 8981](https://www.rfc-editor.org/rfc/rfc8981), endereços que não embutem o MAC
