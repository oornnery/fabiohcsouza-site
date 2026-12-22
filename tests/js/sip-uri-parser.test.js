const test = require("node:test");
const assert = require("node:assert");
const { parse, isIPv6, isIPv4 } = require("../../app/static/assets/js/labs/sip-uri-parser.js");

const msgs = (r) => r.problems.map((p) => p.level + ": " + p.msg).join("\n");
const has = (r, level, re) => r.problems.some((p) => p.level === level && re.test(p.msg));
const param = (r, name) => r.params.find((p) => p.name === name);

test("the full name-addr example", () => {
  const r = parse('"Alice" <sip:alice@example.com:5061;transport=tls;lr?subject=x>;tag=1');
  assert.equal(r.form, "name-addr");
  assert.equal(r.display, "Alice");
  assert.equal(r.scheme, "sip");
  assert.equal(r.user, "alice");
  assert.equal(r.host, "example.com");
  assert.equal(r.hostType, "hostname");
  assert.equal(r.port, 5061);
  assert.equal(param(r, "transport").value, "tls");
  assert.equal(param(r, "lr").value, null);
  assert.deepEqual(r.headers, [{ name: "subject", value: "x" }]);
  assert.deepEqual(r.trailing.map((p) => [p.name, p.value]), [["tag", "1"]]);
  assert.equal(r.transport.value, "tls");
  assert.equal(r.problems.filter((p) => p.level !== "info").length, 0, msgs(r));
});

test("default ports follow the scheme and the transport", () => {
  assert.equal(parse("sip:example.com").defaultPort, 5060);
  assert.equal(parse("sips:example.com").defaultPort, 5061);
  assert.equal(parse("sip:example.com;transport=tls").defaultPort, 5061);
  assert.equal(parse("sip:example.com;transport=wss").defaultPort, 443);
  assert.equal(parse("sip:example.com;transport=ws").defaultPort, 80);
  assert.equal(parse("sip:example.com").transport.implied, true);
  assert.equal(parse("sips:example.com").transport.value, "tls");
  assert.ok(has(parse("sip:example.com"), "info", /SRV/));
  assert.ok(has(parse("sip:example.com:5080"), "info", /skips the SRV/));
  assert.ok(!has(parse("sip:192.0.2.1"), "info", /SRV/));
});

test("IPv4 and IPv6 hosts", () => {
  const a = parse("sip:bob@192.0.2.10:5080");
  assert.equal(a.hostType, "ipv4");
  assert.equal(a.port, 5080);
  const b = parse("sip:bob@[2001:db8::1]:5060");
  assert.equal(b.hostType, "ipv6");
  assert.equal(b.host, "2001:db8::1");
  assert.equal(b.port, 5060);
  const c = parse("sip:[2001:db8::1]");
  assert.equal(c.hostType, "ipv6");
  assert.equal(c.port, null);
  assert.equal(c.problems.filter((p) => p.level === "error").length, 0);
  const d = parse("sip:bob@2001:db8::1");
  assert.ok(has(d, "error", /must be in brackets/));
  assert.equal(d.host, "2001:db8::1");
  assert.ok(has(parse("sip:bob@[2001:db8::1"), "error", /closing \]/));
  assert.ok(has(parse("sip:bob@[zzzz::1]"), "error", /valid IPv6/));
  assert.ok(has(parse("sip:bob@[2001:db8::1]x"), "error", /Unexpected text/));
});

test("address validators", () => {
  assert.ok(isIPv4("203.0.113.9") && !isIPv4("256.1.1.1") && !isIPv4("1.2.3"));
  for (const ok of ["::", "::1", "2001:db8::", "2001:db8:0:0:0:0:0:1", "::ffff:192.0.2.1", "fe80::1"]) assert.ok(isIPv6(ok), ok);
  for (const bad of ["", ":::", "2001:db8", "1:2:3:4:5:6:7:8:9", "1::2::3", "g::1", "1:2:3:4:5:6:7::8", "::1.2.3.256"]) assert.ok(!isIPv6(bad), bad);
});

test("ports out of range or not numbers", () => {
  assert.ok(has(parse("sip:example.com:70000"), "error", /out of range/));
  assert.ok(has(parse("sip:example.com:0"), "warn", /reserved/));
  assert.ok(has(parse("sip:example.com:abc"), "error", /not a number/));
  assert.ok(has(parse("sip:example.com:"), "error", /not a number/));
  assert.equal(parse("sip:example.com:65535").problems.filter((p) => p.level === "error").length, 0);
});

test("invalid hosts", () => {
  assert.ok(has(parse("sip:999.1.1.1"), "error", /IPv4/));
  assert.ok(has(parse("sip:bob@"), "error", /host is empty/));
  assert.ok(has(parse("sip:_sip._udp.example.com"), "warn", /hostname/));
  assert.ok(has(parse("sip:a:b:c"), "error", /colon/));
});

test("a password is parsed and flagged as deprecated", () => {
  const r = parse("sip:alice:s3cret@example.com");
  assert.equal(r.user, "alice");
  assert.equal(r.password, "s3cret");
  assert.ok(has(r, "warn", /password/i));
  assert.equal(parse("sip:alice@example.com").password, null);
});

test("percent escapes are decoded and bad ones reported", () => {
  const r = parse("sip:al%20ice@example.com");
  assert.equal(r.user, "al ice");
  assert.equal(r.problems.filter((p) => p.level !== "info").length, 0, msgs(r));
  assert.ok(has(parse("sip:al%2ice@example.com"), "error", /percent escape/));
  assert.ok(has(parse("sip:al%zz@example.com"), "error", /percent escape/));
});

test("unescaped characters are reported", () => {
  const r = parse('sip:al"ice@example.com');
  assert.ok(has(r, "warn", /percent-escaped: "/));
  assert.ok(has(parse("sip:a b@example.com"), "error", /whitespace/));
  assert.ok(has(parse("sip:alice@example.com;x=a|b"), "warn", /\|/));
  assert.ok(!has(parse("sip:alice@example.com;x=a[b]:/&+$"), "warn", /escaped/));
});

test("parameters: duplicates, ttl, maddr, method, lr", () => {
  assert.ok(has(parse("sip:example.com;transport=udp;transport=tcp"), "warn", /more than once/));
  assert.ok(has(parse("sip:example.com;ttl=300;maddr=224.2.0.1"), "error", /0 to 255/));
  assert.ok(has(parse("sip:example.com;ttl=5"), "warn", /multicast maddr/));
  assert.ok(has(parse("sip:example.com;maddr=224.2.0.1"), "info", /maddr is set/));
  assert.ok(has(parse("sip:example.com;maddr"), "error", /maddr needs/));
  assert.equal(param(parse("sip:example.com;method=INVITE"), "method").value, "INVITE");
  assert.ok(has(parse("sip:example.com;lr=true"), "info", /RFC 2543/));
  assert.ok(has(parse("sip:example.com;transport"), "error", /needs a value/));
  assert.ok(has(parse("sip:example.com;transport=foo"), "info", /not one this tool knows/));
  assert.ok(has(parse("sips:example.com;transport=udp"), "warn", /sips/));
  assert.ok(!has(parse("sips:example.com;transport=sctp"), "warn", /sips/));
  assert.equal(parse("sips:example.com;transport=ws").defaultPort, 443);
  assert.equal(parse("sip:example.com;transport=ws").defaultPort, 80);
});

test("header names and values are percent-decoded", () => {
  const r = parse("sip:bob@example.com?subject=project%20x&priority=urgent&replaces=abc%40192.0.2.1%3Bto-tag%3D1");
  assert.deepEqual(r.headers.map((h) => h.name + "=" + h.value), ["subject=project x", "priority=urgent", "replaces=abc@192.0.2.1;to-tag=1"]);
});

test("user=phone and telephone numbers inside a sip URI", () => {
  const r = parse("sip:+15550100;phone-context=example.com@example.com;user=phone");
  assert.equal(r.user, "+15550100;phone-context=example.com");
  assert.ok(r.phone);
  assert.equal(r.phone.global, true);
  assert.equal(r.phone.number, "+15550100");
  assert.ok(has(r, "error", /phone-context must not/));
  const g = parse("sip:+1-555-0100@example.com;user=phone");
  assert.equal(g.phone.global, true);
  assert.equal(g.phone.digits, "+15550100");
  assert.equal(g.problems.filter((p) => p.level !== "info").length, 0, msgs(g));
  const l = parse("sip:5550100@example.com;user=phone");
  assert.equal(l.phone.global, false);
  assert.ok(has(l, "warn", /needs phone-context/));
  const l2 = parse("sip:5550100;phone-context=+1@example.com;user=phone");
  assert.equal(l2.phone.params[0].name, "phone-context");
  assert.ok(!has(l2, "warn", /needs phone-context/));
  assert.ok(has(parse("sip:alice@example.com;user=phone"), "warn", /not a valid telephone number/));
  assert.ok(has(parse("sip:+15550100@example.com"), "info", /user=phone is missing/));
  assert.equal(parse("sip:alice@example.com").phone, undefined);
});

test("tel URIs", () => {
  const g = parse("tel:+1-555-0100;ext=22");
  assert.equal(g.scheme, "tel");
  assert.equal(g.phone.global, true);
  assert.equal(g.phone.digits, "+15550100");
  assert.equal(param(g, "ext").value, "22");
  assert.equal(g.problems.length, 0, msgs(g));
  const l = parse("tel:7042;phone-context=example.com");
  assert.equal(l.phone.global, false);
  assert.equal(l.problems.length, 0, msgs(l));
  assert.ok(has(parse("tel:7042"), "error", /needs phone-context/));
  assert.ok(has(parse("tel:+15550100;phone-context=example.com"), "error", /must not/));
  assert.ok(has(parse("tel:+1555abc"), "error", /not a valid telephone/));
  assert.ok(has(parse("tel:+1234567890123456"), "warn", /15 digits/));
  assert.ok(has(parse("tel:+15550100;ext=ab"), "warn", /ext/));
  assert.ok(has(parse("tel:+15550100?x=y"), "error", /no \?headers/));
  assert.ok(has(parse("tel:7042;phone-context=bad_domain!"), "warn", /phone-context must be/));
});

test("name-addr details: display names and trailing parameters", () => {
  assert.equal(parse("Alice Smith <sip:alice@example.com>").display, "Alice Smith");
  assert.equal(parse("Alice Smith <sip:alice@example.com>").problems.filter((p) => p.level !== "info").length, 0);
  assert.equal(parse('"Smith, \\"Al\\"" <sip:alice@example.com>').display, 'Smith, "Al"');
  assert.ok(has(parse("Smith, Al <sip:alice@example.com>"), "warn", /quotes/));
  assert.ok(has(parse('"Al <sip:alice@example.com>'), "error", /closing quote|Missing|No scheme/));
  assert.ok(has(parse("<sip:alice@example.com"), "error", /closing >/));
  assert.ok(has(parse("<sip:alice@example.com> junk"), "warn", /after the >/));
  assert.equal(parse("<sip:alice@example.com>;tag=abc;expires=60").trailing.length, 2);
  assert.equal(parse("<sip:alice@example.com;transport=tcp>").trailing.length, 0);
  assert.equal(parse('"A>B" <sip:alice@example.com>').display, "A>B");
  assert.ok(has(parse("sip:alice@example.com;tag=1"), "info", /Without < >/));
});

test("case: scheme and parameter names are normalised", () => {
  const r = parse("SIP:alice@example.com;Transport=TCP");
  assert.equal(r.scheme, "sip");
  assert.equal(r.transport.value, "tcp");
  assert.equal(r.defaultPort, 5060);
});

test("garbage input does not throw", () => {
  for (const s of ["", "   ", "\n", "hello", "sip:", "sip:@", "<>", "<", ">", ";;;", "sip:;", "sip:?", "sip:a@b?", "sip:a@b?=&=", "http://example.com", "%", "sip:%", '"', "\\", "tel:", "tel:;", "sip:[", "sip:[]", "sip:[]:5060", "<sip:a@b>>", "\u0000", "sip:\u00e9@example.com", "a".repeat(10000), null, undefined, 42]) {
    assert.doesNotThrow(() => parse(s), String(s).slice(0, 20));
  }
  assert.equal(parse("").empty, true);
  assert.equal(parse("   ").empty, true);
  assert.ok(has(parse("hello"), "error", /No scheme/));
  assert.ok(has(parse("http://example.com"), "error", /not sip, sips or tel/));
});
