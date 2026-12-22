---
title: SIP Message Parser
summary: Reads a raw SIP message and explains each header.
cover: assets/cover.png
cover_alt: "A SIP INVITE with its Via, From, To, Call-ID, CSeq and Contact headers."
created: 2026-12-21
status: draft
category: voice
tags: [SIP]
series: labs
part: 2
tool: sip-message-parser
---

## What it reads

Paste one SIP message and the tool lists its headers in the order they arrived. The message can come from sngrep, Wireshark, a pcap export or a log: the request line or status line, the headers, an empty line and the body.

Before listing them, it:

- expands the compact forms: `v` is Via, `f` From, `t` To, `i` Call-ID, `m` Contact, `l` Content-Length, `c` Content-Type, `k` Supported, `s` Subject, `e` Content-Encoding, plus the ones added by later RFCs such as `o` Event and `r` Refer-To
- joins folded lines
- splits headers that carry lists (Via, Contact, Route, Record-Route, Allow, Supported…) into one value per line

Below the list comes what I look at first when I read a trace: each Via hop, From and To with their tags, CSeq, Call-ID, Max-Forwards, Contact, the route set, the body and its length.

Authentication headers are shown in full, including the digest `response`, because you pasted them yourself. Nothing leaves the page: no request, no storage, no URL state.

## What the checks mean

- Mandatory headers. A request must have To, From, CSeq, Call-ID, Max-Forwards and Via (RFC 3261 §8.1.1). A response needs the same except Max-Forwards (§8.2.6). If one is missing, most stacks reject the message, sometimes with a 400 and sometimes silently.
- CSeq method. In a request the method in CSeq must be the one in the request line. When they differ, it is usually a B2BUA or a script that rewrote one and forgot the other.
- Via and the branch. Every Via needs a `branch`. A branch made by an RFC 3261 element starts with the magic cookie `z9hG4bK`. Without the cookie, the transaction is matched with the old RFC 2543 rules, and many servers no longer implement them. `rport` with no value asks for the answer on the source port. With a value, the server filled it in. If `received` differs from the host in sent-by, someone is behind NAT or an address was rewritten on the way. That is where most one-way registrations start.
- From tag. A request must carry a tag in From. The tag in To says whether the request is inside a dialog. With a tag it is a re-INVITE, BYE or UPDATE. Without one, the request starts a dialog or stands alone (OPTIONS, REGISTER).
- To tag in responses. Every response except 100 Trying should have a tag in To, and a 2xx must (§8.2.6.2). A 200 OK without it breaks the dialog, because the ACK and the BYE have nothing to match.
- Contact. An INVITE and the 2xx that answers it need a Contact. It is the remote target of the dialog, where the next in-dialog request goes. A Contact with a private address in a call that crosses NAT is a common reason for a BYE or re-INVITE that never arrives.
- Route and Record-Route. An entry with `lr` is a loose router. Without it the hop is a strict router (RFC 2543) and rewrites the Request-URI, which a modern proxy does not expect.
- Content-Length. The tool counts the real bytes of the body and compares them with the header. When you paste, the browser turns line breaks into LF, so I count each one as CRLF, as on the wire. If the numbers differ by exactly one final line break, the paste probably lost it. Over TCP and TLS Content-Length is mandatory, because it is the only way the receiver knows where the message ends. Over UDP, SCTP and WebSocket the transport keeps message boundaries (RFC 7118 §5). There it may be absent, and the body is the rest of the message.
- Content-Type. A message with a body needs one (§20.15). When it is `application/sdp`, the tool links to the SDP Inspector, where you can paste the body.
- Max-Forwards 0. A proxy answers 483 Too Many Hops. It usually means a loop.
- Authentication. A digest challenge without `algorithm` means MD5. A 401 needs WWW-Authenticate and a 407 needs Proxy-Authenticate.

## Limits

It parses one message at a time and does not follow a call. So it cannot tell:

- whether a CSeq is the right next number
- whether a branch is reused
- whether the Call-ID of the response matches an earlier request

It also does not compute or verify digest responses, and does not parse multipart bodies, it only shows them as text. The grammar of each header value is read loosely. An odd value is shown as it is, and flagged only when I know the rule.

## References

- [RFC 3261](https://www.rfc-editor.org/rfc/rfc3261) §7 (messages), §8.1.1 and §8.2.6 (mandatory headers), §18.3 (framing), §20 (header fields)
- [RFC 3263](https://www.rfc-editor.org/rfc/rfc3263), locating SIP servers
- [RFC 3581](https://www.rfc-editor.org/rfc/rfc3581), `rport`
- [RFC 7118](https://www.rfc-editor.org/rfc/rfc7118) §5, SIP over WebSocket
- [RFC 3265](https://www.rfc-editor.org/rfc/rfc3265) and [RFC 3515](https://www.rfc-editor.org/rfc/rfc3515), the compact forms for Event and Refer-To
