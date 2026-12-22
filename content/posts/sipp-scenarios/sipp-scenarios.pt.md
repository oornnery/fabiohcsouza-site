---
title: Cenários SIPp
summary: Oito cenários SIPp, com o comando de cada um.
cover_alt: "Dois comandos sipp: um atende na porta 5070, o outro faz uma chamada para 1002."
---

O SIPp executa uma chamada SIP a partir de um arquivo XML. Estes são os cenários com que começo quando testo um PBX, um SBC ou um tronco: uma chamada, o lado que atende, um keepalive, autenticação, DTMF e um teste de carga. O gerador acima reescreve a linha de comando e o XML do cenário escolhido. Ele roda no navegador, e o XML só é baixado se você apertar o botão.

## Como foram conferidos

Cada cenário foi carregado e executado com o SIPp 3.7.2 no localhost, contra uma segunda instância do SIPp no papel da outra ponta: um UAS que atende, ou um que manda o desafio 401 ou 407. Recalculei à mão o digest que o SIPp enviou no cenário de REGISTER, e bateu. O cenário de DTMF com pcap rodou com os arquivos `g711a.pcap` e `dtmf_2833_1.pcap` do repositório do SIPp. Nenhum foi executado contra um PBX, SBC ou operadora reais. Então confira cabeçalhos, codecs e timers com o que a sua plataforma espera. Rode só contra sistemas seus ou com permissão para testar: um teste de carga parece um ataque para qualquer outra pessoa.

## Antes de rodar

O SIPp está nos repositórios do Debian e do Ubuntu como `sip-tester`, e o código-fonte fica em github.com/SIPp/sipp. Para testar um cenário numa máquina só, eu subo o lado que atende num terminal e o que liga em outro. Os dois usam a porta 5060 por padrão, então eu dou portas diferentes:

```bash
sipp -sf uas.xml -i 127.0.0.1 -p 5070
sipp -sf uac.xml -s 1002 -i 127.0.0.1 -p 5071 -m 1 127.0.0.1:5070
```

## Palavras-chave usadas

O SIPp troca as palavras entre colchetes quando envia a mensagem. Estas são as que os cenários usam.

| Palavra-chave | Vira |
| --- | --- |
| `[service]` | a parte de usuário da request URI, definida com `-s` (padrão `service`) |
| `[remote_ip]`, `[remote_port]` | o destino dado no fim da linha de comando |
| `[local_ip]`, `[local_port]` | `-i` e `-p`; sem eles, o SIPp usa o endereço da interface e a porta 5060 |
| `[transport]` | `UDP`, `TCP` ou `TLS`, conforme `-t` |
| `[call_id]`, `[call_number]`, `[branch]`, `[pid]` | gerados por chamada e por mensagem |
| `[media_ip]`, `[media_port]`, `[media_ip_type]`, `[local_ip_type]` | o endereço e a porta escritos no SDP, e `4` ou `6` |
| `[len]` | o tamanho do corpo, para o Content-Length |
| `[peer_tag_param]` | `;tag=` com a tag que o outro lado pôs na última resposta |
| `[last_Via:]`, `[last_From:]`, `[last_To:]`... | o mesmo cabeçalho da última mensagem recebida |
| `[authentication]` | o cabeçalho de digest, montado a partir do último desafio e de `-au` e `-ap` |
| `[field0]`, `[field1]`... | as colunas do arquivo CSV passado com `-inf` |

## Os cenários

Salve cada XML com o nome mostrado acima dele. O chamador em todos os cenários é o usuário `sipp`, e a pausa que representa a duração da chamada é de 5000 ms: o gerador troca os dois.

### UAC: chamada básica

Faz uma chamada: um INVITE com oferta SDP de PCMU, 100, 180 e 183 opcionais, o 200 OK, o ACK, uma pausa de 5 segundos e o BYE. O `rtd="true"` no 200 faz o SIPp medir, nas estatísticas, o tempo do INVITE até o atendimento. O cenário mostra se o servidor roteia a chamada, quanto leva para estabelecer e se o encerramento é limpo. Para trocar o codec, edite as linhas `m=` e `a=rtpmap`.

```xml uac.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAC basic call">
  <send retrans="500">
    <![CDATA[

      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 INVITE
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 0
      a=rtpmap:0 PCMU/8000

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="180" optional="true">
  </recv>
  <recv response="183" optional="true">
  </recv>
  <recv response="200" rtd="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 1 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <pause milliseconds="5000"/>

  <send retrans="500">
    <![CDATA[

      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 2 BYE
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <CallLengthRepartition value="1000, 3000, 5000, 7000, 10000"/>
  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf uac.xml -s 1002 -m 1 203.0.113.10:5060
```

O ACK de um 2xx é uma transação nova, por isso o SIPp dá a ele um branch próprio, como deve ser.

### UAS: atende chamadas

Espera um INVITE, responde 180, espera um segundo e responde 200 OK com SDP. O `retrans="500"` reenvia o 200 até o ACK chegar, como faz um UAS de verdade. Depois espera o BYE e responde. Aponte o PBX ou o tronco para ele quando precisar de algo que atenda. Não envia áudio. Se quiser que o RTP recebido volte, acrescente `-rtp_echo` ao comando.

```xml uas.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAS answering">
  <recv request="INVITE" crlf="true">
  </recv>

  <send>
    <![CDATA[

      SIP/2.0 180 Ringing
      [last_Via:]
      [last_From:]
      [last_To:];tag=[pid]SIPpTag01[call_number]
      [last_Call-ID:]
      [last_CSeq:]
      Contact: <sip:[local_ip]:[local_port];transport=[transport]>
      Content-Length: 0

    ]]>
  </send>

  <pause milliseconds="1000"/>

  <send retrans="500">
    <![CDATA[

      SIP/2.0 200 OK
      [last_Via:]
      [last_Record-Route:]
      [last_From:]
      [last_To:];tag=[pid]SIPpTag01[call_number]
      [last_Call-ID:]
      [last_CSeq:]
      Contact: <sip:[local_ip]:[local_port];transport=[transport]>
      Content-Type: application/sdp
      Content-Length: [len]

      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 0
      a=rtpmap:0 PCMU/8000

    ]]>
  </send>

  <recv request="ACK" optional="true" rtd="true" crlf="true">
  </recv>

  <recv request="BYE">
  </recv>

  <send>
    <![CDATA[

      SIP/2.0 200 OK
      [last_Via:]
      [last_From:]
      [last_To:]
      [last_Call-ID:]
      [last_CSeq:]
      Contact: <sip:[local_ip]:[local_port];transport=[transport]>
      Content-Length: 0

    ]]>
  </send>

  <timewait milliseconds="4000"/>
</scenario>
```

Para rodar:

```bash
sipp -sf uas.xml -i 192.0.2.20 -p 5060
```

### Ping com OPTIONS

Um OPTIONS e um 200 esperado de volta. Com `-r 1 -rp 30000` o SIPp manda um a cada 30 segundos, até parar. Qualquer resposta diferente de 200 conta como chamada falha. Serve de keepalive para um tronco ou de sonda barata a partir de um host de monitoramento. O usuário da request URI é o que o `-s` define. Algumas plataformas só respondem OPTIONS para um usuário conhecido, outras só para o domínio puro. Então adapte a primeira linha.

```xml options.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="OPTIONS ping">
  <send retrans="500">
    <![CDATA[

      OPTIONS sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 OPTIONS
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      Accept: application/sdp
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" rtd="true" crlf="true">
  </recv>

  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf options.xml -s ping -r 1 -rp 30000 -trace_err 203.0.113.10:5060
```

### REGISTER com autenticação digest

Primeiro um REGISTER sem credenciais, e depois um 401 com o desafio (`auth="true"` manda o SIPp guardá-lo). Então o REGISTER de novo, com `[authentication]`, e um 200. O SIPp responde com o usuário de `-au` e a senha de `-ap`. Se o servidor aceitar o primeiro REGISTER sem desafiar, o cenário para no 200 inesperado. Para remover o registro, troque `Expires: 300` por `Expires: 0`.

```xml register.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="REGISTER with digest authentication">
  <send retrans="500">
    <![CDATA[

      REGISTER sip:[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: <sip:sipp@[remote_ip]>;tag=[pid]SIPpTag00[call_number]
      To: <sip:sipp@[remote_ip]>
      Call-ID: [call_id]
      CSeq: 1 REGISTER
      Contact: <sip:sipp@[local_ip]:[local_port]>
      Expires: 300
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="401" auth="true">
  </recv>

  <send retrans="500">
    <![CDATA[

      REGISTER sip:[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: <sip:sipp@[remote_ip]>;tag=[pid]SIPpTag00[call_number]
      To: <sip:sipp@[remote_ip]>
      Call-ID: [call_id]
      CSeq: 2 REGISTER
      Contact: <sip:sipp@[local_ip]:[local_port]>
      Expires: 300
      Max-Forwards: 70
      [authentication]
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf register.xml -au 1001 -ap 's3cret' -m 1 203.0.113.10:5060
```

Testei este cenário com digest MD5. Se o seu servidor pedir outra coisa, leia o `sipp -h` da sua versão.

### INVITE com autenticação 407

Um INVITE, um 407 do proxy, o ACK que fecha essa transação e um segundo INVITE com CSeq 2 levando as credenciais. O SIPp monta o Proxy-Authorization a partir de um 407, e o Authorization a partir de um 401. Então, para um servidor que desafia com 401, só muda a linha `response="407"`. O segundo INVITE mantém o Call-ID e a tag do From, como faz um telefone de verdade.

```xml invite-auth.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAC INVITE with digest authentication">
  <send retrans="500">
    <![CDATA[

      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 INVITE
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 0
      a=rtpmap:0 PCMU/8000

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="407" auth="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 1 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <send retrans="500">
    <![CDATA[

      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 2 INVITE
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      [authentication]
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 0
      a=rtpmap:0 PCMU/8000

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="180" optional="true">
  </recv>
  <recv response="183" optional="true">
  </recv>
  <recv response="200" rtd="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 2 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <pause milliseconds="5000"/>

  <send retrans="500">
    <![CDATA[

      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 3 BYE
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf invite-auth.xml -s 1002 -au 1001 -ap 's3cret' -m 1 203.0.113.10:5060
```

O SIPp põe um branch novo no ACK do 407. A RFC 3261 pede o branch do INVITE ali. Um servidor que compara com rigor pode ignorar esse ACK e retransmitir o 407 até o timer acabar.

### DTMF em RTP com pcap

O SDP oferece PCMA e telephone-event no payload type 101. Depois do ACK, o `play_pcap_audio` envia alguns segundos de áudio G.711 A-law de `pcap/g711a.pcap`. Em seguida envia o dígito 1 como eventos da RFC 4733, vindos de `pcap/dtmf_2833_1.pcap`. Os dois arquivos vêm na pasta `pcap` do código-fonte do SIPp. Os payload types dentro do pcap precisam bater com o que o SDP oferece: 8 e 101 aqui. O SIPp envia os pacotes por um raw socket, então precisa de root ou CAP_NET_RAW. O caminho do pcap é relativo a onde você roda. Serve para testar se um gateway, um SBC ou uma URA enxerga o dígito.

```xml dtmf-pcap.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAC call with DTMF in RTP (RFC 4733)">
  <send retrans="500">
    <![CDATA[

      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 INVITE
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 8 101
      a=rtpmap:8 PCMA/8000
      a=rtpmap:101 telephone-event/8000
      a=fmtp:101 0-15
      a=ptime:20

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="180" optional="true">
  </recv>
  <recv response="183" optional="true">
  </recv>
  <recv response="200" rtd="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 1 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <!-- A few seconds of G.711 A-law audio, then the digits as telephone-event packets. -->
  <nop>
    <action>
      <exec play_pcap_audio="pcap/g711a.pcap"/>
    </action>
  </nop>

  <pause milliseconds="3000"/>

  <nop>
    <action>
      <exec play_pcap_audio="pcap/dtmf_2833_1.pcap"/>
    </action>
  </nop>

  <pause milliseconds="5000"/>

  <send retrans="500">
    <![CDATA[

      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 2 BYE
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sudo sipp -sf dtmf-pcap.xml -s 1002 -i 192.0.2.20 -m 1 203.0.113.10:5060
```

### DTMF em SIP INFO

Envia os dígitos 1, 2 e 3 como INFO, com `Content-Type: application/dtmf-relay` e `Signal=` e `Duration=` no corpo. Espera um 200 depois de cada um. Algumas plataformas ainda usam isso no lugar da RFC 4733. O cenário confere se o INFO é aceito e repassado. Cada INFO tem o seu CSeq, em sequência.

```xml dtmf-info.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAC call with DTMF in SIP INFO">
  <send retrans="500">
    <![CDATA[

      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 INVITE
      Contact: sip:sipp@[local_ip]:[local_port]
      Max-Forwards: 70
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 8 101
      a=rtpmap:8 PCMA/8000
      a=rtpmap:101 telephone-event/8000
      a=fmtp:101 0-15
      a=ptime:20

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="180" optional="true">
  </recv>
  <recv response="183" optional="true">
  </recv>
  <recv response="200" rtd="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 1 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <pause milliseconds="1000"/>

  <send retrans="500">
    <![CDATA[

      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 2 INFO
      Max-Forwards: 70
      Content-Type: application/dtmf-relay
      Content-Length: [len]

      Signal=1
      Duration=160


    ]]>
  </send>
  <recv response="200">
  </recv>

  <pause milliseconds="500"/>

  <send retrans="500">
    <![CDATA[

      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 3 INFO
      Max-Forwards: 70
      Content-Type: application/dtmf-relay
      Content-Length: [len]

      Signal=2
      Duration=160


    ]]>
  </send>
  <recv response="200">
  </recv>

  <pause milliseconds="500"/>

  <send retrans="500">
    <![CDATA[

      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 4 INFO
      Max-Forwards: 70
      Content-Type: application/dtmf-relay
      Content-Length: [len]

      Signal=3
      Duration=160


    ]]>
  </send>
  <recv response="200">
  </recv>

  <pause milliseconds="5000"/>

  <send retrans="500">
    <![CDATA[

      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 5 BYE
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf dtmf-info.xml -s 1002 -m 1 203.0.113.10:5060
```

### Teste de carga com arquivo CSV

É a mesma chamada do primeiro cenário, mas chamador e chamado vêm do arquivo passado com `-inf`. `[field0]` é a primeira coluna e `[field1]` a segunda, uma linha por chamada. A primeira linha do arquivo diz como o SIPp lê: `SEQUENTIAL`, `RANDOM` ou `USER`. `-r` é a taxa de chamadas, `-l` o teto de chamadas simultâneas e `-m` o número de chamadas a executar. Comece baixo e suba o `-r` olhando o destino, não o contrário.

```xml csv-load.xml
<?xml version="1.0" encoding="ISO-8859-1" ?>
<!DOCTYPE scenario SYSTEM "sipp.dtd">

<scenario name="UAC calls from a CSV file">
  <send retrans="500">
    <![CDATA[

      INVITE sip:[field1]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>
      Call-ID: [call_id]
      CSeq: 1 INVITE
      Contact: sip:[field0]@[local_ip]:[local_port]
      Max-Forwards: 70
      Content-Type: application/sdp
      Content-Length: [len]


      v=0
      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]
      s=-
      c=IN IP[media_ip_type] [media_ip]
      t=0 0
      m=audio [media_port] RTP/AVP 0
      a=rtpmap:0 PCMU/8000

    ]]>
  </send>

  <recv response="100" optional="true">
  </recv>
  <recv response="180" optional="true">
  </recv>
  <recv response="183" optional="true">
  </recv>
  <recv response="200" rtd="true">
  </recv>

  <send>
    <![CDATA[

      ACK sip:[field1]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 1 ACK
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <pause milliseconds="5000"/>

  <send retrans="500">
    <![CDATA[

      BYE sip:[field1]@[remote_ip]:[remote_port] SIP/2.0
      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]
      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]
      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>[peer_tag_param]
      Call-ID: [call_id]
      CSeq: 2 BYE
      Max-Forwards: 70
      Content-Length: 0


    ]]>
  </send>

  <recv response="200" crlf="true">
  </recv>

  <CallLengthRepartition value="1000, 3000, 5000, 7000, 10000"/>
  <ResponseTimeRepartition value="10, 20, 30, 50, 100, 200"/>
</scenario>
```

Para rodar:

```bash
sipp -sf csv-load.xml -inf users.csv -r 5 -l 50 -m 500 -trace_err 203.0.113.10:5060
```

users.csv para o comando acima:

```text users.csv
SEQUENTIAL
1001;2001
1002;2002
1003;2003
```

## Taxa de chamadas e limites

| Opção | O que faz |
| --- | --- |
| `-r 5` | inicia 5 chamadas por segundo (padrão 10) |
| `-r 7 -rp 2000` | inicia 7 chamadas a cada 2000 ms |
| `-l 50` | nunca mantém mais de 50 chamadas abertas; a taxa cai até algumas terminarem |
| `-m 500` | para depois de 500 chamadas |
| `-d 3000` | duração em ms de cada `<pause/>` sem `milliseconds` |
| `-timeout 60` | encerra em 60 segundos, aconteça o que acontecer |
| `-nr` | não retransmite em UDP |
| `-t t1`, `-t l1` | TCP e TLS; `u1` é UDP e o padrão |
| `-trace_err` | grava as mensagens inesperadas num arquivo `_errors.log` |
| `-trace_msg` | grava todas as mensagens num arquivo `_messages.log` |

Um cenário que bate no teto de `-l` não está falhando. As chamadas só duram mais do que a taxa supõe. O teto padrão é três vezes a duração da chamada vezes a taxa.

## Limites

Os cenários enviam SIP e, em um caso, RTP pré-gravado. O SIPp não mede qualidade de áudio. O XML foi escrito para o SIPp 3.x; leia o `sipp -h` do build que você usa. O gerador troca só o chamador, o chamado e a duração da chamada no XML; para o resto, edite o arquivo. A senha de `-ap` aparece na lista de processos enquanto o SIPp roda, então use uma conta de teste.

## Referências

- Documentação do SIPp: https://sipp.readthedocs.io/
- Código e arquivos pcap do SIPp: https://github.com/SIPp/sipp
- RFC 3261, SIP, seção 22 para autenticação digest e seção 17 para transações
- RFC 4733, payload RTP para dígitos DTMF (telephone-event)
- RFC 3665, exemplos de fluxo básico de chamada SIP
