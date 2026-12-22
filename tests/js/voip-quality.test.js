const test = require("node:test");
const assert = require("node:assert");
const { compute, rToMos, mosToR, category, codecs } = require("../../app/static/assets/js/labs/voip-quality.js");

const base = { network: 0, jitter: 0, buffer: 2, codecDelay: 0, loss: 0, burst: 1, ie: 0, bpl: 4.3 };
const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);

test("MOS from R follows G.107 Annex B", () => {
  near(rToMos(93.2), 4.41, 0.005);
  near(rToMos(80), 4.03, 0.01);
  near(rToMos(50), 2.58, 0.01);
  assert.strictEqual(rToMos(-5), 1);
  assert.strictEqual(rToMos(0), 1);
  assert.strictEqual(rToMos(101), 4.5);
  assert.strictEqual(rToMos(100), 4.5);
});

test("MOS grows with R and the conversion round-trips", () => {
  let last = 0;
  for (let r = 0; r <= 100; r += 0.5) {
    const m = rToMos(r);
    assert.ok(m >= last);
    last = m;
  }
  assert.ok(rToMos(3) === 1 && rToMos(10) > 1);
  for (const r of [10, 33.3, 50, 70, 80, 93.2, 99]) near(mosToR(rToMos(r)), r, 1e-6);
  assert.strictEqual(mosToR(1), 0);
  assert.strictEqual(mosToR(5), 100);
  assert.ok(Number.isNaN(mosToR("abc")));
});

test("G.109 categories", () => {
  assert.deepStrictEqual([95, 90, 85, 80, 75, 70, 65, 60, 55, 50, 49].map(category), [5, 5, 4, 4, 3, 3, 2, 2, 1, 1, 0]);
});

test("no delay and no loss: the default R of G.107 and the codec Ie", () => {
  const r = compute(base);
  near(r.r, 93.2, 1e-9);
  near(r.mos, 4.41, 0.005);
  near(compute({ ...base, ie: 11, bpl: 19 }).r, 82.2, 1e-9);
});

test("delay impairment Id, with the knee at 177.3 ms", () => {
  near(compute({ ...base, network: 100 }).id, 2.4, 1e-9);
  near(compute({ ...base, network: 177.3 }).id, 0.024 * 177.3, 1e-9);
  near(compute({ ...base, network: 277.3 }).id, 0.024 * 277.3 + 11, 1e-9);
  const jitter = compute({ ...base, network: 50, jitter: 20, buffer: 2, codecDelay: 20 });
  assert.strictEqual(jitter.ta, 110);
  assert.strictEqual(compute({ ...base, network: 160 }).delay150, true);
  assert.strictEqual(compute({ ...base, network: 140 }).delay150, false);
});

test("effective Ie with random and bursty loss", () => {
  near(compute({ ...base, loss: 1 }).ieEff, (95 * 1) / (1 + 4.3), 1e-9);
  near(compute({ ...base, ie: 11, bpl: 19, loss: 2 }).ieEff, 11 + 84 * 2 / (2 + 19), 1e-9);
  assert.ok(compute({ ...base, loss: 1, burst: 2 }).ieEff > compute({ ...base, loss: 1 }).ieEff);
  near(compute({ ...base, loss: 100, bpl: 4.3 }).ieEff, 95 * 100 / (100 + 4.3), 1e-9);
});

test("quality never improves with more delay or more loss", () => {
  let last = 100;
  for (let d = 0; d <= 800; d += 25) { const r = compute({ ...base, network: d }).r; assert.ok(r <= last); last = r; }
  last = 100;
  for (let p = 0; p <= 20; p += 0.5) { const r = compute({ ...base, loss: p }).r; assert.ok(r <= last); last = r; }
});

test("the dominant impairment", () => {
  assert.strictEqual(compute({ ...base, network: 400 }).dominant, "delay");
  assert.strictEqual(compute({ ...base, loss: 5 }).dominant, "loss");
  assert.strictEqual(compute({ ...base, ie: 15 }).dominant, "codec");
  assert.strictEqual(compute({ ...base, network: 50 }).dominant, "none");
});

test("garbage input gives an error, never NaN or an exception", () => {
  for (const bad of [undefined, null, {}, "x", 7, { ...base, loss: "abc" }, { ...base, loss: -1 }, { ...base, burst: 0 },
    { ...base, bpl: 0 }, { ...base, network: Infinity }, { ...base, jitter: NaN }]) {
    const r = compute(bad);
    if (r.error === undefined) for (const v of Object.values(r)) assert.ok(typeof v !== "number" || Number.isFinite(v));
    else assert.ok(typeof r.error === "string");
  }
  assert.ok(compute({ ...base, loss: "abc" }).error);
  assert.ok(compute({ ...base, loss: "" }).error);
  assert.ok(Number.isNaN(mosToR("")));
});

test("the codec table", () => {
  assert.deepStrictEqual(codecs.map((c) => [c.id, c.ie, c.bpl]), [["g711", 0, 4.3], ["g711plc", 0, 25.1], ["g729a", 11, 19], ["g7231", 15, 16.1]]);
});
