---
title: Calculadora de sub-redes (IPv4 e IPv6)
summary: Rede, faixa e máscara de um endereço IPv4 ou IPv6 com prefixo.
cover_alt: "192.0.2.130/26 separado em rede, máscara, wildcard, broadcast e faixa de hosts."
---

## O que aceita

Um endereço com prefixo: `192.0.2.130/26` ou `2001:db8:abcd::1/56`. Em IPv4 também vale um endereço seguido de máscara pontuada: netmask (`192.0.2.130 255.255.255.192`) ou wildcard (`192.0.2.130 0.0.0.63`), com espaço ou barra entre os dois. Um endereço sem prefixo é um host único: /32 ou /128. O IPv6 pode vir entre colchetes. Um zone id (`fe80::1%eth0`) é ignorado.

Os octetos IPv4 são decimais. Eu recuso zeros à esquerda (`192.0.02.1`), porque algumas stacks leem como octal e outras como decimal. O resultado muda enquanto eu digito. Nada é enviado para lugar nenhum.

Uma máscara pontuada é lida primeiro como netmask: uns à esquerda, depois zeros. Se isso falhar, ela é lida como wildcard: zeros e depois uns à direita. Por isso `0.0.0.0` é /0, e não um wildcard de /32. Uma máscara como `255.0.255.0` não é nenhuma das duas e dá erro.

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

A sub-rede anterior e a seguinte são a rede menos e mais o tamanho do bloco, com o mesmo prefixo. Não há anterior a 0.0.0.0 nem seguinte a 255.255.255.255.

## /31 e /32

De /30 para baixo vale a conta acima. Um /31 tem dois endereços e não tem broadcast. Os dois são hosts, que é como a RFC 3021 usa em enlaces ponto a ponto. Um /32 é um endereço só, uma rota de host, e o número de utilizáveis é 1. Nos dois casos, o campo de broadcast fica vazio.

## Tipo de endereço

O bloco é conferido contra os registros especiais da IANA (RFC 6890 e atualizações). A resposta é a menor faixa especial que contém o bloco inteiro. Se o bloco é maior e tem uma faixa especial dentro, a página diz isso em vez de escolher uma. Faixas IPv4 reconhecidas:

- 0.0.0.0/8, 10.0.0.0/8, 172.16.0.0/12 e 192.168.0.0/16 (privadas, RFC 1918)
- 100.64.0.0/10 (espaço compartilhado para CGNAT, RFC 6598)
- 127.0.0.0/8, 169.254.0.0/16 e 192.0.0.0/24
- os três blocos de documentação 192.0.2.0/24, 198.51.100.0/24 e 203.0.113.0/24 (RFC 5737)
- 192.88.99.0/24 (anycast de relay 6to4, obsoleto pela RFC 7526)
- 198.18.0.0/15, multicast 224.0.0.0/4, 240.0.0.0/4 e 255.255.255.255

O resto é público.

A classe (A a E) é histórica. O endereçamento é sem classes desde o CIDR (RFC 4632). Mostro a classe porque ela ainda aparece em documentos antigos e em provas.

## IPv6

A mesma aritmética, com 128 bits, em `BigInt`. A quantidade de endereços é exata (2^64 é 18446744073709551616), e aparece também como potência de dois. A forma comprimida segue a RFC 5952: hexadecimal minúsculo, sem zeros à esquerda em cada grupo. `::` substitui a maior sequência de grupos zero, a mais à esquerda se houver empate. Nunca um grupo só. A forma expandida sempre tem oito grupos de quatro dígitos. Um endereço IPv4-mapped aparece em grupos hexadecimais, sem a parte pontuada no final.

O número de sub-redes /64 é 2^(64−p) quando p ≤ 64, e fica vazio para prefixos maiores. Um /127 tem dois endereços para um enlace ponto a ponto (RFC 6164), e um /128 é um host. O IPv6 não tem broadcast, então o primeiro e o último endereço de um prefixo são ambos utilizáveis.

A zona reversa (`ip6.arpa`, RFC 3596) são os nibbles da rede, invertidos e separados por pontos. Ela só existe quando o prefixo é múltiplo de 4 bits: um /56 tem 14 nibbles. Um /57 não tem uma zona única, e o campo avisa.

Tipos IPv6 reconhecidos:

- ::/128, ::1/128 e ::ffff:0:0/96 (IPv4-mapped)
- 64:ff9b::/96 (RFC 6052) e 64:ff9b:1::/48 (RFC 8215)
- 100::/64 (RFC 6666)
- 2001::/32 (Teredo, RFC 4380)
- 2001:db8::/32 (RFC 3849) e 3fff::/20 (RFC 9637), para documentação
- 2002::/16 (6to4, obsoleto pela RFC 7526)
- fc00::/7 (unique local, RFC 4193)
- fe80::/10 e fec0::/10 (site-local, obsoleto pela RFC 3879)
- ff00::/8 e 2000::/3 (unicast global)

O espaço fora dessas faixas aparece como reservado.

## Divisão

Informe um número de sub-redes ou um novo prefixo. Um número é arredondado para uma potência de dois, porque um prefixo não divide um bloco em três. Com 3, o resultado são 4 sub-redes de prefixo p+2, e a página avisa. A lista mostra as primeiras 256 sub-redes, com a faixa de hosts utilizáveis de cada uma. A linha de contagem dá o total real, que em IPv6 pode ser astronomicamente maior. O novo prefixo precisa ser maior que o original e caber no tamanho do endereço.

## Limites

Só o endereço e o prefixo são interpretados. A ferramenta não consulta DNS, não verifica se um endereço está em uso e não sabe quem é o dono de um bloco. Um host com bits ligados depois do prefixo é aceito. O resultado é a sub-rede que o contém.

## Referências

- [RFC 4632, CIDR](https://www.rfc-editor.org/rfc/rfc4632), [RFC 3021, /31 em enlaces ponto a ponto](https://www.rfc-editor.org/rfc/rfc3021)
- [RFC 1918](https://www.rfc-editor.org/rfc/rfc1918), [RFC 6598](https://www.rfc-editor.org/rfc/rfc6598), [RFC 5737](https://www.rfc-editor.org/rfc/rfc5737), [RFC 6890](https://www.rfc-editor.org/rfc/rfc6890)
- [Registro IANA de endereços IPv4 de uso especial](https://www.iana.org/assignments/iana-ipv4-special-registry/)
- [Registro IANA de endereços IPv6 de uso especial](https://www.iana.org/assignments/iana-ipv6-special-registry/)
- [RFC 4291, endereçamento IPv6](https://www.rfc-editor.org/rfc/rfc4291), [RFC 5952, representação textual](https://www.rfc-editor.org/rfc/rfc5952), [RFC 6164, /127](https://www.rfc-editor.org/rfc/rfc6164), [RFC 3596, ip6.arpa](https://www.rfc-editor.org/rfc/rfc3596)
