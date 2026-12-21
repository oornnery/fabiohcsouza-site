const test = require("node:test");
const assert = require("node:assert");
const { compute, codecs } = require("../../app/static/assets/js/labs/voip-bandwidth.js");

const base = { codec: "g711u", ptime: 20, calls: 1, ip: 4, srtp: "none", l2: "none", tunnel: "none" };
const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} != ${b}`);

test("G.711 at 20 ms over IPv4", () => {
  const r = compute(base);
  assert.strictEqual(r.payload, 160);
  assert.strictEqual(r.pps, 50);
  assert.strictEqual(r.ip, 200);
  near(r.ipKbps, 80);
  near(compute({ ...base, l2: "eth" }).l2Kbps, 87.2);
});

test("G.729 at 20 ms over IPv4", () => {
  const r = compute({ ...base, codec: "g729", l2: "eth" });
  assert.strictEqual(r.payload, 20);
  near(r.ipKbps, 24);
  near(r.l2Kbps, 31.2);
});

test("every codec gives its own payload at its default packetization", () => {
  const payload = (codec, ptime) => compute({ ...base, codec, ptime }).payload;
  assert.strictEqual(payload("g722", 20), 160);
  assert.strictEqual(payload("g726", 20), 80);
  assert.strictEqual(payload("gsm", 20), 33);
  assert.strictEqual(payload("ilbc20", 20), 38);
  assert.strictEqual(payload("ilbc30", 30), 50);
  assert.strictEqual(compute({ ...base, codec: "opus", opusKbps: 32 }).payload, 80);
});

test("the packetization time must be one the codec allows", () => {
  assert.strictEqual(compute({ ...base, codec: "gsm", ptime: 10 }).error, "ptime");
  assert.strictEqual(compute({ ...base, codec: "ilbc30", ptime: 20 }).error, "ptime");
});

test("headers: IPv6, SRTP tags, layer 2 extras and the wire rate", () => {
  assert.strictEqual(compute({ ...base, ip: 6 }).ip, 220);
  assert.strictEqual(compute({ ...base, srtp: "80" }).ip, 210);
  assert.strictEqual(compute({ ...base, srtp: "32" }).ip, 204);
  assert.strictEqual(compute({ ...base, l2: "vlan" }).frame, 222);
  assert.strictEqual(compute({ ...base, l2: "eth", preamble: true }).frame, 238);
  assert.strictEqual(compute({ ...base, l2: "eth", pppoe: true, mpls: 2 }).frame, 234);
  assert.strictEqual(compute({ ...base, preamble: true }).frame, 200);
});

test("tunnels", () => {
  assert.strictEqual(compute({ ...base, tunnel: "gre" }).tunnel, 224);
  assert.strictEqual(compute({ ...base, tunnel: "wg" }).tunnel, 260);
  assert.strictEqual(compute({ ...base, tunnel: "wg", ip: 6 }).tunnel, 300);
  const esp = compute({ ...base, tunnel: "esp" });
  assert.strictEqual(esp.tunnelEstimate, true);
  assert.strictEqual((esp.tunnel - 20 - 8 - 16 - 12) % 16, 0);
});

test("calls, activity factor and RTCP scale the total", () => {
  const r = compute({ ...base, l2: "eth", calls: 100 });
  near(r.totalL2Kbps, 8720);
  near(compute({ ...base, vad: true, activity: 60 }).ipKbps, 48);
  near(compute({ ...base, rtcp: true }).ipKbps, 84);
  near(compute({ ...base, vad: false, activity: 5 }).ipKbps, 80);
});

test("garbage input gives an error, never NaN or an exception", () => {
  for (const bad of [undefined, null, {}, "x", 7, { ...base, calls: "abc" }, { ...base, calls: 0 }, { ...base, calls: 1.5 },
    { ...base, codec: "constructor" }, { ...base, ptime: "x" }, { ...base, tunnel: "constructor", l2: "toString" },
    { ...base, codec: "opus", opusKbps: -1 }, { ...base, vad: true, activity: 0 }, { ...base, mpls: -2 }]) {
    const r = compute(bad);
    if (r.error === undefined) for (const v of Object.values(r)) assert.ok(typeof v !== "number" || Number.isFinite(v));
  }
  assert.ok(compute({ ...base, calls: "abc" }).error);
  assert.ok(compute({ ...base, calls: "" }).error);
});

test("the codec table has unique ids", () => {
  assert.strictEqual(new Set(codecs.map((c) => c.id)).size, codecs.length);
});
