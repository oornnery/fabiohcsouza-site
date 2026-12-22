const t = require("node:test");
const assert = require("node:assert");
const { test } = require("../../app/static/assets/js/labs/dialplan-tester.js");

const matches = (number, pattern) => test(number, pattern).rows[0].match;
const best = (number, patterns) => test(number, patterns.join("\n")).rows.filter((r) => r.best).map((r) => r.pattern);

t("Asterisk pattern characters", () => {
  assert.ok(matches("0", "_X") && matches("9", "_x"));
  assert.ok(!matches("0", "_Z") && matches("1", "_Z"));
  assert.ok(!matches("1", "_N") && matches("2", "_N"));
  assert.ok(matches("3", "_[1-5]") && !matches("6", "_[1-5]") && matches("7", "_[1-57]"));
  assert.ok(matches("0123", "_0.") && !matches("0", "_0."));
  assert.ok(matches("0", "_0!") && matches("0123", "_0!"));
  assert.ok(matches("23456789", "_NXXX-XXXX"));
  assert.ok(matches("*97", "_*9X") && matches("+5511912345678", "_+55."));
  assert.ok(!matches("10011", "_1XXX"), "anchored");
});

t("extensions are exact, regular expressions are as written", () => {
  assert.strictEqual(test("1001", "1001").rows[0].kind, "exact");
  assert.ok(matches("*97", "*97") && !matches("10011", "1001"));
  assert.ok(matches("10011", "00.?") && !matches("10011", "^00"));
});

t("invalid patterns are reported, not thrown", () => {
  for (const p of ["_", "_[", "_[]", "_[5-1]", "_[a(]", "_1?", "(", "[", "*abc"]) {
    const row = test("1", p).rows[0];
    assert.ok(row.invalid && !row.match, p);
  }
});

t("the most specific match", () => {
  assert.deepStrictEqual(best("1001", ["_1XXX", "1001"]), ["1001"]);
  assert.deepStrictEqual(best("1001", ["_XXXX", "_1XXX", "_10XX"]), ["_10XX"]);
  assert.deepStrictEqual(best("234", ["_XXX", "_NXX"]), ["_NXX"]);
  assert.deepStrictEqual(best("1001", ["_1.", "_1XXX"]), ["_1XXX"]);
  assert.deepStrictEqual(best("12", ["_12!", "_12"]), ["_12"]);
  assert.deepStrictEqual(best("1001", ["_1XXX", "^100\\d$"]), ["^100\\d$"]);
  assert.deepStrictEqual(best("1001", ["^1\\d{3}$", "_1XXX"]), ["_1XXX"]);
  assert.deepStrictEqual(best("10", ["_10", "^100?$"]), ["_10"]);
  assert.deepStrictEqual(best("5", ["_1XXX", "("]), []);
});

t("limits", () => {
  assert.strictEqual(test("1".repeat(65), "_X.").error, "long");
  assert.strictEqual(test("1".repeat(64), "_X.").error, "");
  const many = test("1", "1\n".repeat(201));
  assert.strictEqual(many.rows.length, 200);
  assert.ok(many.truncated);
  assert.deepStrictEqual(test("", "_X").rows, []);
  assert.deepStrictEqual(test(undefined, undefined).rows, []);
});
