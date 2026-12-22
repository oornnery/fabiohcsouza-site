const test = require("node:test");
const assert = require("node:assert");
const { keys, unitsToMs, msToUnits, dbm0 } = require("../../app/static/assets/js/labs/dtmf-events.js");

const row = (key) => keys.find((k) => k.key === key);

test("the 16 keys with their frequencies and event codes", () => {
  assert.strictEqual(keys.length, 16);
  assert.deepStrictEqual(row("1"), { key: "1", event: 1, low: 697, high: 1209 });
  assert.deepStrictEqual(row("0"), { key: "0", event: 0, low: 941, high: 1336 });
  assert.deepStrictEqual(row("*"), { key: "*", event: 10, low: 941, high: 1209 });
  assert.deepStrictEqual(row("#"), { key: "#", event: 11, low: 941, high: 1477 });
  assert.deepStrictEqual(row("A"), { key: "A", event: 12, low: 697, high: 1633 });
  assert.deepStrictEqual(row("D"), { key: "D", event: 15, low: 941, high: 1633 });
  assert.strictEqual(new Set(keys.map((k) => `${k.low}/${k.high}`)).size, 16);
});

test("timestamp units and milliseconds", () => {
  assert.strictEqual(unitsToMs(800, 8000), 100);
  assert.strictEqual(msToUnits(20, 8000), 160);
  assert.strictEqual(msToUnits("100", "48000"), 4800);
  for (const bad of [["", 8000], [-1, 8000], [160, 0], ["x", 8000]]) {
    assert.ok(Number.isNaN(unitsToMs(...bad)));
    assert.ok(Number.isNaN(msToUnits(...bad)));
  }
});

test("volume is -dBm0", () => {
  assert.strictEqual(dbm0(10), -10);
  assert.strictEqual(dbm0(0), 0);
  for (const bad of ["", -1, 64, 1.5]) assert.ok(Number.isNaN(dbm0(bad)));
});
