const test = require("node:test");
const assert = require("node:assert");
const conv = require("../../app/static/assets/js/labs/ip-converter.js");

const c = conv.compute;

test("every IPv4 notation reads as the same address", function () {
  const same = ["192.0.2.130", "3221226114", "0xC0000282", "0xc0000282", "c0000282", "030000001202", "0o30000001202", "11000000.00000000.00000010.10000010",
    "11000000 00000000 00000010 10000010", "11000000000000000000001010000010", "130.2.0.192.in-addr.arpa", "130.2.0.192.in-addr.arpa."];
  same.forEach(function (s) {
    const r = c(s);
    assert.ok(r.ok, s);
    assert.strictEqual(r.dotted, "192.0.2.130", s);
  });
  assert.deepStrictEqual(["192.0.2.130", "3221226114", "0xC0000282", "030000001202", "11000000000000000000001010000010", "130.2.0.192.in-addr.arpa"].map(function (s) { return c(s).detected; }),
    ["dotted", "integer", "hex", "octal", "binary", "reverse4"]);
});

test("IPv4 outputs", function () {
  const r = c("192.0.2.130");
  assert.strictEqual(r.integer, "3221226114");
  assert.strictEqual(r.hex, "0xC0000282");
  assert.strictEqual(r.octal, "030000001202");
  assert.strictEqual(r.binary, "11000000.00000000.00000010.10000010");
  assert.strictEqual(r.mapped, "::ffff:192.0.2.130 (::ffff:c000:282)");
  assert.strictEqual(r.nat64, "64:ff9b::c000:282");
  assert.strictEqual(r.sixToFour, "2002:c000:282::/48");
  assert.strictEqual(r.reverse, "130.2.0.192.in-addr.arpa");
  assert.strictEqual(c("0").dotted, "0.0.0.0");
  assert.strictEqual(c("0").octal, "0");
  assert.strictEqual(c("4294967295").dotted, "255.255.255.255");
  assert.strictEqual(c("4294967296").error, "range");
  assert.strictEqual(c("0x1FFFFFFFF").error, "unrecognized");
  assert.strictEqual(c("0400000000000").error, "unrecognized", "octal above 32 bits is 12 digits");
});

test("IPv6 outputs and the reverse name", function () {
  const r = c("2001:DB8:0:0:0:0:0:1");
  assert.strictEqual(r.detected, "ipv6");
  assert.strictEqual(r.compressed, "2001:db8::1");
  assert.strictEqual(r.expanded, "2001:0db8:0000:0000:0000:0000:0000:0001");
  assert.strictEqual(r.decimal, "42540766411282592856903984951653826561");
  assert.strictEqual(r.hex, "20010db8000000000000000000000001");
  assert.strictEqual(r.binary.split(" ").length, 8);
  assert.strictEqual(r.binary.split(" ")[0], "0010000000000001");
  assert.strictEqual(r.reverse, "1.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa");
  assert.strictEqual(r.embedded, null);
  assert.strictEqual(r.mac, null);
  const back = c(r.reverse);
  assert.strictEqual(back.detected, "reverse6");
  assert.strictEqual(back.compressed, "2001:db8::1");
});

test("embedded IPv4: mapped, NAT64 and 6to4", function () {
  assert.deepStrictEqual(c("::ffff:192.0.2.130").embedded, { kind: "ipv4-mapped", v4: "192.0.2.130" });
  assert.deepStrictEqual(c("::ffff:c000:282").embedded, { kind: "ipv4-mapped", v4: "192.0.2.130" });
  assert.deepStrictEqual(c("64:ff9b::192.0.2.130").embedded, { kind: "nat64", v4: "192.0.2.130" });
  assert.deepStrictEqual(c("2002:c000:282::1").embedded, { kind: "6to4", v4: "192.0.2.130" });
  assert.strictEqual(c("64:ff9b:1::c000:282").embedded, null, "only the /96 well-known prefix");
});

test("EUI-64: the MAC is recovered with the U/L bit flipped back", function () {
  assert.strictEqual(c("fe80::211:22ff:fe33:4455").mac, "00:11:22:33:44:55");
  assert.strictEqual(c("2001:db8::0211:22ff:fe33:4455").mac, "00:11:22:33:44:55");
  assert.strictEqual(c("fe80::0011:22ff:fe33:4455").mac, "02:11:22:33:44:55");
  assert.strictEqual(c("fe80::1").mac, null);
});

test("conversions round-trip", function () {
  ["192.0.2.130", "0.0.0.0", "255.255.255.255", "10.20.30.40", "198.51.100.1"].forEach(function (a) {
    const r = c(a);
    ["integer", "hex", "octal", "binary", "reverse"].forEach(function (k) { assert.strictEqual(c(r[k]).dotted, a, a + " via " + k); });
  });
  ["2001:db8::1", "::", "::1", "fe80::211:22ff:fe33:4455", "2001:db8:0:1:1:1:1:1", "64:ff9b::c000:282"].forEach(function (a) {
    const r = c(a);
    assert.strictEqual(c(r.expanded).compressed, r.compressed);
    assert.strictEqual(c(r.reverse).compressed, r.compressed);
    assert.strictEqual(BigInt(r.decimal), BigInt("0x" + r.hex));
  });
});

test("garbage never throws", function () {
  ["", "  ", "abc", "1.2.3", "1.2.3.4.5", "256.1.1.1", "::g", "12345", "0x", "0b", "0xZZ", "💥", "\u0000", "1".repeat(300), ":".repeat(50), "1.2.3.4.in-addr.arpa.x", "-1", "1e9", "1,2,3,4"].forEach(function (g) {
    assert.doesNotThrow(function () { c(g); }, g);
  });
  assert.strictEqual(c("abc").error, "unrecognized");
  assert.strictEqual(c("").error, "empty");
  assert.doesNotThrow(function () { c(null); c(undefined); c(7); });
});
