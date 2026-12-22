const test = require("node:test");
const assert = require("node:assert");
const { parse, classify } = require("../../app/static/assets/js/labs/sdp-inspector.js");

const has = (r, level, re, media) => r.problems.some((p) => p.level === level && re.test(p.msg) && (media === undefined || p.media === media));
const errors = (r) => r.problems.filter((p) => p.level === "error");
const HEAD = "v=0\no=alice 1 1 IN IP4 192.0.2.10\ns=-\nt=0 0\n";
const sdp = (body, head = HEAD) => (head + body).replace(/\n/g, "\r\n");
const FP = Array.from({ length: 32 }, (_, i) => (i * 7 % 256).toString(16).padStart(2, "0").toUpperCase()).join(":");

const CALL = sdp(`c=IN IP4 203.0.113.10
b=AS:84
m=audio 49170 RTP/AVP 0 8 9 101
a=rtpmap:101 telephone-event/8000
a=fmtp:101 0-16
a=ptime:20
a=maxptime:40
a=sendrecv
a=rtcp:49171
`);

test("session fields and a simple audio call", () => {
  const r = parse(CALL);
  assert.deepEqual(errors(r), []);
  assert.equal(r.session.v, "0");
  assert.deepEqual(r.session.origin, { username: "alice", id: "1", version: "1", nettype: "IN", addrtype: "IP4", address: "192.0.2.10", kind: "public" });
  assert.equal(r.session.s, "-");
  assert.deepEqual(r.session.t, ["0 0"]);
  assert.deepEqual(r.session.b, [{ type: "AS", value: 84 }]);
  const m = r.media[0];
  assert.equal(m.type, "audio");
  assert.equal(m.port, 49170);
  assert.equal(m.proto, "RTP/AVP");
  assert.deepEqual(m.fmts, ["0", "8", "9", "101"]);
  assert.equal(m.connection.address, "203.0.113.10");
  assert.equal(m.connectionFrom, "session");
  assert.equal(m.direction, "sendrecv");
  assert.equal(m.directionFrom, "media");
  assert.equal(m.ptime, "20");
  assert.equal(m.maxptime, "40");
  assert.equal(m.rtcp, "49171");
  assert.deepEqual(m.bandwidth, [{ type: "AS", value: 84 }]);
});

test("static payload types come from RFC 3551, dynamic ones from rtpmap", () => {
  const m = parse(CALL).media[0];
  const by = Object.fromEntries(m.payloads.map((p) => [p.pt, p]));
  assert.deepEqual([by[0].name, by[0].clock, by[0].from], ["PCMU", 8000, "static"]);
  assert.deepEqual([by[8].name, by[8].clock], ["PCMA", 8000]);
  assert.deepEqual([by[9].name, by[9].clock], ["G722", 8000]);
  assert.deepEqual([by[101].name, by[101].clock, by[101].from, by[101].fmtp], ["telephone-event", 8000, "rtpmap", "0-16"]);
  const o = parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 111 18\na=rtpmap:111 opus/48000/2\na=fmtp:111 minptime=10;useinbandfec=1\na=fmtp:18 annexb=no\n")).media[0];
  assert.deepEqual([o.payloads[0].name, o.payloads[0].clock, o.payloads[0].channels, o.payloads[0].fmtp], ["opus", 48000, 2, "minptime=10;useinbandfec=1"]);
  assert.deepEqual([o.payloads[1].name, o.payloads[1].fmtp], ["G729", "annexb=no"]);
});

test("payload type problems", () => {
  const dyn = parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 96\n"));
  assert.ok(has(dyn, "warn", /Payload type 96 is dynamic .* no rtpmap/, 1));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 0\n")), "warn", /listed twice/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 128\n")), "error", /not a valid RTP payload type/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 abc\n")), "error", /not a valid RTP payload type/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0\na=rtpmap:0 PCMA/8000\n")), "warn", /RFC 3551 but rtpmap says PCMA/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0\na=rtpmap:96 opus/48000/2\n")), "info", /not in the m= line/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0\na=rtpmap:0 broken\n")), "warn", /rtpmap is not in the form/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 50\n")), "warn", /not a static type/));
  assert.ok(!has(parse(sdp("c=IN IP4 203.0.113.10\nm=video 0 RTP/AVP 96\n")), "warn", /dynamic/));
});

test("non-RTP media keep their formats as they are", () => {
  const r = parse(sdp("c=IN IP4 203.0.113.10\nm=image 4000 udptl t38\nm=application 5000 UDP/DTLS/SCTP webrtc-datachannel\n"));
  assert.deepEqual(errors(r), []);
  assert.deepEqual(r.media[0].fmts, ["t38"]);
  assert.equal(r.media[0].payloads.length, 0);
  assert.equal(r.media[1].rtp, false);
});

test("telephone-event (RFC 4733): events, default range and missing", () => {
  const m = parse(CALL).media[0];
  assert.equal(m.dtmf.length, 1);
  assert.deepEqual([m.dtmf[0].pt, m.dtmf[0].clock, m.dtmf[0].events, m.dtmf[0].explicit], [101, 8000, "0-16", true]);
  assert.match(m.dtmf[0].label, /0-9 \* # A-D \+ flash/);
  const def = parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 101\na=rtpmap:101 telephone-event/8000\n")).media[0].dtmf[0];
  assert.equal(def.events, "0-15");
  assert.equal(def.explicit, false);
  const some = parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0 101\na=rtpmap:101 telephone-event/8000\na=fmtp:101 0-9,66\n")).media[0].dtmf[0];
  assert.match(some.label, /1 other events/);
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 0\n")), "info", /No telephone-event/));
  assert.ok(!has(parse(CALL), "info", /No telephone-event/));
  assert.ok(has(parse(sdp("c=IN IP4 203.0.113.10\nm=audio 4000 RTP/AVP 101\na=rtpmap:101 telephone-event/8000\n")), "warn", /No audio codec/));
  assert.ok(!has(parse(sdp("c=IN IP4 203.0.113.10\nm=video 4000 RTP/AVP 34\n")), "info", /telephone-event/));
});

test("connection address kinds", () => {
  for (const [addr, kind] of [["10.1.2.3", "private"], ["172.16.0.1", "private"], ["172.31.255.255", "private"], ["172.32.0.1", "public"], ["172.15.0.1", "public"], ["192.168.0.9", "private"], ["192.0.2.1", "public"], ["0.0.0.0", "unspecified"], ["127.0.0.1", "loopback"], ["169.254.1.1", "linklocal"], ["100.64.0.1", "cgnat"], ["100.128.0.1", "public"], ["224.2.0.1", "multicast"], ["::", "unspecified"], ["::1", "loopback"], ["fd00::1", "private"], ["fe80::1", "linklocal"], ["2001:db8::1", "public"], ["media.example.com", "hostname"], ["bad address!", "invalid"]]) {
    assert.equal(classify(addr), kind, addr);
  }
});

test("a private connection address is flagged unless ICE is in use", () => {
  const priv = parse(sdp("c=IN IP4 192.168.1.20\nm=audio 4000 RTP/AVP 0 101\na=rtpmap:101 telephone-event/8000\n"));
  assert.ok(has(priv, "warn", /Private address in c=.*one-way/, 1));
  assert.ok(has(parse(sdp("c=IN IP4 10.0.0.1\nm=audio 4000 RTP/AVP 0\n")), "warn", /Private/));
  const ice = parse(sdp("c=IN IP4 192.168.1.20\nm=audio 4000 RTP/AVP 0\na=ice-ufrag:abcd\na=ice-pwd:0123456789012345678901\n"));
  assert.ok(has(ice, "info", /with ICE the candidates decide/));
  assert.ok(!has(ice, "warn", /Private/));
  assert.ok(!has(parse(CALL), "warn", /Private/));
  assert.ok(has(parse(sdp("c=IN IP4 127.0.0.1\nm=audio 4000 RTP/AVP 0\n")), "warn", /Loopback/));
  assert.ok(has(parse(sdp("c=IN IP4 100.64.1.1\nm=audio 4000 RTP/AVP 0\n")), "warn", /Carrier-grade/));
  assert.ok(has(parse(sdp("c=IN IP6 fd00::1\nm=audio 4000 RTP/AVP 0\n")), "warn", /Private/));
});

test("0.0.0.0: hold in the old style, or a placeholder with ICE", () => {
  assert.ok(has(parse(sdp("c=IN IP4 0.0.0.0\nm=audio 4000 RTP/AVP 0\n")), "warn", /0\.0\.0\.0 in c=: no media/, 1));
  assert.ok(has(parse(sdp("c=IN IP4 0.0.0.0\nm=audio 9 RTP/AVP 0\n")), "info", /placeholder/));
  assert.ok(!has(parse(sdp("c=IN IP4 0.0.0.0\nm=audio 0 RTP/AVP 0\n")), "warn", /0\.0\.0\.0/));
});

test("the media-level c= overrides the session one", () => {
  const r = parse(sdp("c=IN IP4 192.168.1.20\nm=audio 4000 RTP/AVP 0\nc=IN IP4 203.0.113.50\nm=audio 4002 RTP/AVP 8\n", HEAD));
  assert.equal(r.media[0].connection.address, "203.0.113.50");
  assert.equal(r.media[0].connectionFrom, "media");
  const r2 = parse(HEAD + "c=IN IP4 198.51.100.7\r\nm=audio 4000 RTP/AVP 0\r\nm=video 4002 RTP/AVP 34\r\n");
  assert.equal(r2.media[1].connection.address, "198.51.100.7");
  assert.equal(r2.media[1].connectionFrom, "session");
  const ttl = parse(sdp("c=IN IP4 224.2.1.1/127\nm=audio 4000 RTP/AVP 0\n"));
  assert.equal(ttl.media[0].connection.ttl, "127");
  assert.equal(parse(sdp("c=IN IP6 2001:db8::1\nm=audio 4000 RTP/AVP 0\n")).media[0].connection.address, "2001:db8::1");
});

test("no connection address at all, and mismatched address families", () => {
  assert.ok(has(parse(sdp("m=audio 4000 RTP/AVP 0\n")), "error", /No connection address/, 1));
  assert.ok(has(parse(sdp("c=IN IP6 192.0.2.1\nm=audio 4000 RTP/AVP 0\n")), "error", /says IP6/));
  assert.ok(has(parse(sdp("c=IN IP4 2001:db8::1\nm=audio 4000 RTP/AVP 0\n")), "error", /says IP4/));
  assert.ok(has(parse(sdp("c=garbage\nm=audio 4000 RTP/AVP 0\n")), "error", /c= is not in the form/));
  assert.ok(has(parse(sdp("c=IN IP4 bad host!\nm=audio 4000 RTP/AVP 0\n")), "error", /c= is not in the form/));
});

test("port 0 is a rejected stream", () => {
  const r = parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\nm=video 0 RTP/AVP 34\n"));
  assert.ok(has(r, "info", /Port 0/, 2));
  assert.ok(!has(r, "info", /Port 0/, 1));
  assert.ok(has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 70000 RTP/AVP 0\n")), "error", /out of range/));
});

test("direction: media, session default and hold", () => {
  const base = "c=IN IP4 192.0.2.1\n";
  assert.equal(parse(sdp(base + "m=audio 4000 RTP/AVP 0\n")).media[0].direction, "sendrecv");
  assert.equal(parse(sdp(base + "m=audio 4000 RTP/AVP 0\n")).media[0].directionFrom, "default");
  const sess = parse(sdp(base + "a=sendonly\nm=audio 4000 RTP/AVP 0\n"));
  assert.equal(sess.media[0].direction, "sendonly");
  assert.equal(sess.media[0].directionFrom, "session");
  assert.ok(has(sess, "info", /a=sendonly/));
  const over = parse(sdp(base + "a=inactive\nm=audio 4000 RTP/AVP 0\na=sendrecv\n"));
  assert.equal(over.media[0].direction, "sendrecv");
  assert.equal(over.media[0].directionFrom, "media");
  assert.ok(has(parse(sdp(base + "m=audio 4000 RTP/AVP 0\na=inactive\n")), "info", /a=inactive/));
  assert.ok(!has(parse(sdp(base + "m=audio 4000 RTP/AVP 0\na=recvonly\n")), "info", /a=recvonly/));
  assert.ok(has(parse(sdp(base + "m=audio 4000 RTP/AVP 0\na=sendonly\na=recvonly\n")), "warn", /More than one direction/));
});

test("rtcp-mux and the odd RTP port hint", () => {
  assert.equal(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\na=rtcp-mux\n")).media[0].rtcpMux, true);
  assert.ok(has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4001 RTP/AVP 0\n")), "info", /Odd RTP port/));
  assert.ok(!has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4001 RTP/AVP 0\na=rtcp-mux\n")), "info", /Odd RTP port/));
});

test("ICE: credentials, candidates and the host-only hint", () => {
  const body = `c=IN IP4 0.0.0.0
m=audio 9 UDP/TLS/RTP/SAVPF 111
a=ice-ufrag:Qx7k
a=ice-pwd:8f2a1c9d0e5b4a7f3c6d2e
a=ice-options:trickle
a=candidate:1 1 udp 2113937151 192.0.2.30 54400 typ host
a=candidate:2 1 udp 1677729535 203.0.113.30 54400 typ srflx raddr 192.0.2.30 rport 54400
a=end-of-candidates
a=rtpmap:111 opus/48000/2
`;
  const r = parse(sdp(body));
  const ice = r.media[0].ice;
  assert.equal(ice.ufrag, "Qx7k");
  assert.equal(ice.options, "trickle");
  assert.equal(ice.end, true);
  assert.equal(ice.candidates.length, 2);
  assert.deepEqual([ice.candidates[1].type, ice.candidates[1].ip, ice.candidates[1].port, ice.candidates[1].raddr, ice.candidates[1].rport, ice.candidates[1].transport], ["srflx", "203.0.113.30", 54400, "192.0.2.30", 54400, "UDP"]);
  assert.ok(!has(r, "info", /Only host/));
  const host = parse(sdp(body.replace(/a=candidate:2.*\n/, "")));
  assert.ok(has(host, "info", /Only host candidates/));
  assert.ok(has(parse(sdp(body.replace(/a=ice-pwd.*\n/, ""))), "error", /ice-ufrag without ice-pwd/));
  assert.ok(has(parse(sdp(body.replace(/a=ice-ufrag.*\n/, ""))), "error", /ice-pwd without ice-ufrag|Candidates without/));
  assert.ok(has(parse(sdp(body.replace("Qx7k", "ab"))), "warn", /ice-ufrag must have 4 to 256/));
  assert.ok(has(parse(sdp(body.replace("8f2a1c9d0e5b4a7f3c6d2e", "short"))), "warn", /ice-pwd must have 22 to 256/));
  assert.ok(has(parse(sdp(body.replace("typ host", "nonsense"))), "warn", /candidate is not in the usual form/));
});

test("session-level ICE credentials apply to every media", () => {
  const r = parse(sdp("a=ice-ufrag:Qx7k\na=ice-pwd:8f2a1c9d0e5b4a7f3c6d2e\nc=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\nm=video 4002 RTP/AVP 34\n"));
  assert.equal(r.media[1].ice.ufrag, "Qx7k");
  assert.equal(parse(sdp("a=ice-lite\nc=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\n")).session.ice.lite, true);
});

test("DTLS-SRTP: fingerprint and setup", () => {
  const body = `c=IN IP4 192.0.2.1\nm=audio 4000 UDP/TLS/RTP/SAVPF 0\na=fingerprint:sha-256 ${FP}\na=setup:actpass\n`;
  const r = parse(sdp(body));
  assert.deepEqual(errors(r), []);
  assert.equal(r.media[0].dtls.hash, "sha-256");
  assert.equal(r.media[0].dtls.fingerprint, FP);
  assert.equal(r.media[0].dtls.setup, "actpass");
  assert.ok(has(parse(sdp(body.replace("a=setup:actpass\n", ""))), "warn", /fingerprint without setup/));
  assert.ok(has(parse(sdp(body.replace("actpass", "wrong"))), "error", /Unknown setup/));
  assert.ok(has(parse(sdp(body.replace("sha-256", "sha-1"))), "error", /does not look like a sha-1 hash/));
  assert.ok(has(parse(sdp(body.replace("sha-256", "foo"))), "warn", /Unknown fingerprint hash/));
  assert.ok(has(parse(sdp(body.replace(FP, "zz:yy"))), "error", /does not look like/));
  assert.ok(has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=fingerprint:sha-256\n")), "error", /fingerprint is not in the form/));
  assert.equal(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\n")).media[0].dtls, null);
});

test("SRTP crypto lines: parsed, key length checked, mixing with DTLS flagged", () => {
  const key = Buffer.alloc(30, 7).toString("base64");
  const r = parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:${key}|2^31|1:4\na=crypto:2 AES_CM_128_HMAC_SHA1_32 inline:${key}\n`));
  const c = r.media[0].crypto;
  assert.equal(c.length, 2);
  assert.deepEqual([c[0].tag, c[0].suite, c[0].keys[0].method, c[0].keys[0].key, c[0].keys[0].rest], ["1", "AES_CM_128_HMAC_SHA1_80", "inline", key, "2^31|1:4"]);
  assert.deepEqual(r.problems.filter((p) => p.level !== "info"), []);
  assert.ok(has(parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:${key.slice(0, 20)}\n`)), "warn", /should carry 30 bytes/));
  const k256 = Buffer.alloc(46, 1).toString("base64");
  assert.ok(!has(parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:1 AES_256_CM_HMAC_SHA1_80 inline:${k256}\n`)), "warn", /bytes/));
  const gcm = Buffer.alloc(28, 1).toString("base64");
  assert.ok(!has(parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:1 AEAD_AES_128_GCM inline:${gcm}\n`)), "warn", /bytes/));
  assert.ok(has(parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:1 SOMETHING inline:${key}\n`)), "info", /not one this tool knows/));
  assert.ok(has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVP 0\na=crypto:oops\n")), "error", /crypto is not in the form/));
  const both = parse(sdp(`c=IN IP4 192.0.2.1\nm=audio 4000 RTP/SAVPF 0\na=crypto:1 AES_CM_128_HMAC_SHA1_80 inline:${key}\na=fingerprint:sha-256 ${FP}\na=setup:actpass\n`));
  assert.ok(has(both, "warn", /Both crypto \(SDES\) and fingerprint/));
});

test("bandwidth lines at session and media level", () => {
  const r = parse(sdp("b=AS:128\nc=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\nb=TIAS:64000\nb=RR:800\nm=video 4002 RTP/AVP 34\n"));
  assert.deepEqual(r.session.b, [{ type: "AS", value: 128 }]);
  assert.deepEqual(r.media[0].bandwidth, [{ type: "TIAS", value: 64000 }, { type: "RR", value: 800 }]);
  assert.deepEqual(r.media[1].bandwidth, [{ type: "AS", value: 128 }]);
  assert.ok(has(parse(sdp("b=oops\nc=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\n")), "warn", /b= is not in the form/));
});

test("session-level problems: v, o, s, t, order", () => {
  assert.ok(has(parse("o=a 1 1 IN IP4 192.0.2.1\ns=-\nt=0 0\n"), "error", /No v= line/));
  assert.ok(has(parse("v=1\no=a 1 1 IN IP4 192.0.2.1\ns=-\nt=0 0\n"), "error", /only version is 0/));
  assert.ok(has(parse("v=0\ns=-\nt=0 0\n"), "error", /No o=/));
  assert.ok(has(parse("v=0\no=a 1 1 IN IP4\ns=-\nt=0 0\n"), "error", /six fields/));
  assert.ok(has(parse("v=0\no=a x y IN IP4 192.0.2.1\ns=-\nt=0 0\n"), "warn", /should be numbers/));
  assert.ok(has(parse("v=0\no=a 1 1 IN IP4 192.0.2.1\nt=0 0\n"), "error", /No s=/));
  assert.ok(has(parse("v=0\no=a 1 1 IN IP4 192.0.2.1\ns=-\n"), "error", /No t=/));
  assert.ok(has(parse("s=-\nv=0\no=a 1 1 IN IP4 192.0.2.1\nt=0 0\n"), "warn", /first line/));
  assert.ok(has(parse(HEAD), "warn", /no m= lines/));
});

test("lines that are not x=value, unknown types and mixed line endings", () => {
  assert.ok(has(parse(HEAD + "garbage line\n"), "error", /Line 5 is not in the form/));
  assert.ok(has(parse(HEAD + "q=1\n"), "warn", /Unknown line type q=/));
  const lf = parse(HEAD + "c=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\n");
  assert.equal(lf.media.length, 1);
  assert.deepEqual(errors(lf), []);
  const crlf = parse(CALL);
  assert.deepEqual(errors(crlf), []);
  assert.ok(has(parse(sdp("c=IN IP4 192.0.2.1\nm=audio\n")), "error", /m= line is not in the form/));
});

test("other attributes are kept for display", () => {
  const r = parse(sdp("a=group:BUNDLE 0\nc=IN IP4 192.0.2.1\nm=audio 4000 RTP/AVP 0\na=mid:0\na=rtcp-fb:* nack\n"));
  assert.deepEqual(r.session.other.map((a) => a.name), ["group"]);
  assert.deepEqual(r.media[0].other.map((a) => a.name + "=" + a.value), ["mid=0", "rtcp-fb=* nack"]);
});

test("garbage input does not throw", () => {
  for (const s of ["", " ", "\n", "v", "v=", "=", "m=", "m=audio", "m=audio x RTP/AVP", "a=", "a=rtpmap:", "a=fmtp:", "c=", "c=IN", "b=", "o=", "\u0000", "v=0\r\nm=audio 4000 RTP/AVP 0\r\na=crypto:1 X inline:\r\na=candidate:\r\na=fingerprint:\r\na=rtpmap:0\r\na=ice-ufrag:\r\n", "v=0\nm=audio 1 RTP/AVP " + "9 ".repeat(5000), "x".repeat(50000), null, undefined, 5, {}]) {
    assert.doesNotThrow(() => parse(s), String(s).slice(0, 20));
  }
  assert.equal(parse("").empty, true);
  assert.equal(parse(null).empty, true);
});
