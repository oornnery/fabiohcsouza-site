const test = require("node:test");
const assert = require("node:assert");
const { parse, addr, splitTop, utf8len } = require("../../app/static/assets/js/labs/sip-message-parser.js");

const crlf = (s) => s.replace(/\n/g, "\r\n");
const has = (r, level, re) => r.problems.some((p) => p.level === level && re.test(p.msg));
const errors = (r) => r.problems.filter((p) => p.level !== "info");
const hdr = (r, name) => r.headers.filter((h) => h.canon === name);

const SDP = "v=0\no=alice 1 1 IN IP4 192.0.2.10\ns=-\nc=IN IP4 192.0.2.10\nt=0 0\nm=audio 49170 RTP/AVP 0\na=rtpmap:0 PCMU/8000\n";
const SDP_LEN = utf8len(crlf(SDP));
const INVITE = (extra = "", body = SDP, len = SDP_LEN) => crlf(
  `INVITE sip:bob@example.com SIP/2.0
Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK776asdhds;rport
Max-Forwards: 70
From: "Alice" <sip:alice@example.com>;tag=1928301774
To: <sip:bob@example.com>
Call-ID: a84b4c76e66710@192.0.2.10
CSeq: 314159 INVITE
Contact: <sip:alice@192.0.2.10:5060>
${extra}Content-Type: application/sdp
Content-Length: ${len}

${body}`);

test("a well-formed INVITE has no problems", () => {
  const r = parse(INVITE());
  assert.equal(r.kind, "request");
  assert.deepEqual(r.startLine, { method: "INVITE", uri: "sip:bob@example.com", version: "SIP/2.0" });
  assert.deepEqual(errors(r), [], JSON.stringify(r.problems));
  assert.equal(r.lineEnding, "crlf");
  assert.equal(r.body.declared, SDP_LEN);
  assert.equal(r.body.length, SDP_LEN);
  assert.equal(r.body.sdp, true);
  assert.equal(r.details.from.tag, "1928301774");
  assert.equal(r.details.from.display, "Alice");
  assert.equal(r.details.to.tag, null);
  assert.deepEqual(r.details.cseq, { number: 314159, method: "INVITE" });
  assert.equal(r.details.callId, "a84b4c76e66710@192.0.2.10");
  assert.equal(r.details.maxForwards, "70");
  assert.equal(r.details.contact[0].uri, "sip:alice@192.0.2.10:5060");
});

test("Via: transport, sent-by, branch cookie, rport and received", () => {
  const r = parse(INVITE().replace("branch=z9hG4bK776asdhds;rport", "branch=z9hG4bK776asdhds;rport=5062;received=203.0.113.7"));
  const v = r.details.via[0];
  assert.equal(v.transport, "UDP");
  assert.equal(v.host, "192.0.2.10");
  assert.equal(v.port, 5060);
  assert.equal(v.cookie, true);
  assert.equal(v.rport, "5062");
  assert.equal(v.received, "203.0.113.7");
  assert.ok(has(r, "info", /behind NAT/));
  assert.equal(parse(INVITE()).details.via[0].rport, "");
  const v6 = parse(INVITE().replace("192.0.2.10:5060;branch", "[2001:db8::10]:5060;branch")).details.via[0];
  assert.equal(v6.host, "2001:db8::10");
  assert.equal(v6.port, 5060);
});

test("Via problems: no branch, no magic cookie, bad shape", () => {
  assert.ok(has(parse(INVITE().replace(";branch=z9hG4bK776asdhds", "")), "error", /no branch/));
  assert.ok(has(parse(INVITE().replace("z9hG4bK776asdhds", "776asdhds")), "warn", /z9hG4bK/));
  assert.ok(has(parse(INVITE().replace("SIP/2.0/UDP 192.0.2.10:5060", "garbage")), "error", /not in the form/));
  assert.ok(has(parse(INVITE().replace("SIP/2.0/UDP", "SIP/3.0/UDP")), "error", /SIP\/2.0/));
  assert.equal(parse(INVITE().replace("z9hG4bK776", "z9hg4bk776")).details.via[0].cookie, false);
});

test("several Via values on one line or on several lines keep their order", () => {
  const one = parse(INVITE().replace("Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK776asdhds;rport", "Via: SIP/2.0/UDP 198.51.100.1;branch=z9hG4bKaaa, SIP/2.0/TCP 192.0.2.10:5060;branch=z9hG4bKbbb"));
  assert.deepEqual(one.details.via.map((v) => v.transport + " " + v.host), ["UDP 198.51.100.1", "TCP 192.0.2.10"]);
  assert.equal(hdr(one, "Via")[0].values.length, 2);
  const two = parse(INVITE("Via: SIP/2.0/UDP 198.51.100.1;branch=z9hG4bKaaa\n".replace(/\n/, "\n")));
  assert.equal(two.details.via.length, 2);
});

test("compact headers are expanded", () => {
  const r = parse(crlf(`INVITE sip:bob@example.com SIP/2.0
v: SIP/2.0/UDP 192.0.2.10;branch=z9hG4bKx
f: <sip:alice@example.com>;tag=1
t: <sip:bob@example.com>
i: abc@192.0.2.10
CSeq: 1 INVITE
Max-Forwards: 70
m: <sip:alice@192.0.2.10>
c: application/sdp
k: 100rel, timer
s: hello
e: gzip
l: 0

`));
  const names = r.headers.map((h) => h.canon);
  assert.deepEqual(names, ["Via", "From", "To", "Call-ID", "CSeq", "Max-Forwards", "Contact", "Content-Type", "Supported", "Subject", "Content-Encoding", "Content-Length"]);
  assert.equal(r.headers[0].compact, true);
  assert.equal(r.headers[4].compact, false);
  assert.deepEqual(hdr(r, "Supported")[0].values, ["100rel", "timer"]);
  assert.equal(r.details.callId, "abc@192.0.2.10");
  assert.deepEqual(errors(r), []);
  assert.equal(parse("OPTIONS sip:a SIP/2.0\nZ: 1\n").problems.some((p) => /one-letter/.test(p.msg)), true);
});

test("folded lines are joined and header names are case-insensitive", () => {
  const r = parse(crlf(`OPTIONS sip:example.com SIP/2.0
via: SIP/2.0/UDP 192.0.2.10:5060
 ;branch=z9hG4bKfold
cALL-id: x
\tcontinued
Subject: a
  b
`));
  assert.equal(r.details.via[0].branch, "z9hG4bKfold");
  assert.equal(hdr(r, "Call-ID")[0].value, "x continued");
  assert.equal(hdr(r, "Subject")[0].value, "a b");
  assert.equal(hdr(r, "Call-ID")[0].folded, true);
});

test("multi-value headers respect quotes and angle brackets", () => {
  assert.deepEqual(splitTop('"Smith, A" <sip:a@x;p=1,2>, <sip:b@y>', ","), ['"Smith, A" <sip:a@x;p=1,2>', "<sip:b@y>"]);
  const r = parse(INVITE("Record-Route: <sip:198.51.100.1;lr>, <sip:198.51.100.2>\nAllow: INVITE, ACK, BYE\n"));
  assert.deepEqual(r.details.recordRoute.map((a) => a.lr), [true, false]);
  assert.ok(has(r, "info", /strict router/));
  assert.deepEqual(hdr(r, "Allow")[0].values, ["INVITE", "ACK", "BYE"]);
  const c = parse(INVITE().replace("Contact: <sip:alice@192.0.2.10:5060>", 'Contact: "A, B" <sip:a@192.0.2.10>;q=0.5, <sip:a@198.51.100.4>;expires=60'));
  assert.equal(c.details.contact.length, 2);
  assert.equal(c.details.contact[0].display, "A, B");
  assert.equal(c.details.contact[1].params[0].name, "expires");
  assert.equal(parse(INVITE().replace("<sip:alice@192.0.2.10:5060>", "*")).details.contact[0].star, true);
});

test("addr reads display name, uri and parameters", () => {
  assert.deepEqual(addr('"Alice" <sip:a@x>;tag=1'), { display: "Alice", uri: "sip:a@x", params: [{ name: "tag", value: "1" }] });
  assert.deepEqual(addr("sip:a@x;tag=2"), { display: null, uri: "sip:a@x", params: [{ name: "tag", value: "2" }] });
  assert.equal(addr("Bob <sip:b@x>").display, "Bob");
});

test("mandatory headers by kind of message", () => {
  const r = parse("INVITE sip:bob@example.com SIP/2.0\nFrom: <sip:a@x>;tag=1\n");
  for (const h of ["To", "CSeq", "Call-ID", "Max-Forwards", "Via"]) assert.ok(has(r, "error", new RegExp("Missing " + h + ",")), h);
  assert.ok(!has(r, "error", /Missing From/));
  const resp = parse("SIP/2.0 200 OK\nFrom: <sip:a@x>;tag=1\n");
  assert.ok(has(resp, "error", /Missing Via/));
  assert.ok(!has(resp, "error", /Missing Max-Forwards/));
});

test("CSeq method must match the request method", () => {
  assert.ok(has(parse(INVITE().replace("314159 INVITE", "314159 BYE")), "error", /CSeq method \(BYE\) differs/));
  assert.ok(has(parse(INVITE().replace("314159 INVITE", "abc")), "error", /CSeq is not/));
  assert.ok(has(parse(INVITE().replace("314159 INVITE", "4294967295 INVITE")), "warn", /2\^31/));
  assert.ok(!has(parse(INVITE().replace("314159 INVITE", "2147483647 INVITE")), "warn", /2\^31/));
});

test("From tag, Max-Forwards, Call-ID, duplicates", () => {
  assert.ok(has(parse(INVITE().replace(";tag=1928301774", "")), "error", /From has no tag/));
  assert.ok(has(parse(INVITE().replace("Max-Forwards: 70", "Max-Forwards: 0")), "warn", /483/));
  assert.ok(has(parse(INVITE().replace("Max-Forwards: 70", "Max-Forwards: 300")), "error", /0 to 255/));
  assert.ok(has(parse(INVITE().replace("Call-ID: a84b4c76e66710@192.0.2.10", "Call-ID:")), "error", /Call-ID is empty/));
  assert.ok(has(parse(INVITE("Call-ID: other\n")), "warn", /Call-ID appears 2 times/));
  assert.ok(has(parse(INVITE().replace("sip:alice@example.com", "http://example.com")), "warn", /not sip:/));
});

test("INVITE needs a Contact, so does a 2xx to INVITE", () => {
  assert.ok(has(parse(INVITE().replace("Contact: <sip:alice@192.0.2.10:5060>\n", "").replace("Contact: <sip:alice@192.0.2.10:5060>\r\n", "")), "error", /needs a Contact/));
  const ok = "SIP/2.0 200 OK\nVia: SIP/2.0/UDP 192.0.2.10;branch=z9hG4bKx\nFrom: <sip:a@x>;tag=1\nTo: <sip:b@x>;tag=2\nCall-ID: c\nCSeq: 1 INVITE\n";
  assert.ok(has(parse(ok), "error", /2xx to an INVITE needs a Contact \(RFC 3261 §12\.1\.1\)/));
  assert.ok(!has(parse(ok + "Contact: <sip:b@198.51.100.2>\n"), "error", /Contact/));
  assert.ok(!has(parse(ok.replace("INVITE", "BYE")), "error", /Contact/));
});

test("responses: status line, class and the To tag", () => {
  const base = (code, to) => `SIP/2.0 ${code} Whatever\nVia: SIP/2.0/UDP 192.0.2.10;branch=z9hG4bKx\nFrom: <sip:a@x>;tag=1\nTo: <sip:b@x>${to}\nCall-ID: c\nCSeq: 1 BYE\nContact: <sip:b@198.51.100.2>\n`;
  const r = parse(base(486, ";tag=9"));
  assert.equal(r.kind, "response");
  assert.equal(r.startLine.code, 486);
  assert.equal(r.startLine.reason, "Whatever");
  assert.match(r.startLine.cls, /4xx/);
  for (const [code, re] of [[100, /1xx/], [200, /2xx/], [302, /3xx/], [503, /5xx/], [603, /6xx/]]) assert.match(parse(base(code, ";tag=9")).startLine.cls, re);
  assert.ok(has(parse(base(200, "")), "error", /2xx response must have a tag/));
  assert.ok(has(parse(base(180, "")), "warn", /no tag/));
  assert.ok(!has(parse(base(100, "")), "warn", /tag/));
  assert.ok(has(parse(base(99, ";tag=9")), "error", /100 to 699/));
  assert.ok(has(parse(base(700, ";tag=9")), "error", /100 to 699/));
  assert.ok(has(parse("SIP/2.1 200 OK\n"), "error", /SIP\/2\.0/));
});

test("401 and 407 carry their challenge and the digest parameters are listed", () => {
  const base = `SIP/2.0 401 Unauthorized\nVia: SIP/2.0/UDP 192.0.2.10;branch=z9hG4bKx\nFrom: <sip:a@x>;tag=1\nTo: <sip:b@x>;tag=2\nCall-ID: c\nCSeq: 1 REGISTER\n`;
  assert.ok(has(parse(base), "error", /401 needs a WWW-Authenticate/));
  assert.ok(has(parse(base.replace("401", "407")), "error", /407 needs a Proxy-Authenticate/));
  const r = parse(base + 'WWW-Authenticate: Digest realm="example.com", nonce="dcd98b, 7102", algorithm=SHA-256, qop="auth,auth-int", opaque="5ccc"\n');
  const a = r.details.auth[0];
  assert.equal(a.header, "WWW-Authenticate");
  assert.equal(a.scheme, "Digest");
  const by = Object.fromEntries(a.params.map((p) => [p.name, p.value]));
  assert.deepEqual(by, { realm: "example.com", nonce: "dcd98b, 7102", algorithm: "SHA-256", qop: "auth,auth-int", opaque: "5ccc" });
  assert.ok(!has(r, "info", /MD5 is assumed/));
  assert.ok(has(parse(base + 'WWW-Authenticate: Digest realm="x", nonce="n"\n'), "info", /MD5 is assumed/));
  assert.ok(has(parse(base + 'WWW-Authenticate: Digest realm="x"\n'), "error", /no nonce/));
  const az = parse("REGISTER sip:example.com SIP/2.0\nAuthorization: Digest username=\"alice\", realm=\"example.com\", nonce=\"n\", uri=\"sip:example.com\", response=\"abc\", algorithm=MD5\n");
  assert.equal(az.details.auth[0].params.find((p) => p.name === "response").value, "abc");
});

test("Content-Length against the real body", () => {
  assert.ok(has(parse(INVITE("", SDP, SDP_LEN + 10)), "error", /says \d+ bytes but the body has \d+ \(\+10\)/));
  assert.ok(has(parse(INVITE("", SDP, SDP_LEN - 3)), "error", /\(-3\)/));
  assert.ok(has(parse(INVITE().replace(/Content-Length: \d+/, "Content-Length: abc")), "error", /not a number/));
  assert.deepEqual(errors(parse(INVITE())), []);
});

test("a paste that lost the final line break, or kept extra blank lines, gets a hint", () => {
  const trimmed = parse(INVITE().replace(/\r\n$/, ""));
  assert.ok(has(trimmed, "error", /lost the final line break/));
  const extra = parse(INVITE() + "\r\n\r\n");
  assert.ok(has(extra, "error", /only whitespace/));
});

test("LF-only input is tolerated, and mentioned outside the browser", () => {
  const lf = INVITE().replace(/\r\n/g, "\n");
  const r = parse(lf);
  assert.equal(r.lineEnding, "lf");
  assert.ok(has(r, "info", /LF only/));
  assert.deepEqual(errors(r), []);
  assert.equal(r.details.via.length, 1);
  assert.ok(!has(parse(lf, { textarea: true }), "info", /LF only/));
  const bare = INVITE("", SDP, utf8len(SDP));
  assert.ok(has(parse(bare.replace(/\r\n/g, "\n")), "info", /bare LF/));
  assert.equal(parse(INVITE().replace(/\r\n(?=Max)/, "\n")).lineEnding, "mixed");
});

test("body: Content-Type required, SDP flag, multipart note, unicode length", () => {
  const noType = INVITE().replace("Content-Type: application/sdp\r\n", "");
  assert.ok(has(parse(noType), "error", /no Content-Type/));
  assert.equal(parse(INVITE().replace("application/sdp", "text/plain")).body.sdp, false);
  assert.ok(has(parse(INVITE().replace("application/sdp", "multipart/mixed;boundary=x")), "info", /Multipart/));
  assert.equal(utf8len("é"), 2);
  assert.equal(utf8len("€"), 3);
  assert.equal(utf8len("\u{1F600}"), 4);
  assert.deepEqual(errors(parse(INVITE("", "é\n", 4))), []);
});

test("Content-Length absent: required on stream transports, optional on UDP", () => {
  const msg = (t) => `OPTIONS sip:example.com SIP/2.0\nVia: SIP/2.0/${t} 192.0.2.10;branch=z9hG4bKx\nFrom: <sip:a@x>;tag=1\nTo: <sip:b@x>\nCall-ID: c\nCSeq: 1 OPTIONS\nMax-Forwards: 70\n`;
  assert.ok(has(parse(msg("TCP")), "warn", /required over TCP/));
  assert.ok(has(parse(msg("TLS")), "warn", /required over TLS/));
  assert.ok(!has(parse(msg("UDP")), "warn", /Content-Length/));
  for (const t of ["WS", "WSS", "SCTP"]) assert.ok(!has(parse(msg(t)), "warn", /Content-Length/), t); /* RFC 7118 §5: message boundaries are kept */
  assert.deepEqual(errors(parse(msg("UDP"))), []);
});

test("request line problems", () => {
  assert.ok(has(parse("invite sip:a SIP/2.0\n"), "warn", /capitals/));
  assert.ok(has(parse("FOO sip:a SIP/2.0\n"), "info", /not one this tool knows/));
  assert.ok(has(parse("INVITE sip:a SIP/3.0\n"), "error", /not SIP\/2.0/));
  assert.ok(has(parse("hello world\nVia: x\n"), "error", /neither a request line/));
  assert.equal(parse("hello world\nVia: x\n").kind, "unknown");
});

test("lines that are not headers are reported, parsing goes on", () => {
  const r = parse("OPTIONS sip:a SIP/2.0\nthis is not a header\nCall-ID: c\n");
  assert.ok(has(r, "error", /Not a header line/));
  assert.equal(r.details.callId, "c");
  assert.ok(has(parse("OPTIONS sip:a SIP/2.0\n: nothing\n"), "error", /Not a header line/));
});

test("leading blank lines, header-only input and trailing whitespace", () => {
  assert.equal(parse("\n\n  \nOPTIONS sip:a SIP/2.0\nCall-ID: c\n").kind, "request");
  assert.equal(parse("OPTIONS sip:a SIP/2.0").headers.length, 0);
  assert.equal(parse("OPTIONS sip:a SIP/2.0\r\n\r\n").body.text, "");
});

test("garbage input does not throw", () => {
  for (const s of ["", " ", "\n\n", "\r\n\r\n", ":", ": :", "SIP/2.0", "SIP/2.0 ", "SIP/2.0 abc", "INVITE", "INVITE x", "Via:", "\u0000\u0001", "a\n b\n c", "INVITE sip:a SIP/2.0\nVia: SIP/2.0/\nFrom: <\nTo: \"\nCSeq: 99999999999999999999 X\nMax-Forwards: -1\nContact: <<>>,,,\nRoute: ,\nAuthorization: \nWWW-Authenticate: Digest ====,,\n\n\n", "x".repeat(50000), null, undefined, 7, {}]) {
    assert.doesNotThrow(() => parse(s), String(s).slice(0, 20));
  }
  assert.equal(parse("").empty, true);
  assert.equal(parse(null).empty, true);
});
