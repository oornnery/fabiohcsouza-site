const test = require("node:test");
const assert = require("node:assert");
const { compute } = require("../../app/static/assets/js/labs/sip-timers.js");

const base = { t1: 500, t2: 4000, t4: 5000, transport: "udp" };

test("UDP with the default timers", () => {
  const r = compute(base);
  assert.deepStrictEqual(r.timers, { A: 500, B: 32000, D: 32000, E: 500, F: 32000, G: 500, H: 32000, I: 5000, J: 32000, K: 5000 });
  assert.deepStrictEqual(r.invite.map((x) => x.at), [500, 1500, 3500, 7500, 15500, 31500]);
  assert.deepStrictEqual(r.invite.map((x) => x.interval), [500, 1000, 2000, 4000, 8000, 16000]);
  assert.deepStrictEqual(r.nonInvite.map((x) => x.at), [500, 1500, 3500, 7500, 11500, 15500, 19500, 23500, 27500, 31500]);
});

test("reliable transport: no retransmissions", () => {
  const r = compute({ ...base, transport: "reliable" });
  assert.deepStrictEqual(r.timers, { A: null, B: 32000, D: 0, E: null, F: 32000, G: null, H: 32000, I: 0, J: 0, K: 0 });
  assert.deepStrictEqual([r.invite, r.nonInvite], [[], []]);
});

test("another T1", () => {
  const r = compute({ ...base, t1: 1000 });
  assert.strictEqual(r.timers.B, 64000);
  assert.strictEqual(r.timers.D, 32000);
});

test("bad input gives an error", () => {
  for (const bad of [undefined, {}, { ...base, t1: 0 }, { ...base, t1: "" }, { ...base, t2: 100 }, { ...base, t4: -1 }]) {
    assert.ok(compute(bad).error);
  }
});
