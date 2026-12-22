---
title: O que confiro na rede antes de investigar SIP
summary: DNS, rota, sockets, porta, TLS, NAT, MTU e DSCP antes de investigar sinalização ou áudio.
cover_alt: Wireshark com uma consulta DNS SRV e a resposta do servidor SIP do laboratório.
---

Quando o registro falha ou a chamada fica com áudio unilateral, começo pelo host e pelo caminho da rede. Quero saber qual nome resolveu, qual interface o host escolheu e o que chegou a cada ponto da captura.

## Instalação

### Debian

```bash
sudo apt update
sudo apt install tcpdump bind9-dnsutils iproute2 mtr-tiny traceroute iperf3 netcat-openbsd openssl
```

### Arch Linux

```bash
sudo pacman -S tcpdump bind iproute2 mtr traceroute iperf3 openbsd-netcat openssl
```

## DNS e descoberta do servidor SIP

```bash
dig +short lab.example NAPTR
dig +short _sip._udp.lab.example SRV
dig +short pbx.lab.example A
dig +short pbx.lab.example AAAA
dig +short -x 198.51.100.20
```

```text
10 60 5060 pbx.lab.example.
198.51.100.20
```

Confiro NAPTR e SRV quando o domínio SIP usa descoberta de serviços. A resposta SRV tem prioridade, peso, porta e destino, nessa ordem: aqui, prioridade 10, peso 60, porta 5060 e `pbx.lab.example`. Depois resolvo o destino para um endereço. Se a conta tem servidor e porta configurados, começo por esses valores.

Resposta vazia no SRV quer dizer que o cliente vai usar o A ou AAAA do domínio na porta padrão. Se o SRV aponta para um nome que não resolve, o registro falha sem nenhum pacote SIP sair.

![Saída do TShark com nome consultado, prioridade, peso, porta e destino do SRV](assets/dns-tshark.png "A resposta SRV da captura indica pbx.lab.example na porta 5060.")

## Rota, sockets locais e alcance

```bash
ip route get 198.51.100.20
ss -lunp
ss -ltnp
ping -c 4 198.51.100.20
mtr -r -c 10 198.51.100.20
```

```text
198.51.100.20 via 192.0.2.1 dev eth0 src 192.0.2.10 uid 1000
UNCONN 0 0 0.0.0.0:5060 0.0.0.0:* users:(("asterisk",pid=812,fd=14))
```

O `ip route get` mostra o gateway, a interface e o endereço de origem (`src`). Com VPN ou duas interfaces, é esse `src` que vai no Via e no SDP, então confiro se é o que o outro lado espera. O `ss` roda no host que deveria estar escutando: sem a linha da porta 5060, o serviço não subiu ou está em outro endereço.

Ping e MTR mostram alcance e tempo pelo ICMP. Perda só num hop intermediário, com o destino final em 0 %, é o roteador limitando ICMP. Perda que começa num hop e segue até o fim é perda de verdade. Para medir throughput, uso iperf3 entre duas máquinas que controlo.

## Porta e TLS

```bash
nc -vz pbx.lab.example 5061
openssl s_client -connect pbx.lab.example:5061 -servername pbx.lab.example </dev/null \
  | openssl x509 -noout -subject -issuer -dates
```

O `nc` confirma que a porta TCP abre. Em UDP ele não prova nada, porque não há resposta sem uma requisição SIP. Para UDP eu mando um OPTIONS, pelo [Sonare](./sonare-call-quality) ou pelo [SIPp](./sipp-scenarios).

No TLS olho três coisas: o nome no certificado (`subject` ou SAN) igual ao nome que o cliente usa, a validade (`notAfter`) e quem emitiu. Certificado vencido ou com outro nome aparece no cliente como falha de registro, sem código SIP.

## NAT e SIP ALG

```bash
dig +short myip.opendns.com @resolver1.opendns.com
```

Comparo o endereço público com o que o cliente pôs no Via, no Contact e no `c=` do SDP. Endereço privado no `c=` é a causa mais comum de áudio num sentido só: o outro lado manda RTP para um endereço que não existe na internet.

Se a mensagem que chega ao servidor está diferente da que saiu do cliente (Contact reescrito, Call-ID trocado, SDP com outra porta), tem um SIP ALG no roteador. Capturo nos dois lados para confirmar e desligo o ALG.

## MTU e fragmentação

```bash
ping -M do -s 1472 -c 2 198.51.100.20
```

Com 1472 bytes de payload o pacote fica com 1500. Se volta `message too long`, o MTU do caminho é menor, o que é comum em PPPoE e túnel. Um INVITE com muitos codecs e headers passa de 1300 bytes e fragmenta em UDP. Fragmento perdido vira INVITE sem resposta. Nesse caso mudo o transporte para TCP ou corto codecs da oferta.

## DSCP

```bash
sudo tcpdump -i eth0 -nn -v -c 5 'udp portrange 40000-40010'
```

Na saída do `tcpdump -v`, `tos 0xb8` é DSCP 46 (EF), o valor usual do RTP. A sinalização costuma sair com `0x60` (CS3) ou `0x68` (AF31). Confiro nos dois lados do enlace: `tos 0x0` na chegada quer dizer que alguém no caminho zerou a marcação e a voz está na mesma fila do resto.

## Capturar uma chamada de teste

```bash
sudo tcpdump -i eth0 -nn -s 0 -c 500 -w sip-lab.pcap \
  'host 198.51.100.20 and (port 5060 or udp portrange 40000-40010)'
```

Troco a interface, o endereço e as portas pelos valores da chamada. Pego os destinos da mídia no SDP. Se SIP e RTP passam por hosts diferentes, incluo os dois endereços. Para áudio unilateral, comparo capturas nos dois lados do ponto suspeito e confiro a origem, o destino e o SSRC em cada uma. Depois abro o arquivo no [sngrep e no Wireshark](./sip-capture).

Uso SIPp quando preciso repetir o mesmo cenário de sinalização, Termshark quando só tenho terminal e [Sonare](./sonare-call-quality) quando quero comparar a captura com o que o softphone viu.

## Referências

- [RFC 3263, localização de servidores SIP](https://www.rfc-editor.org/rfc/rfc3263)
- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §18.1.1, quando trocar UDP por TCP por causa do tamanho
- [RFC 4594, classes de serviço DiffServ](https://www.rfc-editor.org/rfc/rfc4594)
- [Manual do tcpdump](https://www.tcpdump.org/manpages/tcpdump.1.html)
