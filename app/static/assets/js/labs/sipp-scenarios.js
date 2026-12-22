/* SIPp scenario generator: fills a command line and the XML of one scenario from a small form. The scenarios are the ones
   documented on the page (the catalogue); everything is built in the browser and nothing is uploaded. */
(function (root) {
  "use strict";
  var FS = root.FS || { t: function (s) { return s; }, on: function () {} };
  var USER = /^[A-Za-z0-9._+*#%~-]+$/;
  var TRANSPORT = { udp: "u1", tcp: "t1", tls: "l1" };

  var SCENARIOS = [
    {
      id: "uac", file: "uac.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAC basic call\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 INVITE",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 0",
      "      a=rtpmap:0 PCMU/8000",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"180\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"183\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"200\" rtd=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 1 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <pause milliseconds=\"5000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 2 BYE",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <CallLengthRepartition value=\"1000, 3000, 5000, 7000, 10000\"/>",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "uas", file: "uas.xml", role: "uas", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAS answering\">",
      "  <recv request=\"INVITE\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      SIP/2.0 180 Ringing",
      "      [last_Via:]",
      "      [last_From:]",
      "      [last_To:];tag=[pid]SIPpTag01[call_number]",
      "      [last_Call-ID:]",
      "      [last_CSeq:]",
      "      Contact: <sip:[local_ip]:[local_port];transport=[transport]>",
      "      Content-Length: 0",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <pause milliseconds=\"1000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      SIP/2.0 200 OK",
      "      [last_Via:]",
      "      [last_Record-Route:]",
      "      [last_From:]",
      "      [last_To:];tag=[pid]SIPpTag01[call_number]",
      "      [last_Call-ID:]",
      "      [last_CSeq:]",
      "      Contact: <sip:[local_ip]:[local_port];transport=[transport]>",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 0",
      "      a=rtpmap:0 PCMU/8000",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv request=\"ACK\" optional=\"true\" rtd=\"true\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <recv request=\"BYE\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      SIP/2.0 200 OK",
      "      [last_Via:]",
      "      [last_From:]",
      "      [last_To:]",
      "      [last_Call-ID:]",
      "      [last_CSeq:]",
      "      Contact: <sip:[local_ip]:[local_port];transport=[transport]>",
      "      Content-Length: 0",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <timewait milliseconds=\"4000\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "options", file: "options.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"OPTIONS ping\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      OPTIONS sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 OPTIONS",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Accept: application/sdp",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" rtd=\"true\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "register", file: "register.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"REGISTER with digest authentication\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      REGISTER sip:[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: <sip:sipp@[remote_ip]>;tag=[pid]SIPpTag00[call_number]",
      "      To: <sip:sipp@[remote_ip]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 REGISTER",
      "      Contact: <sip:sipp@[local_ip]:[local_port]>",
      "      Expires: 300",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"401\" auth=\"true\">",
      "  </recv>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      REGISTER sip:[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: <sip:sipp@[remote_ip]>;tag=[pid]SIPpTag00[call_number]",
      "      To: <sip:sipp@[remote_ip]>",
      "      Call-ID: [call_id]",
      "      CSeq: 2 REGISTER",
      "      Contact: <sip:sipp@[local_ip]:[local_port]>",
      "      Expires: 300",
      "      Max-Forwards: 70",
      "      [authentication]",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "invite-auth", file: "invite-auth.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAC INVITE with digest authentication\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 INVITE",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 0",
      "      a=rtpmap:0 PCMU/8000",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"407\" auth=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 1 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 2 INVITE",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      [authentication]",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 0",
      "      a=rtpmap:0 PCMU/8000",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"180\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"183\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"200\" rtd=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 2 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <pause milliseconds=\"5000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 3 BYE",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "dtmf-pcap", file: "dtmf-pcap.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAC call with DTMF in RTP (RFC 4733)\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 INVITE",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 8 101",
      "      a=rtpmap:8 PCMA/8000",
      "      a=rtpmap:101 telephone-event/8000",
      "      a=fmtp:101 0-15",
      "      a=ptime:20",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"180\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"183\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"200\" rtd=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 1 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <!-- A few seconds of G.711 A-law audio, then the digits as telephone-event packets. -->",
      "  <nop>",
      "    <action>",
      "      <exec play_pcap_audio=\"pcap/g711a.pcap\"/>",
      "    </action>",
      "  </nop>",
      "",
      "  <pause milliseconds=\"3000\"/>",
      "",
      "  <nop>",
      "    <action>",
      "      <exec play_pcap_audio=\"pcap/dtmf_2833_1.pcap\"/>",
      "    </action>",
      "  </nop>",
      "",
      "  <pause milliseconds=\"5000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 2 BYE",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "dtmf-info", file: "dtmf-info.xml", role: "uac", csv: false,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAC call with DTMF in SIP INFO\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 INVITE",
      "      Contact: sip:sipp@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 8 101",
      "      a=rtpmap:8 PCMA/8000",
      "      a=rtpmap:101 telephone-event/8000",
      "      a=fmtp:101 0-15",
      "      a=ptime:20",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"180\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"183\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"200\" rtd=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 1 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <pause milliseconds=\"1000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 2 INFO",
      "      Max-Forwards: 70",
      "      Content-Type: application/dtmf-relay",
      "      Content-Length: [len]",
      "",
      "      Signal=1",
      "      Duration=160",
      "",
      "",
      "    ]]>",
      "  </send>",
      "  <recv response=\"200\">",
      "  </recv>",
      "",
      "  <pause milliseconds=\"500\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 3 INFO",
      "      Max-Forwards: 70",
      "      Content-Type: application/dtmf-relay",
      "      Content-Length: [len]",
      "",
      "      Signal=2",
      "      Duration=160",
      "",
      "",
      "    ]]>",
      "  </send>",
      "  <recv response=\"200\">",
      "  </recv>",
      "",
      "  <pause milliseconds=\"500\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INFO sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 4 INFO",
      "      Max-Forwards: 70",
      "      Content-Type: application/dtmf-relay",
      "      Content-Length: [len]",
      "",
      "      Signal=3",
      "      Duration=160",
      "",
      "",
      "    ]]>",
      "  </send>",
      "  <recv response=\"200\">",
      "  </recv>",
      "",
      "  <pause milliseconds=\"5000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      BYE sip:[service]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: sipp <sip:sipp@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [service] <sip:[service]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 5 BYE",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    },
    {
      id: "csv-load", file: "csv-load.xml", role: "uac", csv: true,
      xml: [
      "<?xml version=\"1.0\" encoding=\"ISO-8859-1\" ?>",
      "<!DOCTYPE scenario SYSTEM \"sipp.dtd\">",
      "",
      "<scenario name=\"UAC calls from a CSV file\">",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      INVITE sip:[field1]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>",
      "      Call-ID: [call_id]",
      "      CSeq: 1 INVITE",
      "      Contact: sip:[field0]@[local_ip]:[local_port]",
      "      Max-Forwards: 70",
      "      Content-Type: application/sdp",
      "      Content-Length: [len]",
      "",
      "",
      "      v=0",
      "      o=user1 53655765 2353687637 IN IP[local_ip_type] [local_ip]",
      "      s=-",
      "      c=IN IP[media_ip_type] [media_ip]",
      "      t=0 0",
      "      m=audio [media_port] RTP/AVP 0",
      "      a=rtpmap:0 PCMU/8000",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"100\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"180\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"183\" optional=\"true\">",
      "  </recv>",
      "  <recv response=\"200\" rtd=\"true\">",
      "  </recv>",
      "",
      "  <send>",
      "    <![CDATA[",
      "",
      "      ACK sip:[field1]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 1 ACK",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <pause milliseconds=\"5000\"/>",
      "",
      "  <send retrans=\"500\">",
      "    <![CDATA[",
      "",
      "      BYE sip:[field1]@[remote_ip]:[remote_port] SIP/2.0",
      "      Via: SIP/2.0/[transport] [local_ip]:[local_port];branch=[branch]",
      "      From: [field0] <sip:[field0]@[local_ip]:[local_port]>;tag=[pid]SIPpTag00[call_number]",
      "      To: [field1] <sip:[field1]@[remote_ip]:[remote_port]>[peer_tag_param]",
      "      Call-ID: [call_id]",
      "      CSeq: 2 BYE",
      "      Max-Forwards: 70",
      "      Content-Length: 0",
      "",
      "",
      "    ]]>",
      "  </send>",
      "",
      "  <recv response=\"200\" crlf=\"true\">",
      "  </recv>",
      "",
      "  <CallLengthRepartition value=\"1000, 3000, 5000, 7000, 10000\"/>",
      "  <ResponseTimeRepartition value=\"10, 20, 30, 50, 100, 200\"/>",
      "</scenario>",
      ].join("\n") + "\n",
    }
  ];

  function find(id) {
    for (var i = 0; i < SCENARIOS.length; i++) if (SCENARIOS[i].id === id) return SCENARIOS[i];
    return null;
  }

  /* one shell argument: bare when it is safe, otherwise in single quotes with every ' written as '\'' */
  function quote(value) {
    var v = String(value);
    return /^[A-Za-z0-9_@%+=:,.\/-]+$/.test(v) ? v : "'" + v.replace(/'/g, "'\\''") + "'";
  }

  function fill(text, vars) {
    return text.replace(/\{(\w+)\}/g, function (all, k) { return vars[k] != null ? vars[k] : all; });
  }

  function whole(value, option, max, errors) {
    var v = String(value == null ? "" : value).trim();
    if (!v) return null;
    if (!/^\d+$/.test(v) || +v < 1 || +v > max) {
      errors.push(fill(FS.t("{option} must be a whole number from 1 to {max}."), { option: option, max: max }));
      return null;
    }
    return +v;
  }

  function buildCommand(o) {
    var s = find(o.scenario), errors = [], notes = [], parts, target = String(o.target || "").trim();
    if (!s) return { command: "", errors: [FS.t("Choose a scenario.")], notes: [] };
    parts = ["sipp", "-sf", s.file];
    var transport = TRANSPORT[o.transport] ? o.transport : "udp";
    if (transport !== "udp") parts.push("-t", TRANSPORT[transport]);
    var ip = String(o.localIp || "").trim();
    if (ip) {
      if (!/^[0-9A-Fa-f:.]+$/.test(ip)) errors.push(FS.t("The local IP address is not valid."));
      else parts.push("-i", quote(ip));
    }
    var lport = whole(o.localPort, "-p", 65535, errors);
    if (lport) parts.push("-p", lport);
    if (s.role === "uac") {
      var callee = String(o.callee || "").trim();
      if (callee && !s.csv) {
        if (!USER.test(callee)) errors.push(FS.t("The callee may only use letters, digits and . _ + * # % ~ -"));
        else parts.push("-s", quote(callee));
      }
      var user = String(o.authUser || ""), pass = String(o.authPass || "");
      if (/[\r\n\u0000]/.test(user + pass)) errors.push(FS.t("The authentication fields cannot hold line breaks."));
      else {
        if (user) parts.push("-au", quote(user));
        if (pass) parts.push("-ap", quote(pass));
      }
      if (s.csv) parts.push("-inf", "users.csv");
      var rate = whole(o.rate, "-r", 100000, errors), limit = whole(o.limit, "-l", 1000000, errors);
      if (rate) parts.push("-r", rate);
      if (limit) parts.push("-l", limit);
    }
    var total = whole(o.total, "-m", 100000000, errors);
    if (total) parts.push("-m", total);
    if (o.traceErr) parts.push("-trace_err");
    if (o.traceMsg) parts.push("-trace_msg");
    if (s.role === "uac") {
      if (!target) errors.push(FS.t("The target host:port is required."));
      else if (!/^(?:[A-Za-z0-9][A-Za-z0-9.-]*|\[[0-9A-Fa-f:.]+\])(?::\d{1,5})?$/.test(target)) errors.push(FS.t("The target is not a valid host or host:port."));
      else parts.push(quote(target));
    }
    if (transport === "tls") notes.push(FS.t("TLS: SIPp reads its certificate and key from cacert.pem and cakey.pem in the current directory (options -tls_cert and -tls_key change that)."));
    if (s.id === "dtmf-pcap") notes.push(FS.t("This scenario plays pcap files: run it from SIPp's own directory (or copy its pcap folder next to the XML) and as root, or with CAP_NET_RAW."));
    if (s.csv) notes.push(FS.t("Save the CSV sample below as users.csv next to the XML."));
    if (s.id === "register" || s.id === "invite-auth") notes.push(FS.t("The password is visible in the process list while SIPp runs. Use a test account."));
    return { command: parts.join(" "), errors: errors, notes: notes };
  }

  function buildXml(o) {
    var s = find(o.scenario), xml, caller = String(o.caller || "").trim(), seconds = String(o.duration == null ? "" : o.duration).trim();
    if (!s) return "";
    xml = s.xml;
    if (caller && USER.test(caller) && !s.csv) xml = xml.replace(/sip:sipp@/g, "sip:" + caller + "@").replace(/From: sipp </g, "From: " + caller + " <");
    if (/^\d+$/.test(seconds) && +seconds <= 86400) xml = xml.replace(/milliseconds="5000"/g, 'milliseconds="' + +seconds * 1000 + '"');
    return xml;
  }

  function callerError(o) {
    var caller = String(o.caller || "").trim();
    return caller && !USER.test(caller) ? FS.t("The caller may only use letters, digits and . _ + * # % ~ -") : "";
  }

  function durationError(o) {
    var d = String(o.duration == null ? "" : o.duration).trim();
    return d && (!/^\d+$/.test(d) || +d > 86400) ? FS.t("The call duration must be a whole number of seconds, 0 to 86400.") : "";
  }

  function csvSample(o) {
    var a = String(o.caller || "").trim(), b = String(o.callee || "").trim();
    return "SEQUENTIAL\n" + (USER.test(a) ? a : "1001") + ";" + (USER.test(b) ? b : "2001") + "\n1002;2002\n1003;2003\n";
  }

  var api = { SCENARIOS: SCENARIOS, buildCommand: buildCommand, buildXml: buildXml, csvSample: csvSample, quote: quote, callerError: callerError, durationError: durationError };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sipp-scenarios"]');
    if (!lab) return;
    var form = lab.querySelector("form"), out = lab.querySelector("[data-out]"), error = lab.querySelector("[data-error]");
    var cmd = lab.querySelector("[data-command]"), xmlBox = lab.querySelector("[data-xml]"), csv = lab.querySelector("[data-csv]"), csvWrap = lab.querySelector("[data-csv-wrap]");
    var notes = lab.querySelector("[data-notes]"), canCopy = !!(navigator.clipboard && navigator.clipboard.writeText), current = null;

    function values() {
      var o = {};
      Array.prototype.forEach.call(form.elements, function (el) {
        if (el.name) o[el.name] = el.type === "checkbox" ? el.checked : el.value;
      });
      return o;
    }

    function render() {
      var o = values(), built = buildCommand(o), errors = built.errors.slice(), extra = [callerError(o), durationError(o)];
      extra.forEach(function (e) { if (e) errors.push(e); });
      error.textContent = errors.join(" ");
      out.hidden = !!errors.length && !built.command;
      if (out.hidden) return;
      current = { command: built.command, xml: buildXml(o), file: find(o.scenario).file };
      cmd.textContent = built.command;
      xmlBox.textContent = current.xml;
      csvWrap.hidden = !find(o.scenario).csv;
      csv.textContent = csvSample(o);
      notes.replaceChildren();
      built.notes.forEach(function (n) { var li = document.createElement("li"); li.textContent = n; notes.appendChild(li); });
    }

    function copyFrom(button, text) {
      navigator.clipboard.writeText(text()).then(function () {
        var was = button.textContent;
        button.textContent = FS.t("Copied");
        setTimeout(function () { button.textContent = was; }, 1500);
      }, function () { error.textContent = FS.t("Could not copy. Select the text and copy it by hand."); });
    }

    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (ev) { ev.preventDefault(); render(); });
    Array.prototype.forEach.call(lab.querySelectorAll("[data-copy]"), function (b) {
      b.hidden = !canCopy;
      b.addEventListener("click", function () { if (current) copyFrom(b, function () { return current[b.getAttribute("data-copy")]; }); });
    });
    lab.querySelector("[data-download]").addEventListener("click", function () {
      if (!current) return;
      var url = URL.createObjectURL(new Blob([current.xml], { type: "application/xml" })), a = document.createElement("a");
      a.href = url;
      a.download = current.file;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    });
    render();
  });
})(typeof self !== "undefined" ? self : this);
