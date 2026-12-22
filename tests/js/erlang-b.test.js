const test = require("node:test");
const assert = require("node:assert");
const { compute, blocking, trunksFor } = require("../../app/static/assets/js/labs/erlang-b.js");

const near = (a, b, tol) => assert.ok(Math.abs(a - b) <= tol, `${a} != ${b}`);
const base = { mode: "calls", calls: 200, duration: 180, trunks: 15, target: 1 };

test("known Erlang B values", () => {
  assert.strictEqual(blocking(1, 1), 0.5);
  assert.strictEqual(blocking(10, 0), 1);
  near(blocking(2, 2), 0.4, 1e-12);
  near(blocking(10, 10), 0.2146, 5e-5);
  near(blocking(10, 18), 0.00714, 5e-6);
  assert.strictEqual(trunksFor(10, 0.01), 18);
  assert.strictEqual(trunksFor(0, 0.01), 1);
});

test("calls and duration become erlangs", () => {
  const r = compute(base);
  assert.strictEqual(r.load, 10);
  assert.strictEqual(r.needed, 18);
  near(r.carried, 10 * (1 - r.blocking), 1e-12);
  assert.strictEqual(compute({ ...base, mode: "erlangs", load: 10 }).needed, 18);
});

test("a large load does not overflow", () => {
  const r = compute({ ...base, mode: "erlangs", load: 100000, trunks: 200000, target: 0.001 });
  assert.ok(Number.isFinite(r.blocking) && r.needed > 100000);
});

test("bad input gives an error", () => {
  for (const bad of [undefined, {}, { ...base, calls: "" }, { ...base, duration: -1 }, { ...base, trunks: 1.5 },
    { ...base, target: 0 }, { ...base, mode: "erlangs", load: "x" }, { ...base, calls: 1e7, duration: 86400 }]) {
    assert.ok(compute(bad).error);
  }
});
