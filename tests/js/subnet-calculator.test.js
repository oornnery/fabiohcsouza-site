const test = require("node:test");
const assert = require("node:assert");
const calc = require("../../app/static/assets/js/labs/subnet-calculator.js");
const conv = require("../../app/static/assets/js/labs/ip-converter.js");

const c = calc.compute;

test("/24, /26, /8 and /0 of IPv4", function () {
  const a = c("192.0.2.130/26");
  assert.strictEqual(a.cidr, "192.0.2.128/26");
  assert.strictEqual(a.broadcast, "192.0.2.191");
  assert.strictEqual(a.first, "192.0.2.129");
  assert.strictEqual(a.lastHost, "192.0.2.190");
  assert.strictEqual(a.total, "64");
  assert.strictEqual(a.usable, "62");
  assert.strictEqual(a.netmask, "255.255.255.192");
  assert.strictEqual(a.wildcard, "0.0.0.63");
  assert.strictEqual(a.prev, "192.0.2.64/26");
  assert.strictEqual(a.next, "192.0.2.192/26");
  assert.strictEqual(a.scope, "documentation");
  assert.strictEqual(a.cls, "C");
  assert.deepStrictEqual(a.bin.network, { net: "11000000.00000000.00000010.10", host: "000000" });
  const b = c("198.51.100.7/24");
  assert.strictEqual(b.network, "198.51.100.0");
  assert.strictEqual(b.broadcast, "198.51.100.255");
  assert.strictEqual(b.usable, "254");
  const d = c("10.1.2.3/8");
  assert.strictEqual(d.cidr, "10.0.0.0/8");
  assert.strictEqual(d.total, "16777216");
  assert.strictEqual(d.scope, "private");
  const z = c("0.0.0.0/0");
  assert.strictEqual(z.total, "4294967296");
  assert.strictEqual(z.netmask, "0.0.0.0");
  assert.strictEqual(z.wildcard, "255.255.255.255");
  assert.strictEqual(z.prev, null);
  assert.strictEqual(z.next, null);
  assert.strictEqual(z.scope, "mixed");
});

test("/30, /31 (RFC 3021) and /32", function () {
  const p = c("203.0.113.5/30");
  assert.deepStrictEqual([p.first, p.lastHost, p.broadcast, p.usable], ["203.0.113.5", "203.0.113.6", "203.0.113.7", "2"]);
  const q = c("203.0.113.5/31");
  assert.deepStrictEqual([q.first, q.lastHost, q.broadcast, q.total, q.usable, q.note], ["203.0.113.4", "203.0.113.5", null, "2", "2", "p2p-31"]);
  const h = c("203.0.113.5/32");
  assert.deepStrictEqual([h.first, h.lastHost, h.broadcast, h.total, h.usable, h.note], ["203.0.113.5", "203.0.113.5", null, "1", "1", "host-32"]);
  assert.strictEqual(c("203.0.113.5").prefix, 32);
});

test("neighbours stop at the ends of the address space", function () {
  assert.strictEqual(c("255.255.255.255/32").next, null);
  assert.strictEqual(c("255.255.255.255/32").scope, "broadcast");
  assert.strictEqual(c("0.0.0.0/32").prev, null);
  assert.strictEqual(c("255.255.255.0/24").next, null);
});

test("the mask can be dotted, as netmask or as wildcard", function () {
  assert.strictEqual(c("192.0.2.130 255.255.255.192").prefix, 26);
  assert.strictEqual(c("192.0.2.130 255.255.255.192").read, "netmask");
  assert.strictEqual(c("192.0.2.130/255.255.255.192").prefix, 26);
  assert.strictEqual(c("192.0.2.130 0.0.0.63").prefix, 26);
  assert.strictEqual(c("192.0.2.130 0.0.0.63").read, "wildcard");
  assert.strictEqual(c("192.0.2.130 0.0.0.0").prefix, 0, "an all-zero mask is a netmask (/0)");
  assert.strictEqual(c("192.0.2.130 255.255.255.255").prefix, 32);
  assert.strictEqual(c("192.0.2.130 255.255.255.0").netmask, "255.255.255.0");
});

test("invalid masks, prefixes and addresses are errors, never exceptions", function () {
  assert.strictEqual(c("192.0.2.130 255.0.255.0").error, "bad-mask");
  assert.strictEqual(c("192.0.2.130/255.0.255.0").error, "bad-mask");
  assert.strictEqual(c("192.0.2.130 0.255.0.255").error, "bad-mask");
  assert.strictEqual(c("192.0.2.130/33").error, "bad-prefix");
  assert.strictEqual(c("2001:db8::/129").error, "bad-prefix");
  assert.strictEqual(c("192.0.2.130/-1").error, "bad-prefix");
  assert.strictEqual(c("192.0.2.130/24/8").error, "bad-prefix");
  assert.strictEqual(c("192.0.2.130/abc").error, "bad-prefix");
  assert.strictEqual(c("2001:db8::1 255.255.255.0").error, "bad-prefix");
  assert.strictEqual(c("192.0.2.256/24").error, "bad-address");
  assert.strictEqual(c("192.0.2/24").error, "bad-address");
  assert.strictEqual(c("192.0.02.1/24").error, "bad-address");
  assert.strictEqual(c("").error, "empty");
  assert.strictEqual(c("   ").error, "empty");
  ["a b c", "::::", "1:2:3:4:5:6:7:8:9", "1::2::3", "\u0000", "💥", "999.999.999.999/99", "/", "/24", "[::1", "0x10", "1e3/4", "1.2.3.4 5.6.7.8 9"].forEach(function (g) {
    assert.doesNotThrow(function () { c(g); }, g);
    assert.strictEqual(c(g).ok, false, g);
  });
  assert.doesNotThrow(function () { c(null); c(undefined); c(42); });
});

test("the special-purpose ranges", function () {
  const scope = function (s) { return c(s).scope; };
  assert.strictEqual(scope("10.0.0.1/32"), "private");
  assert.strictEqual(scope("172.16.5.1/32"), "private");
  assert.strictEqual(scope("172.32.0.1/32"), "public");
  assert.strictEqual(scope("192.168.1.1/24"), "private");
  assert.strictEqual(scope("100.64.0.1/32"), "cgnat");
  assert.strictEqual(scope("100.128.0.1/32"), "public");
  assert.strictEqual(scope("127.0.0.1/8"), "loopback");
  assert.strictEqual(scope("169.254.1.1/16"), "link-local");
  assert.strictEqual(scope("192.0.2.1/24"), "documentation");
  assert.strictEqual(scope("198.51.100.1/24"), "documentation");
  assert.strictEqual(scope("203.0.113.1/24"), "documentation");
  assert.strictEqual(scope("198.18.0.1/15"), "benchmarking");
  assert.strictEqual(scope("224.0.0.251/32"), "multicast");
  assert.strictEqual(scope("240.0.0.1/32"), "reserved");
  assert.strictEqual(scope("0.1.2.3/32"), "this-network");
  assert.strictEqual(scope("8.8.8.0/24"), "public");
  assert.strictEqual(scope("192.0.2.0/23"), "mixed", "a block that holds a special range");
  assert.strictEqual(c("224.0.0.1/32").cls, "D");
  assert.strictEqual(c("10.0.0.1/32").cls, "A");
  assert.strictEqual(c("172.16.0.1/32").cls, "B");
  assert.strictEqual(c("250.0.0.1/32").cls, "E");
});

test("split by count and by prefix, with the cap on the list", function () {
  const s = c("192.0.2.0/24", { count: 4 }).split;
  assert.strictEqual(s.prefix, 26);
  assert.strictEqual(s.count, "4");
  assert.deepStrictEqual(s.rows.map(function (r) { return r.cidr; }), ["192.0.2.0/26", "192.0.2.64/26", "192.0.2.128/26", "192.0.2.192/26"]);
  assert.strictEqual(s.rows[1].first, "192.0.2.65");
  assert.strictEqual(s.rows[1].lastHost, "192.0.2.126");
  assert.strictEqual(c("192.0.2.0/24", { count: 3 }).split.rounded, true);
  assert.strictEqual(c("192.0.2.0/24", { count: 3 }).split.prefix, 26);
  assert.strictEqual(c("192.0.2.0/24", { count: 4 }).split.rounded, false);
  const p = c("10.0.0.0/8", { prefix: 24 }).split;
  assert.strictEqual(p.count, "65536");
  assert.strictEqual(p.shown, 256);
  assert.strictEqual(p.capped, true);
  assert.strictEqual(p.rows.length, 256);
  assert.strictEqual(c("192.0.2.0/24", { prefix: "25" }).split.capped, false);
  ["", "abc", "24", "33", "1", "0", "-3"].forEach(function (bad) {
    const r = c("192.0.2.0/24", { prefix: bad === "" ? "" : bad });
    if (bad === "") assert.strictEqual(r.split, undefined);
    else assert.strictEqual(r.split.error, "bad-split", bad);
  });
  assert.strictEqual(c("192.0.2.0/24", { count: 1 }).split.error, "bad-split");
  assert.strictEqual(c("192.0.2.0/30", { count: 8 }).split.error, "bad-split");
  const v6 = c("2001:db8::/32", { prefix: 36 }).split;
  assert.strictEqual(v6.count, "16");
  assert.strictEqual(v6.rows[1].cidr, "2001:db8:1000::/36");
});

test("IPv6 compression follows RFC 5952", function () {
  const f = calc.format6, p = function (s) { return calc.parseAddress(s).value; };
  assert.strictEqual(f(p("::")), "::");
  assert.strictEqual(f(p("::1")), "::1");
  assert.strictEqual(f(p("2001:0db8:0000:0000:0000:0000:0000:0001")), "2001:db8::1");
  assert.strictEqual(f(p("2001:db8:0:0:1:0:0:1")), "2001:db8::1:0:0:1", "the longest run wins, the leftmost on a tie");
  assert.strictEqual(f(p("2001:db8:0:0:0:1:0:0")), "2001:db8::1:0:0", "the longest run wins");
  assert.strictEqual(f(p("2001:0:0:1:0:0:0:1")), "2001:0:0:1::1");
  assert.strictEqual(f(p("2001:db8:0:1:1:1:1:1")), "2001:db8:0:1:1:1:1:1", "a single zero group is never compressed");
  assert.strictEqual(f(p("0:0:1:0:0:1:0:0")), "::1:0:0:1:0:0", "the leftmost of equal runs");
  assert.strictEqual(f(p("2001:DB8::ABCD")), "2001:db8::abcd", "lowercase");
  assert.strictEqual(f(p("1:2:3:4:5:6:7:0")), "1:2:3:4:5:6:7:0");
  assert.strictEqual(f(p("0:2:3:4:5:6:7:8")), "0:2:3:4:5:6:7:8");
  assert.strictEqual(f(p("::ffff:192.0.2.1")), "::ffff:c000:201");
  assert.strictEqual(calc.expand6(p("::1")), "0000:0000:0000:0000:0000:0000:0000:0001");
  assert.strictEqual(f(p("[2001:db8::1]")), "2001:db8::1");
  assert.strictEqual(f(p("fe80::1%eth0")), "fe80::1");
});

test("IPv6 subnets: /64, /127, /128, nibble and non-nibble prefixes", function () {
  const a = c("2001:db8:abcd::1/56");
  assert.strictEqual(a.cidr, "2001:db8:abcd::/56");
  assert.strictEqual(a.last, "2001:db8:abcd:ff:ffff:ffff:ffff:ffff");
  assert.strictEqual(a.total, "4722366482869645213696");
  assert.strictEqual(a.power, "2^72");
  assert.strictEqual(a.slash64, "256");
  assert.strictEqual(a.arpa, "0.0.d.c.b.a.8.b.d.0.1.0.0.2.ip6.arpa");
  assert.strictEqual(a.scope, "documentation");
  const b = c("2001:db8::1/64");
  assert.strictEqual(b.slash64, "1");
  assert.strictEqual(b.total, "18446744073709551616");
  assert.strictEqual(b.arpa, "0.0.0.0.0.0.0.0.8.b.d.0.1.0.0.2.ip6.arpa");
  const n = c("2001:db8::/57");
  assert.strictEqual(n.arpa, null, "57 is not a multiple of 4");
  assert.strictEqual(c("2001:db8::/32").arpa, "8.b.d.0.1.0.0.2.ip6.arpa");
  assert.strictEqual(c("::/0").arpa, "ip6.arpa");
  const r = c("2001:db8::5/127");
  assert.deepStrictEqual([r.cidr, r.total, r.first, r.lastHost, r.note], ["2001:db8::4/127", "2", "2001:db8::4", "2001:db8::5", "p2p-127"]);
  const h = c("2001:db8::5/128");
  assert.deepStrictEqual([h.total, h.slash64, h.note], ["1", null, "host-128"]);
  assert.strictEqual(c("2001:db8::5").prefix, 128);
  assert.strictEqual(c("::/0").total, (1n << 128n).toString());
  assert.strictEqual(c("::/0").next, null);
});

test("IPv6 types", function () {
  const scope = function (s) { return c(s).scope; };
  assert.strictEqual(scope("::1"), "loopback");
  assert.strictEqual(scope("::"), "unspecified");
  assert.strictEqual(scope("::ffff:192.0.2.1/128"), "ipv4-mapped");
  assert.strictEqual(scope("64:ff9b::192.0.2.1/128"), "nat64");
  assert.strictEqual(scope("fe80::1/64"), "link-local");
  assert.strictEqual(scope("fd12:3456::/48"), "ula");
  assert.strictEqual(scope("fc00::/7"), "ula");
  assert.strictEqual(scope("ff02::1/128"), "multicast");
  assert.strictEqual(scope("2001:db8::/32"), "documentation");
  assert.strictEqual(scope("3fff::/20"), "documentation");
  assert.strictEqual(scope("2002::/16"), "6to4");
  assert.strictEqual(scope("2606:4700::/32"), "global");
  assert.strictEqual(scope("4000::/3"), "reserved");
  assert.strictEqual(scope("2001::/16"), "mixed");
});

test("the converter reads addresses the same way", function () {
  const inputs = ["192.0.2.130", "0.0.0.0", "255.255.255.255", "192.0.2.256", "192.0.02.1", "1.2.3", "::", "::1", "2001:db8::1", "2001:DB8:0:0:0:0:0:1", "::ffff:192.0.2.1",
    "[2001:db8::1]", "fe80::1%eth0", "1:2:3:4:5:6:7:8", "1:2:3:4:5:6:7::", "1::2::3", ":::", "1:2:3:4:5:6:7:8:9", "g::1", "12345::1", "", "garbage", "64:ff9b::192.0.2.1", "::1.2.3.4"];
  inputs.forEach(function (s) {
    const a = calc.parseAddress(s), b = conv.parseAddress(s);
    assert.deepStrictEqual(a, b, "parseAddress differs for " + JSON.stringify(s));
    if (a) assert.strictEqual(calc.format6(a.value), conv.format6(a.value));
  });
  assert.strictEqual(calc.format4(3221226114n), conv.format4(3221226114n));
  assert.strictEqual(calc.expand6(1n), conv.expand6(1n));
});
