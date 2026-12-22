---
title: SIPp scenarios
summary: Eight SIPp scenarios, each with its command.
cover: assets/cover.png
cover_alt: "Two sipp commands: one answers on port 5070, the other places one call to 1002."
created: 2026-12-21
status: draft
category: voice
tags: [SIP, SIPp]
series: labs
part: 9
tool: sipp-scenarios
---

SIPp plays a SIP call from an XML file. These are the scenarios I start from when I test a PBX, an SBC or a trunk: a call, an answering side, a keepalive, authentication, DTMF and a load run. The generator above rewrites the command line and the XML of the scenario you pick. It runs in your browser, and the XML is only downloaded if you press the button.

## How they were checked

Each scenario was loaded and run with SIPp 3.7.2 on localhost, against a second SIPp instance acting as the other side: a UAS that answers the call, or one that sends a 401 or 407 challenge. I recomputed by hand the digest that SIPp sent in the REGISTER scenario, and it matched. The DTMF scenario with pcap ran with the `g711a.pcap` and `dtmf_2833_1.pcap` files from the SIPp repository. None of them was run against a real PBX, SBC or carrier, so check headers, codecs and timers against what your platform expects. Run them only against systems you own or have permission to test: a load run looks like an attack to anyone else.

## Before you run

SIPp is in the Debian and Ubuntu archives as `sip-tester`, and the source is at github.com/SIPp/sipp. To try a scenario on one machine, I start the answering side in one terminal and the caller in another. Both default to port 5060, so I give them different ports:

```bash
sipp -sf uas.xml -i 127.0.0.1 -p 5070
sipp -sf uac.xml -s 1002 -i 127.0.0.1 -p 5071 -m 1 127.0.0.1:5070
```

## Keywords used

SIPp replaces the words in square brackets when it sends a message. These are the ones the scenarios use.

| Keyword | Replaced with |
| --- | --- |
| `[service]` | the user part of the request URI, set with `-s` (default `service`) |
| `[remote_ip]`, `[remote_port]` | the target given at the end of the command line |
| `[local_ip]`, `[local_port]` | `-i` and `-p`; without them, SIPp picks the address of the interface and port 5060 |
| `[transport]` | `UDP`, `TCP` or `TLS`, from `-t` |
| `[call_id]`, `[call_number]`, `[branch]`, `[pid]` | generated per call and per message |
| `[media_ip]`, `[media_port]`, `[media_ip_type]`, `[local_ip_type]` | the address and port written in the SDP, and `4` or `6` |
| `[len]` | the length of the body, for Content-Length |
| `[peer_tag_param]` | `;tag=` with the tag the other side put in its last response |
| `[last_Via:]`, `[last_From:]`, `[last_To:]`... | the same header from the last message received |
| `[authentication]` | the digest header, built from the last challenge and from `-au` and `-ap` |
| `[field0]`, `[field1]`... | the columns of the CSV file given with `-inf` |

## The scenarios

Save each XML with the name shown above it. The caller in every scenario is the user `sipp`, and the pause that stands for the call duration is 5000 ms: the generator replaces both.

### UAC: basic call

It places one call: an INVITE with an SDP offer for PCMU, optional 100, 180 and 183, the 200 OK, the ACK, a pause of 5 seconds and the BYE. `rtd="true"` on the 200 makes SIPp report the time from INVITE to answer in its statistics. The run shows whether the server routes the call, how long setup takes and whether teardown is clean. To change the codec, edit the `m=` and `a=rtpmap` lines.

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

Run it:

```bash
sipp -sf uac.xml -s 1002 -m 1 203.0.113.10:5060
```

The ACK to a 2xx is a new transaction, so SIPp gives it its own branch, as it should.

### UAS: answers calls

It waits for an INVITE, answers 180, waits one second and answers 200 OK with an SDP. `retrans="500"` resends the 200 until the ACK arrives, as a real UAS does. Then it waits for the BYE and answers it. Point your PBX or trunk at it when you need something that picks up. It sends no audio. If you want the RTP it receives sent back, add `-rtp_echo` to the command.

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

Run it:

```bash
sipp -sf uas.xml -i 192.0.2.20 -p 5060
```

### OPTIONS ping

One OPTIONS and a 200 expected back. With `-r 1 -rp 30000` SIPp sends one every 30 seconds until you stop it. Anything other than a 200 counts as a failed call. It works as a keepalive for a trunk, or as a cheap probe from a monitoring host. The request URI user is whatever `-s` says. Some platforms answer OPTIONS only for a known user, others only for a bare domain, so adapt the first line.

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

Run it:

```bash
sipp -sf options.xml -s ping -r 1 -rp 30000 -trace_err 203.0.113.10:5060
```

### REGISTER with digest authentication

REGISTER without credentials first, then a 401 with the challenge (`auth="true"` tells SIPp to keep it). Then REGISTER again with `[authentication]`, and a 200. SIPp answers with the username from `-au` and the password from `-ap`. If the server accepts the first REGISTER without challenging, the scenario stops on the unexpected 200. For an unregister, change `Expires: 300` to `Expires: 0`.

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

Run it:

```bash
sipp -sf register.xml -au 1001 -ap 's3cret' -m 1 203.0.113.10:5060
```

I tested this scenario with MD5 digest. If your server asks for something else, read `sipp -h` for your version.

### INVITE with 407 authentication

An INVITE, a 407 from the proxy, the ACK that closes that transaction, and a second INVITE with CSeq 2 carrying the credentials. SIPp builds Proxy-Authorization from a 407 and Authorization from a 401. So for a server that challenges with 401, only the `response="407"` line changes. The second INVITE keeps the Call-ID and the From tag, as a real phone does.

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

Run it:

```bash
sipp -sf invite-auth.xml -s 1002 -au 1001 -ap 's3cret' -m 1 203.0.113.10:5060
```

SIPp puts a new branch on the ACK to the 407. RFC 3261 wants the branch of the INVITE there. A server that matches strictly may ignore that ACK and retransmit the 407 until its timer ends.

### DTMF in RTP with a pcap

The SDP offers PCMA and telephone-event on payload type 101. After the ACK, `play_pcap_audio` sends a few seconds of G.711 A-law audio from `pcap/g711a.pcap`. Then it sends the digit 1 as RFC 4733 events, from `pcap/dtmf_2833_1.pcap`. Both files ship in the `pcap` directory of the SIPp source. The payload types inside the pcap have to match what the SDP offers: 8 and 101 here. SIPp sends the packets through a raw socket, so it needs root or CAP_NET_RAW. The pcap path is relative to where you run it. Use this to test whether a gateway, an SBC or an IVR sees the digit.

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

Run it:

```bash
sudo sipp -sf dtmf-pcap.xml -s 1002 -i 192.0.2.20 -m 1 203.0.113.10:5060
```

### DTMF in SIP INFO

It sends the digits 1, 2 and 3 as INFO requests with `Content-Type: application/dtmf-relay`, and `Signal=` and `Duration=` in the body. It waits for a 200 after each one. Some platforms still use this instead of RFC 4733. It checks that the INFO is accepted and passed on. Each INFO has its own CSeq, in sequence.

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

Run it:

```bash
sipp -sf dtmf-info.xml -s 1002 -m 1 203.0.113.10:5060
```

### Load test with a CSV file

The same call as the first scenario. The difference is that caller and callee come from the file given with `-inf`: `[field0]` is the first column and `[field1]` the second, one line per call. The first line of the file says how SIPp reads it: `SEQUENTIAL`, `RANDOM` or `USER`. `-r` is the call rate, `-l` the cap on simultaneous calls and `-m` the number of calls to run. Start low and raise `-r` while you watch the target, not the other way round.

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

Run it:

```bash
sipp -sf csv-load.xml -inf users.csv -r 5 -l 50 -m 500 -trace_err 203.0.113.10:5060
```

users.csv for the command above:

```text users.csv
SEQUENTIAL
1001;2001
1002;2002
1003;2003
```

## Call rate and limits

| Option | What it does |
| --- | --- |
| `-r 5` | start 5 calls per second (default 10) |
| `-r 7 -rp 2000` | start 7 calls every 2000 ms |
| `-l 50` | never have more than 50 calls open; the rate drops until some end |
| `-m 500` | stop after 500 calls |
| `-d 3000` | length in ms of every `<pause/>` that has no `milliseconds` |
| `-timeout 60` | quit after 60 seconds, whatever happened |
| `-nr` | do not retransmit over UDP |
| `-t t1`, `-t l1` | TCP and TLS; `u1` is UDP and the default |
| `-trace_err` | write unexpected messages to a `_errors.log` file |
| `-trace_msg` | write every message to a `_messages.log` file |

A scenario that reaches the cap in `-l` is not failing. It only means calls last longer than the rate expects. The default cap is three times the call duration times the rate.

## Limits

The scenarios send SIP and, in one case, pre-recorded RTP. SIPp does not measure audio quality. The XML was written for SIPp 3.x; read `sipp -h` on the build you use. The generator replaces only the caller, the callee and the call duration in the XML; for anything else, edit the file. The password in `-ap` is visible in the process list while SIPp runs, so use a test account.

## References

- SIPp documentation: https://sipp.readthedocs.io/
- SIPp source and pcap files: https://github.com/SIPp/sipp
- RFC 3261, SIP, section 22 for digest authentication and section 17 for transactions
- RFC 4733, RTP payload for DTMF digits (telephone-event)
- RFC 3665, SIP basic call flow examples
