const test = require("node:test");
const assert = require("node:assert");
const flow = require("../../app/static/assets/js/labs/sip-flow.js");

const A = "192.0.2.10:5060", S = "198.51.100.7:5060";
function msg(start, headers, body) {
  return start + "\n" + headers.concat(["Content-Length: " + (body ? body.length : 0)]).join("\n") + "\n\n" + (body || "");
}
const SDP = "v=0\no=- 1 1 IN IP4 192.0.2.10\ns=-\nc=IN IP4 192.0.2.10\nt=0 0\nm=audio 4000 RTP/AVP 8 0 101\na=rtpmap:8 PCMA/8000\na=rtpmap:0 PCMU/8000\na=rtpmap:101 telephone-event/8000\na=sendrecv\n";
const VIA = "Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKaaa";
const INV = msg("INVITE sip:bob@example.com SIP/2.0", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>", "Call-ID: c1@x", "CSeq: 1 INVITE", "Content-Type: application/sdp"], SDP);
const R180 = msg("SIP/2.0 180 Ringing", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=b1", "Call-ID: c1@x", "CSeq: 1 INVITE"]);
const R200 = msg("SIP/2.0 200 OK", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=b1", "Call-ID: c1@x", "CSeq: 1 INVITE", "Content-Type: application/sdp"], SDP);
const ACK = msg("ACK sip:bob@example.com SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKbbb", "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=b1", "Call-ID: c1@x", "CSeq: 1 ACK"]);
const BYE = msg("BYE sip:bob@example.com SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKccc", "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=b1", "Call-ID: c1@x", "CSeq: 2 BYE"]);
const sngrep = (t, from, to, m) => `2026/12/21 ${t} ${from} -> ${to}\n${m}\n`;

test("sngrep wrapper: endpoints, time and fields", () => {
  const r = flow.parseTrace(sngrep("10:00:00.000000", A, S, INV) + "\n" + sngrep("10:00:01.500000", S, A, R180));
  assert.equal(r.messages.length, 2);
  const [i, s] = r.messages;
  assert.deepEqual([i.src, i.dst, i.inferred], [A, S, false]);
  assert.equal(s.time - i.time, 1500);
  assert.equal(i.callId, "c1@x");
  assert.deepEqual(i.cseq, { num: 1, method: "INVITE" });
  assert.equal(i.from.tag, "a1");
  assert.equal(s.to.tag, "b1");
  assert.equal(i.via.branch, "z9hG4bKaaa");
  assert.equal(i.label, "INVITE (SDP: PCMA, PCMU, telephone-event)");
  assert.equal(i.sdp.port, 4000);
  assert.equal(i.sdp.addr, "192.0.2.10");
  assert.equal(s.label, "180 Ringing");
});

test("ngrep wrapper with the protocol letter and #n", () => {
  const r = flow.parseTrace(`U ${A} -> ${S} #1\n${INV}\n\nU ${S} -> ${A} #2\n${R180}\n`);
  assert.equal(r.messages.length, 2);
  assert.deepEqual([r.messages[0].src, r.messages[0].dst], [A, S]);
  assert.deepEqual([r.messages[1].src, r.messages[1].dst], [S, A]);
});

test("Asterisk wrappers: one side known, the other is this host; noise lines are skipped", () => {
  const text = `<--- SIP read from UDP:${A} --->\n${INV}\n<------------->\n--- (6 headers 0 lines) ---\nScheduling destruction of SIP dialog\n<--- Transmitting (NAT) to ${A} --->\n${R180}\n<------------->\n`;
  const r = flow.parseTrace(text);
  assert.equal(r.messages.length, 2);
  assert.deepEqual([r.messages[0].src, r.messages[0].dst], [A, "local"]);
  assert.deepEqual([r.messages[1].src, r.messages[1].dst], ["local", A]);
  assert.equal(r.messages[0].sdp.codecs.length, 3);
  assert.ok(!/<---/.test(r.messages[0].raw) && !/Scheduling/.test(r.messages[0].raw));
});

test("pjsip logger wrappers", () => {
  const r = flow.parseTrace(`<--- Received SIP request (500 bytes) from UDP:${A} --->\n${INV}\n<--- Transmitting SIP response (300 bytes) to UDP:${A} --->\n${R180}\n`);
  assert.deepEqual([r.messages[0].src, r.messages[0].dst, r.messages[1].src, r.messages[1].dst], [A, "local", "local", A]);
});

test("plain messages: direction inferred from Via and Request-URI, responses go back", () => {
  const r = flow.parseTrace(INV + "\n\n" + R180 + "\n\n" + R200);
  assert.equal(r.messages.length, 3);
  assert.equal(r.messages[0].src, A);
  assert.equal(r.messages[0].dst, "example.com:5060");
  assert.equal(r.messages[0].inferred, true);
  assert.equal(r.messages[1].dst, A);
  assert.equal(r.messages[1].src, "example.com:5060");
  assert.equal(r.calls[0].inferred, true);
});

test("time only lines and a leading timestamp on the start line", () => {
  const r = flow.parseTrace(`10:00:00.250\n${INV}\n\n[10:00:02.000] SIP/2.0 180 Ringing\n${R180.split("\n").slice(1).join("\n")}`);
  assert.equal(r.messages.length, 2);
  assert.equal(r.messages[1].time - r.messages[0].time, 1750);
});

test("compact header names and folded lines", () => {
  const r = flow.parseTrace("OPTIONS sip:x@example.com SIP/2.0\nv: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bKz\nf: <sip:a@example.com>;tag=1\nt: <sip:x@example.com>\ni: id9\nCSeq: 7 OPTIONS\nSubject: a\n  folded\n\n");
  const m = r.messages[0];
  assert.equal(m.callId, "id9");
  assert.equal(m.via.sentBy, "192.0.2.10:5060");
  assert.equal(m.from.tag, "1");
  assert.equal(r.calls[0].analysis.request.method, "OPTIONS");
});

test("messages are grouped by Call-ID", () => {
  const other = INV.replace(/c1@x/, "c2@x");
  const r = flow.parseTrace(INV + "\n\n" + other + "\n\n" + R180);
  assert.deepEqual(r.calls.map((c) => [c.callId, c.messages.length]), [["c1@x", 2], ["c2@x", 1]]);
});

test("retransmissions: same branch and CSeq again", () => {
  const t = sngrep("10:00:00.000000", A, S, INV) + sngrep("10:00:00.500000", A, S, INV) + sngrep("10:00:01.500000", A, S, INV) + sngrep("10:00:01.600000", S, A, R180) + sngrep("10:00:01.700000", S, A, R180);
  const c = flow.parseTrace(t).calls[0];
  assert.deepEqual(c.messages.map((m) => m.retrans), [0, 1, 2, 0, 1]);
  assert.equal(c.messages[2].retransOf, 0);
  assert.equal(c.analysis.retransTotal, 3);
  assert.equal(c.analysis.retrans.INVITE, 2);
  assert.equal(c.analysis.retrans["180 Ringing"], 1);
});

const call = (parts, times) => flow.parseTrace(parts.map(([f, t, m], i) => sngrep(times[i], f, t, m)).join("\n")).calls[0];

test("findings: answered call with ACK and BYE, post-dial delay", () => {
  const c = call([[A, S, INV], [S, A, R180], [S, A, R200], [A, S, ACK], [A, S, BYE]], ["10:00:00.000000", "10:00:01.250000", "10:00:04.000000", "10:00:04.020000", "10:00:34.000000"]);
  const a = c.analysis;
  assert.equal(a.invite.final.code, 200);
  assert.equal(a.invite.ringMs, 1250);
  assert.equal(a.invite.answerMs, 4000);
  assert.equal(a.invite.ack, true);
  assert.equal(a.ended.method, "BYE");
  assert.equal(a.ended.by, A);
  assert.equal(a.ended.role, "caller");
  assert.equal(a.ended.talkMs, 30000);
  const text = flow.findings(c).map((f) => f.text).join("\n");
  assert.match(text, /Final response to the INVITE: 200 OK/);
  assert.match(text, /Post-dial delay: 1\.25 s/);
  assert.match(text, /ACK followed the 200 OK/);
  assert.match(text, /BYE sent by 192\.0\.2\.10:5060 \(the caller\)/);
});

test("findings: 200 OK without ACK is flagged, with the 32 s consequence", () => {
  const c = call([[A, S, INV], [S, A, R200], [S, A, R200], [S, A, R200]], ["10:00:00.000000", "10:00:02.000000", "10:00:02.500000", "10:00:03.500000"]);
  assert.equal(c.analysis.invite.ack, false);
  assert.equal(c.analysis.invite.okRetrans, 2);
  const f = flow.findings(c);
  assert.ok(f.some((x) => x.level === "warn" && /no ACK/.test(x.text) && /32 seconds/.test(x.text)));
  assert.ok(f.some((x) => /retransmitted 2 times/.test(x.text)));
});

test("findings: 407 followed by an INVITE with credentials is normal", () => {
  const R407 = msg("SIP/2.0 407 Proxy Authentication Required", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=s1", "Call-ID: c1@x", "CSeq: 1 INVITE", 'Proxy-Authenticate: Digest realm="example.com", nonce="n1"']);
  const ACK1 = ACK.replace("To: <sip:bob@example.com>;tag=b1", "To: <sip:bob@example.com>;tag=s1");
  const INV2 = INV.replace("CSeq: 1 INVITE", "CSeq: 2 INVITE").replace("branch=z9hG4bKaaa", "branch=z9hG4bKddd").replace("Content-Type", 'Proxy-Authorization: Digest username="alice"\nContent-Type');
  const R200b = R200.replace("CSeq: 1 INVITE", "CSeq: 2 INVITE");
  const c = call([[A, S, INV], [S, A, R407], [A, S, ACK1], [A, S, INV2], [S, A, R200b]], ["10:00:00.000000", "10:00:00.010000", "10:00:00.011000", "10:00:00.050000", "10:00:02.000000"]);
  assert.equal(c.analysis.invite.final.code, 200);
  assert.equal(c.analysis.challenge, 407);
  assert.ok(flow.findings(c).some((x) => /normal digest authentication/.test(x.text)));
});

test("findings: a challenge that is never answered is a problem", () => {
  const R401 = msg("SIP/2.0 401 Unauthorized", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=s1", "Call-ID: c1@x", "CSeq: 1 INVITE"]);
  const c = call([[A, S, INV], [S, A, R401]], ["10:00:00.000000", "10:00:00.010000"]);
  assert.equal(c.analysis.invite.final.code, 401);
});

test("findings: hold and resume from the SDP direction of a re-INVITE", () => {
  const re = (cseq, branch, dir) => msg("INVITE sip:bob@example.com SIP/2.0", ["Via: SIP/2.0/UDP 192.0.2.10:5060;branch=z9hG4bK" + branch, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>;tag=b1", "Call-ID: c1@x", "CSeq: " + cseq + " INVITE", "Content-Type: application/sdp"], SDP.replace("a=sendrecv", "a=" + dir));
  const ok = (cseq) => R200.replace("CSeq: 1 INVITE", "CSeq: " + cseq + " INVITE");
  const c = call([[A, S, INV], [S, A, R200], [A, S, ACK], [A, S, re(2, "h1", "sendonly")], [S, A, ok(2)], [A, S, re(3, "h2", "sendrecv")], [S, A, ok(3)]],
    ["10:00:00.000000", "10:00:01.000000", "10:00:01.010000", "10:00:10.000000", "10:00:10.020000", "10:00:20.000000", "10:00:20.020000"]);
  assert.deepEqual(c.analysis.reinvites.map((r) => r.kind), ["hold", "resume"]);
  assert.equal(c.analysis.reinvites[0].answer.code, 200);
  assert.equal(c.analysis.invite.final.code, 200, "a re-INVITE does not replace the answer to the call");
  assert.ok(flow.findings(c).some((x) => /hold \(sendonly\)/.test(x.text)));
});

test("findings: CANCEL before the answer", () => {
  const CANCEL = msg("CANCEL sip:bob@example.com SIP/2.0", [VIA, "From: <sip:alice@example.com>;tag=a1", "To: <sip:bob@example.com>", "Call-ID: c1@x", "CSeq: 1 CANCEL"]);
  const c = call([[A, S, INV], [S, A, R180], [A, S, CANCEL]], ["10:00:00.000000", "10:00:00.500000", "10:00:03.000000"]);
  assert.equal(c.analysis.ended.method, "CANCEL");
  assert.ok(flow.findings(c).some((x) => /CANCEL sent by 192\.0\.2\.10:5060/.test(x.text)));
});

test("no timestamps: no delays, said in words", () => {
  const c = flow.parseTrace(`<--- SIP read from UDP:${A} --->\n${INV}\n<--- Transmitting (no NAT) to ${A} --->\n${R180}\n`).calls[0];
  assert.equal(c.analysis.invite.ringMs, null);
  assert.ok(flow.findings(c).some((x) => /no timestamps/.test(x.text) && /180/.test(x.text)));
});

test("summary text lists the columns and marks retransmissions", () => {
  const c = call([[A, S, INV], [A, S, INV]], ["10:00:00.000000", "10:00:00.500000"]);
  const lines = flow.summaryText(c).split("\n");
  assert.equal(lines.length, 3);
  assert.match(lines[0], /^#\s+Time\s+Delta\s+From\s+To\s+Message\s+CSeq$/);
  assert.match(lines[2], /retransmission 1/);
  assert.match(lines[2], /\+500 ms/);
});

test("each built-in example parses to the expected sequence", () => {
  const ex = flow.buildExamples();
  const seq = (t) => flow.parseTrace(t).calls[0].messages.map((m) => (m.kind === "request" ? m.method : m.code));
  assert.deepEqual(seq(ex.proxy), ["INVITE", 100, "INVITE", 180, 180, 200, 200, "ACK", "BYE", 200]);
  assert.deepEqual(seq(ex.auth), ["INVITE", 407, "ACK", "INVITE", 100, 183, 200, "ACK", "BYE", 200]);
  assert.deepEqual(seq(ex.busy), ["INVITE", 100, 486, "ACK"]);
  assert.deepEqual(seq(ex.timeout), ["INVITE", "INVITE", "INVITE", 100, 408, "ACK"]);
  const p = flow.parseTrace(ex.proxy).calls[0];
  assert.equal(p.endpoints.length, 3);
  assert.equal(p.analysis.invite.ack, true);
  const bye = p.messages.find((m) => m.method === "BYE"); /* sent by the callee: From is Bob, To is Alice (RFC 3261 §12.2.1.1) */
  assert.deepEqual([bye.from.uri, bye.to.uri], ["sip:bob@example.com", "sip:alice@example.com"]);
  assert.equal(flow.parseTrace(ex.auth).calls[0].analysis.challenge, 407);
  assert.equal(flow.parseTrace(ex.busy).calls[0].analysis.invite.final.code, 486);
  assert.equal(flow.parseTrace(ex.timeout).calls[0].analysis.retrans.INVITE, 2);
  for (const t of Object.values(ex)) for (const m of flow.parseTrace(t).messages) assert.ok(m.callId && m.cseq.num, "valid messages");
});

test("example Content-Length matches the SDP it carries", () => {
  for (const t of Object.values(flow.buildExamples())) {
    for (const m of flow.parseTrace(t).messages) {
      const cl = +(m.headers.find((h) => h[0] === "content-length") || [0, 0])[1];
      assert.equal(cl, m.sdp ? m.body.replace(/\n/g, "\r\n").length + 2 : 0, m.label);
    }
  }
});

test("garbage input never throws", () => {
  for (const g of ["", "   ", "hello\nworld", "SIP/2.0", "INVITE", "INVITE x SIP/2.0", "<--- SIP read from --->", "\u0000\u0001\ufffd", "->", "a -> b\nINVITE sip:a SIP/2.0\nVia", "Via: x\n\n\n", null, undefined]) {
    const r = flow.parseTrace(g);
    assert.ok(Array.isArray(r.messages) && Array.isArray(r.calls));
    r.calls.forEach((c) => { flow.findings(c); flow.summaryText(c); });
  }
  const huge = flow.parseTrace(Array(3000).fill(INV).join("\n\n"));
  assert.equal(huge.messages.length, 1500);
  assert.ok(huge.warnings.includes("truncated"));
});

/* ---------- capture files ---------- */

const u16 = (v, le) => { const b = Buffer.alloc(2); b[le ? "writeUInt16LE" : "writeUInt16BE"](v); return b; };
const u32 = (v, le) => { const b = Buffer.alloc(4); b[le ? "writeUInt32LE" : "writeUInt32BE"](v >>> 0); return b; };
const crlf = (m) => Buffer.from(m.replace(/\n/g, "\r\n") + (m.includes("v=0") ? "" : "\r\n\r\n"));
const ipA = [192, 0, 2, 10], ipS = [198, 51, 100, 7];
function udp(from, to, payload) {
  const d = Buffer.concat([u16(5060), u16(5060), u16(8 + payload.length), u16(0), payload]);
  return Buffer.concat([Buffer.from([0x45, 0]), u16(20 + d.length), u32(0), Buffer.from([64, 17, 0, 0, ...from, ...to]), d]);
}
const ether = (ip, vlan) => Buffer.concat([Buffer.alloc(12), vlan ? Buffer.concat([u16(0x8100), u16(5)]) : Buffer.alloc(0), u16(0x0800), ip, Buffer.alloc(6)]); /* trailing padding */
const sll = (ip) => Buffer.concat([Buffer.alloc(14), u16(0x0800), ip]);
const T = Date.UTC(2026, 11, 21, 10, 0, 1) / 1000;
function pcap(le, nano, link, frames) {
  const head = [u32(nano ? 0xa1b23c4d : 0xa1b2c3d4, le), u16(2, le), u16(4, le), u32(0, le), u32(0, le), u32(65535, le), u32(link, le)];
  return Buffer.concat(head.concat(...frames.map(([s, frac, f]) => [u32(s, le), u32(frac, le), u32(f.length, le), u32(f.length, le), f])));
}
const pad = (b) => Buffer.concat([b, Buffer.alloc((4 - (b.length % 4)) % 4)]);
const block = (type, body, le) => Buffer.concat([u32(type, le), u32(body.length + 12, le), body, u32(body.length + 12, le)]);
const shb = (le) => block(0x0a0d0d0a, Buffer.concat([u32(0x1a2b3c4d, le), u16(1, le), u16(0, le), u32(0xffffffff, le), u32(0xffffffff, le)]), le);
const idb = (le, link, tsresol) => block(1, Buffer.concat([u16(link, le), u16(0, le), u32(0, le)].concat(tsresol ? [u16(9, le), u16(1, le), Buffer.from([tsresol, 0, 0, 0]), u32(0, le)] : [])), le);
const epb = (le, units, f) => block(6, Buffer.concat([u32(0, le), u32(Number(units >> 32n), le), u32(Number(units & 0xffffffffn), le), u32(f.length, le), u32(f.length, le), pad(f)]), le);
const spb = (le, f) => block(3, Buffer.concat([u32(f.length, le), pad(f)]), le);

const inviteUdp = udp(ipA, ipS, crlf(INV)), okUdp = udp(ipS, ipA, crlf(R200));
function check(capture, times) {
  assert.equal(capture.error, "");
  const r = flow.parseTrace(capture.text);
  assert.deepEqual(r.messages.map((m) => [m.label.replace(/ \(.*/, ""), m.src, m.dst]), [["INVITE", A, S], ["200 OK", S, A]]);
  assert.deepEqual(r.messages.map((m) => m.time), times);
  assert.equal(r.messages[0].sdp.port, 4000);
  assert.equal(r.calls[0].analysis.invite.final.code, 200);
}

test("capture: pcap, little-endian, microseconds, Ethernet with 802.1Q; non-SIP packets are skipped", () => {
  const other = udp(ipA, ipS, Buffer.from("not sip"));
  const c = flow.readCapture(pcap(true, false, 1, [[T, 123456, ether(inviteUdp, true)], [T, 200000, ether(other)], [T + 2, 0, ether(okUdp)]]));
  assert.match(c.text, /^2026\/12\/21 10:00:01\.123456 192\.0\.2\.10:5060 -> 198\.51\.100\.7:5060\nINVITE /);
  check(c, [T * 1000 + 123.456, T * 1000 + 2000]);
});

test("capture: pcap, big-endian, nanoseconds, Linux cooked; an ArrayBuffer works too", () => {
  const b = pcap(false, true, 113, [[T, 500000000, sll(inviteUdp)], [T + 1, 0, sll(okUdp)]]);
  check(flow.readCapture(new Uint8Array(b).buffer), [T * 1000 + 500, T * 1000 + 1000]);
});

test("capture: pcapng with if_tsresol and simple packets", () => {
  const ns = BigInt(T) * 1000000000n;
  for (const le of [true, false]) {
    check(flow.readCapture(Buffer.concat([shb(le), idb(le, 1, 9), epb(le, ns, ether(inviteUdp)), epb(le, ns + 250000000n, ether(okUdp))])), [T * 1000, T * 1000 + 250]);
    check(flow.readCapture(Buffer.concat([shb(le), idb(le, 101), spb(le, inviteUdp), spb(le, okUdp)])), [null, null]);
  }
});

test("capture: SLL2, raw IPv6 and a whole message in one TCP segment", () => {
  const sll2 = Buffer.concat([u16(0x0800), Buffer.alloc(18), inviteUdp]);
  assert.match(flow.readCapture(pcap(true, false, 276, [[T, 0, sll2]])).text, /192\.0\.2\.10:5060 -> 198\.51\.100\.7:5060\nINVITE /);
  const tcp = Buffer.concat([u16(40000), u16(5060), u32(1), u32(1), Buffer.from([0x50, 0x18]), u16(1000), u32(0), crlf(R180)]);
  const addr = (last) => Buffer.from([0x20, 1, 0x0d, 0xb8, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, last]);
  const v6 = Buffer.concat([u32(0x60000000), u16(tcp.length), Buffer.from([6, 64]), addr(1), addr(2), tcp]);
  assert.match(flow.readCapture(pcap(true, false, 101, [[T, 0, v6]])).text, /\[2001:db8::1\]:40000 -> \[2001:db8::2\]:5060\nSIP\/2\.0 180/);
});

test("capture: truncated, garbage and oversized files give an error, never an exception", () => {
  const whole = pcap(true, false, 1, [[T, 0, ether(inviteUdp)], [T + 1, 0, ether(okUdp)]]);
  const cut = flow.readCapture(whole.subarray(0, whole.length - 10));
  assert.match(cut.error, /cut off/);
  assert.equal(flow.parseTrace(cut.text).messages.length, 1);
  assert.match(flow.readCapture(Buffer.from("hello world")).error, /not a pcap/);
  assert.match(flow.readCapture(new Uint8Array(50 * 1024 * 1024 + 1)).error, /50 MB/);
  assert.match(flow.readCapture(pcap(true, false, 1, [])).error, /No SIP messages/);
  const ng = Buffer.concat([shb(true), idb(true, 1, 9), epb(true, 1n, ether(inviteUdp))]);
  for (const g of [whole, ng]) {
    for (let n = 0; n < g.length; n++) assert.equal(typeof flow.readCapture(g.subarray(0, n)).error, "string");
    for (let n = 0; n < g.length; n++) { const bad = Buffer.from(g); bad[n] ^= 0xff; flow.parseTrace(flow.readCapture(bad).text); }
  }
  assert.equal(typeof flow.readCapture(null).error, "string");
});
