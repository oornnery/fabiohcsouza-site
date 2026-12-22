const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const labs = path.join(__dirname, "../../app/static/assets/js/labs");
const calc = require(path.join(labs, "codec-calculator.js"));
const bandwidth = require(path.join(labs, "voip-bandwidth.js"));
const quality = require(path.join(labs, "voip-quality.js"));
const template = fs.readFileSync(path.join(__dirname, "../../app/templates/labs/tools/codec-calculator.html"), "utf8");

const by = (rows, id) => rows.find((r) => r.id === id);
const input = { ptime: 20, ip: 4, l2: "eth", opusKbps: 32 };

test("known values at 20 ms, IPv4, Ethernet", () => {
  const rows = calc.compute(input).rows;
  const g711 = by(rows, "g711u");
  assert.deepStrictEqual([g711.payload, g711.pps, g711.ip, g711.eth], [160, 50, 80, 87.2]);
  const g729 = by(rows, "g729");
  assert.deepStrictEqual([g729.payload, g729.pps, g729.ip, g729.eth], [20, 50, 24, 31.2]);
  assert.strictEqual(by(rows, "gsm").payload, 33);
  assert.strictEqual(by(rows, "ilbc20").payload, 38);
});

test("G.722 samples at 16 kHz and runs its RTP clock at 8 kHz", () => {
  const g722 = by(calc.compute(input).rows, "g722");
  assert.strictEqual(g722.rate, 16000);
  assert.strictEqual(g722.clock, 8000);
  assert.strictEqual(g722.pt, 9);
});

test("the MOS ceiling comes from the Ie of G.113 through the E-model", () => {
  const rows = calc.compute(input).rows;
  assert.ok(Math.abs(by(rows, "g711a").mos - 4.41) < 0.005);
  assert.ok(Math.abs(by(rows, "g729").mos - quality.rToMos(93.2 - 11)) < 0.005);
  assert.strictEqual(by(rows, "g722").mos, null);
});

test("IPv6, layer 2 and packet time change the bandwidth; unsupported packet times give nulls", () => {
  const v6 = by(calc.compute({ ...input, ip: 6 }).rows, "g711u");
  assert.strictEqual(v6.ip, 88);
  assert.strictEqual(by(calc.compute({ ...input, l2: "vlan" }).rows, "g711u").eth, 88.8);
  assert.strictEqual(by(calc.compute({ ...input, l2: "none" }).rows, "g711u").eth, 80);
  const ten = calc.compute({ ...input, ptime: 10 }).rows;
  assert.strictEqual(by(ten, "g711u").pps, 100);
  assert.strictEqual(by(ten, "gsm").payload, null);
  assert.strictEqual(by(calc.compute({ ...input, ptime: 30 }).rows, "ilbc30").payload, 50);
  assert.strictEqual(by(calc.compute({ ...input, opusKbps: 64 }).rows, "opus").payload, 160);
});

test("garbage input never throws and never gives NaN", () => {
  for (const bad of [undefined, null, {}, "x", { ptime: "x" }, { ptime: 20, opusKbps: "abc" }, { ...input, l2: "constructor" }, { ...input, ip: {} }]) {
    const r = calc.compute(bad);
    if (r.rows) for (const row of r.rows) for (const v of Object.values(row)) assert.ok(typeof v !== "number" || Number.isFinite(v));
    else assert.ok(r.error);
  }
});

test("the three scripts carry the same codec rows", () => {
  const shared = ["id", "name", "kbps", "frameMs", "frameBytes", "ptimes"];
  const pick = (list) => list.map((c) => Object.fromEntries(shared.map((k) => [k, c[k]])));
  assert.deepStrictEqual(pick(bandwidth.codecs), pick(calc.codecs));
  for (const q of quality.codecs) {
    const c = calc.codecs.find((x) => x.id.startsWith(q.id.slice(0, 4)));
    if (c && c.ie !== null) assert.strictEqual(q.ie, c.ie, q.id);
  }
  assert.strictEqual(quality.codecs.find((q) => q.id === "g729a").ie, calc.codecs.find((c) => c.id === "g729").ie);
  assert.strictEqual(quality.codecs.find((q) => q.id === "g711").ie, calc.codecs.find((c) => c.id === "g711u").ie);
});

test("the server-rendered rows of the template match the default view of the script", () => {
  const literal = template.match(/\{"id": [^}]*\}/g).map((s) => JSON.parse(s.replace(/\bnone\b/g, "null")));
  const expected = calc.defaultRows();
  assert.strictEqual(literal.length, expected.length);
  assert.deepStrictEqual(literal.map((r) => r.id), expected.map((r) => r.id));
  for (const row of expected) assert.deepStrictEqual(by(literal, row.id), row, row.id);
});
