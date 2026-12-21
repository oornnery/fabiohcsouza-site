---
title: Calculadora de banda VoIP
summary: Bytes por pacote, pacotes por segundo e kbit/s de N chamadas simultâneas por sentido, a partir do codec, do tempo de pacote e dos cabeçalhos de cada camada.
---

## O que calcula

Para uma chamada e para N chamadas ao mesmo tempo, em um sentido: o payload do codec, o tamanho do pacote em cada camada, os pacotes por segundo e a taxa em kbit/s no nível IP e com a camada 2. O valor é de um sentido. A chamada é simétrica, então o caminho de volta precisa do mesmo.

O cálculo é aritmética simples sobre os números escolhidos. O resultado repete a conta com os seus valores no lugar, para qualquer número poder ser conferido à mão.

## Fórmulas

```
payload (bytes)    = taxa do codec (kbit/s) × tempo de pacote (ms) ÷ 8
pacote (bytes)     = payload + 12 (RTP) + [tag SRTP] + 8 (UDP) + cabeçalho IP (20 ou 40) + [túnel]
quadro (bytes)     = pacote + cabeçalhos da camada 2
pacotes por segundo = 1000 ÷ tempo de pacote (ms)
taxa (kbit/s)      = bytes × 8 × pacotes por segundo ÷ 1000 × atividade × fator RTCP
total              = taxa por chamada × número de chamadas
```

Exemplo, G.711 com 20 ms sobre IPv4 e Ethernet: payload 64 × 20 ÷ 8 = 160 bytes. Pacote 160 + 12 + 8 + 20 = 200 bytes. 50 pacotes por segundo. Nível IP: 200 × 8 × 50 = 80 kbit/s. Com os 18 bytes de cabeçalho e FCS do Ethernet, (200 + 18) × 8 × 50 = 87,2 kbit/s. Para 100 chamadas são 8,72 Mbit/s por sentido.

Os codecs geram quadros inteiros, então o payload é um número inteiro de quadros e cada codec aceita só alguns tempos de pacote: G.729 qualquer múltiplo de 10 ms, GSM-FR múltiplos de 20 ms (33 bytes por quadro), iLBC no modo de 20 ms com 20, 40 e 60 ms (38 bytes por quadro), iLBC no modo de 30 ms com 30 e 60 ms (50 bytes por quadro). O Opus não tem quadro fixo, então o payload é taxa × tempo de pacote ÷ 8, arredondado para bytes. Os pacotes Opus reais variam de tamanho e levam um byte de TOC dentro desse valor.

## Cabeçalhos e opções

- RTP tem 12 bytes, UDP 8, IPv4 20 e IPv6 40. Sem opções IP, sem lista CSRC, sem extensão RTP.
- SRTP mantém o tamanho do payload e acrescenta uma tag de autenticação: 10 bytes no padrão HMAC-SHA1 com tag de 80 bits, 4 bytes na tag de 32 bits (RFC 3711). O MKI opcional não entra na conta.
- Ethernet tem 14 bytes de cabeçalho e 4 de FCS, 18 no total. O 802.1Q soma 4. O preâmbulo e o intervalo entre quadros somam mais 20 bytes e só importam para a taxa no fio. PPPoE soma 8 e cada rótulo MPLS 4. O quadro Ethernet mínimo de 64 bytes nunca se aplica a esses tamanhos de pacote.
- GRE soma 4 bytes mais um cabeçalho IP externo: 24 no IPv4 e 44 no IPv6. WireGuard soma o cabeçalho IP externo, 8 bytes de UDP e 32 do próprio cabeçalho e tag: 60 no IPv4 e 80 no IPv6. O WireGuard também completa os dados até um múltiplo de 16 bytes, o que eu não conto.
- IPsec ESP em modo túnel é uma estimativa. Assumo AES-CBC com HMAC-SHA1-96: cabeçalho IP externo, 8 bytes de SPI e número de sequência, IV de 16 bytes, padding até o bloco de 16 bytes, 2 bytes de tamanho do padding e próximo cabeçalho, e ICV de 12 bytes. O cabeçalho externo tem a mesma versão de IP do interno. NAT traversal somaria 8 bytes de UDP, e outras cifras mudam os números.
- O RTCP, quando ligado, soma 5 % da taxa de mídia, a parcela que a RFC 3550 seção 6.2 recomenda para a banda da sessão. A taxa real depende do intervalo dos relatórios e do número de participantes.
- A supressão de silêncio vem desligada. Ligada, a taxa é multiplicada pela porcentagem do tempo em que você diz que há voz. É uma estimativa: o valor real depende do codec, de quem fala e de os descritores de silêncio serem enviados ou não. Os 60 % iniciais são um valor provisório meu, não uma medição.

## O que fica de fora

Pacotes de ruído de conforto, FEC e redundância (RED, FEC em banda do Opus), compressão de cabeçalho (cRTP), extensões RTP, retransmissões, a sinalização SIP e qualquer outro tráfego no mesmo enlace. Jitter e rajadas pedem folga além da média, o que esta ferramenta não modela.

## Como eu uso

Para dimensionar um tronco ou um uplink, fixo o codec e o tempo de pacote que a operadora aceita, escolho a camada que corresponde ao que é vendido ou medido e somo margem para sinalização e outros tráfegos. O provedor pode contar no nível IP enquanto o meu switch conta na camada 2, então confiro a que camada cada número se refere antes de comparar. Quando um enlace está perto de saturar, ligo o preâmbulo e o intervalo para ver a taxa no fio.

Também usaria ao contrário: com os contadores de interface de um enlace e o número de chamadas ativas, os kbit/s por chamada mostram se o tráfego bate com o codec esperado ou se algo está saindo com tempo de pacote maior, IPv6 ou um túnel inesperado.

## Referências

- [RFC 3550, RTP](https://www.rfc-editor.org/rfc/rfc3550), seção 5.1 para o cabeçalho e 6.2 para a banda do RTCP.
- [RFC 3551, perfil RTP para áudio e vídeo](https://www.rfc-editor.org/rfc/rfc3551), seção 4.5 para os codecs.
- [RFC 3711, SRTP](https://www.rfc-editor.org/rfc/rfc3711), a tag de autenticação.
- [RFC 3952, formato de payload do iLBC](https://www.rfc-editor.org/rfc/rfc3952).
- [RFC 7587, formato de payload do Opus](https://www.rfc-editor.org/rfc/rfc7587).
- [RFC 4303, IPsec ESP](https://www.rfc-editor.org/rfc/rfc4303).
- [RFC 2784, GRE](https://www.rfc-editor.org/rfc/rfc2784).
