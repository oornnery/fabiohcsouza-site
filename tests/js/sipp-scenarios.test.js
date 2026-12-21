const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { execFileSync } = require("node:child_process");
const sipp = require("../../app/static/assets/js/labs/sipp-scenarios.js");

/* Node has no XML parser: a small checker for what SIPp scenarios use (tags, attributes, comments, CDATA, DOCTYPE) */
function wellFormed(text) {
  const body = text.replace(/<\?xml[^>]*\?>/, "").replace(/<!DOCTYPE[^>]*>/, "").replace(/<!--[\s\S]*?-->/g, "").replace(/<!\[CDATA\[[\s\S]*?\]\]>/g, "");
  const stack = [];
  let pos = 0, root = 0;
  const tag = /<(\/?)([A-Za-z_][\w:.-]*)((?:\s+[\w:.-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/g;
  let m;
  while ((m = tag.exec(body))) {
    const between = body.slice(pos, m.index);
    assert.ok(!/[<&]/.test(between), "stray < or & in text: " + between.slice(0, 40));
    pos = tag.lastIndex;
    if (m[1]) assert.equal(stack.pop(), m[2], "closing tag " + m[2]);
    else if (!m[4]) { if (!stack.length) root++; stack.push(m[2]); }
    else if (!stack.length) root++;
  }
  assert.ok(!/[<]/.test(body.slice(pos)), "unparsed markup");
  assert.equal(stack.length, 0, "unclosed " + stack.join(","));
  assert.equal(root, 1, "one root element");
}

const base = { scenario: "uac", target: "203.0.113.10:5060", transport: "udp", callee: "1002", total: 1 };

test("every scenario is well-formed XML with the SIPp doctype and a scenario root", () => {
  assert.equal(sipp.SCENARIOS.length, 8);
  for (const s of sipp.SCENARIOS) {
    assert.match(s.xml, /^<\?xml version="1\.0" encoding="ISO-8859-1" \?>\n<!DOCTYPE scenario SYSTEM "sipp\.dtd">/, s.id);
    assert.match(s.xml, /<scenario name="[^"]+">/, s.id);
    wellFormed(s.xml);
    assert.ok(!/[^\x00-\x7f]/.test(s.xml), s.id + " is plain ASCII (the file says ISO-8859-1)");
  }
});

test("the checker rejects broken XML", () => {
  assert.throws(() => wellFormed("<scenario><send></scenario>"));
  assert.throws(() => wellFormed('<scenario name=x></scenario>'));
  assert.throws(() => wellFormed("<scenario>a < b</scenario>"));
});

test("scenarios only use SIPp keywords that exist", () => {
  const known = /^(service|remote_ip|remote_port|local_ip|local_port|local_ip_type|transport|call_id|call_number|branch|pid|media_ip|media_port|media_ip_type|len|cseq|peer_tag_param|authentication|field\d+|last_(Via|From|To|Call-ID|CSeq|Record-Route):?)$/;
  for (const s of sipp.SCENARIOS) {
    const inCdata = (s.xml.match(/<!\[CDATA\[[\s\S]*?\]\]>/g) || []).join("\n");
    for (const k of inCdata.match(/\[[A-Za-z_][\w:-]*\]/g) || []) assert.match(k.slice(1, -1), known, s.id + " " + k);
  }
});

test("every scenario sends and expects what its name says", () => {
  const by = Object.fromEntries(sipp.SCENARIOS.map((s) => [s.id, s.xml]));
  assert.match(by.uac, /INVITE[\s\S]*response="180"[\s\S]*response="200" rtd="true"[\s\S]*ACK[\s\S]*<pause milliseconds="5000"\/>[\s\S]*BYE/);
  assert.match(by.uas, /request="INVITE"[\s\S]*SIP\/2\.0 200 OK[\s\S]*request="ACK"[\s\S]*request="BYE"/);
  assert.match(by.options, /OPTIONS sip:/);
  assert.match(by.register, /REGISTER[\s\S]*response="401" auth="true"[\s\S]*\[authentication\][\s\S]*response="200"/);
  assert.match(by["invite-auth"], /response="407" auth="true"[\s\S]*CSeq: 1 ACK[\s\S]*CSeq: 2 INVITE[\s\S]*\[authentication\]/);
  assert.match(by["dtmf-pcap"], /play_pcap_audio="pcap\/g711a\.pcap"[\s\S]*play_pcap_audio="pcap\/dtmf_2833_1\.pcap"/);
  assert.match(by["dtmf-pcap"], /a=rtpmap:101 telephone-event\/8000/);
  assert.match(by["dtmf-info"], /Content-Type: application\/dtmf-relay[\s\S]*Signal=1/);
  assert.match(by["csv-load"], /\[field0\][\s\S]*\[field1\]/);
});

test("command: the plain call", () => {
  assert.equal(sipp.buildCommand(base).command, "sipp -sf uac.xml -s 1002 -m 1 203.0.113.10:5060");
});

test("command: every option in its place", () => {
  const r = sipp.buildCommand({ ...base, transport: "tcp", localIp: "192.0.2.20", localPort: "5080", authUser: "1001", authPass: "secret", rate: "5", limit: "50", total: "500", traceErr: true, traceMsg: true });
  assert.equal(r.command, "sipp -sf uac.xml -t t1 -i 192.0.2.20 -p 5080 -s 1002 -au 1001 -ap secret -r 5 -l 50 -m 500 -trace_err -trace_msg 203.0.113.10:5060");
  assert.deepEqual(r.errors, []);
});

test("command: transports, UAS and CSV", () => {
  assert.match(sipp.buildCommand({ ...base, transport: "udp" }).command, /^sipp -sf uac\.xml -s/);
  assert.match(sipp.buildCommand({ ...base, transport: "tls" }).command, / -t l1 /);
  assert.ok(sipp.buildCommand({ ...base, transport: "tls" }).notes.some((n) => /cacert\.pem/.test(n)));
  const uas = sipp.buildCommand({ scenario: "uas", target: "203.0.113.10:5060", localIp: "192.0.2.20", localPort: "5060", callee: "1002", rate: "5" });
  assert.equal(uas.command, "sipp -sf uas.xml -i 192.0.2.20 -p 5060", "a UAS has no target, callee, rate or limit");
  const csv = sipp.buildCommand({ ...base, scenario: "csv-load", rate: "5", limit: "50", total: "500" });
  assert.equal(csv.command, "sipp -sf csv-load.xml -inf users.csv -r 5 -l 50 -m 500 203.0.113.10:5060");
  assert.ok(csv.notes.some((n) => /users\.csv/.test(n)));
  assert.ok(sipp.buildCommand({ ...base, scenario: "dtmf-pcap" }).notes.some((n) => /CAP_NET_RAW/.test(n)));
  assert.equal(sipp.buildCommand({ ...base, scenario: "register", target: "[2001:db8::1]:5060" }).command, "sipp -sf register.xml -s 1002 -m 1 '[2001:db8::1]:5060'", "an IPv6 target is quoted for the shell");
});

test("command: invalid values are reported, not passed on", () => {
  assert.ok(sipp.buildCommand({ ...base, target: "" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, target: "host; reboot" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, target: "-trace_err" }).errors.length, "a target cannot look like an option");
  assert.ok(sipp.buildCommand({ ...base, rate: "0" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, rate: "5x" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, total: "-1" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, localPort: "70000" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, localIp: "1.2.3.4; id" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, callee: "a b" }).errors.length);
  assert.ok(sipp.buildCommand({ ...base, authUser: "a\nb" }).errors.length);
  assert.ok(sipp.buildCommand({ scenario: "nope" }).errors.length);
});

test("shell quoting: the value arrives as one argument, whatever it holds", () => {
  const nasty = ["plain", "it's", "a b", "$(id)", "`id`", "x; echo pwned", "'; echo pwned; '", "a\"b", "\\", "*", "é", "a\tb", "-n"];
  for (const v of nasty) {
    const got = execFileSync("sh", ["-c", "printf %s " + sipp.quote(v)], { encoding: "utf8" });
    assert.equal(got, v, JSON.stringify(v));
  }
  for (const pass of nasty) {
    const cmd = sipp.buildCommand({ ...base, scenario: "register", authUser: "1001", authPass: pass }).command;
    const argv = execFileSync("sh", ["-c", "printf '%s\\n' " + cmd.replace(/^sipp /, "")], { encoding: "utf8" }).split("\n");
    assert.equal(argv[argv.indexOf("-ap") + 1], pass, JSON.stringify(pass));
  }
});

test("XML: the caller and the call duration are filled in", () => {
  const xml = sipp.buildXml({ scenario: "uac", caller: "5511", duration: "12" });
  assert.match(xml, /From: 5511 <sip:5511@\[local_ip\]:\[local_port\]>/);
  assert.match(xml, /Contact: sip:5511@/);
  assert.match(xml, /<pause milliseconds="12000"\/>/);
  assert.ok(!/sipp@/.test(xml) && !/milliseconds="5000"/.test(xml));
  wellFormed(xml);
  assert.equal(sipp.buildXml({ scenario: "uac" }), sipp.SCENARIOS[0].xml, "no values, no changes");
  assert.match(sipp.buildXml({ scenario: "dtmf-info", duration: "20" }), /milliseconds="20000"/);
  assert.match(sipp.buildXml({ scenario: "dtmf-info", duration: "20" }), /milliseconds="1000"/, "the pauses between digits stay");
});

test("XML: a caller that could break the XML is ignored, and the error is reported", () => {
  for (const bad of ['a"><x/>', "a<b", "a&b", "a b"]) {
    const o = { scenario: "uac", caller: bad };
    assert.equal(sipp.buildXml(o), sipp.SCENARIOS[0].xml);
    assert.ok(sipp.callerError(o));
  }
  assert.ok(sipp.durationError({ duration: "abc" }) && sipp.durationError({ duration: "99999" }) && !sipp.durationError({ duration: "" }));
});

test("the CSV sample has the SEQUENTIAL line and the given numbers", () => {
  assert.equal(sipp.csvSample({ caller: "5511", callee: "5522" }).split("\n").slice(0, 2).join("|"), "SEQUENTIAL|5511;5522");
  assert.equal(sipp.csvSample({}).split("\n")[1], "1001;2001");
});

test("the documentation carries exactly the same XML as the generator", () => {
  for (const file of ["sipp-scenarios.md", "sipp-scenarios.pt.md"]) {
    const p = path.join(__dirname, "../../content/labs/sipp-scenarios", file);
    if (!fs.existsSync(p)) continue;
    const md = fs.readFileSync(p, "utf8");
    const blocks = [...md.matchAll(/```xml [^\n]*\n([\s\S]*?)```/g)].map((m) => m[1]);
    assert.equal(blocks.length, sipp.SCENARIOS.length, file);
    blocks.forEach((b, i) => assert.equal(b, sipp.SCENARIOS[i].xml, file + " " + sipp.SCENARIOS[i].id));
  }
});
