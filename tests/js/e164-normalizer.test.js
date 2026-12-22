const test = require("node:test");
const assert = require("node:assert");
const { normalize } = require("../../app/static/assets/js/labs/e164-normalizer.js");

const n = (s, o) => normalize(s, { area: "11", ...o });

test("mobile and landline, with any punctuation and prefix", () => {
  for (const s of ["11 91234-5678", "(11) 91234.5678", "91234-5678", "011 91234-5678", "0 15 11 91234-5678", "+55 11 91234-5678", "0055 11 91234-5678", "5511912345678"]) {
    assert.strictEqual(n(s).e164, "+5511912345678", s);
    assert.strictEqual(n(s).national, "(11) 91234-5678", s);
    assert.strictEqual(n(s).type, "mobile", s);
  }
  const l = n("0 21 21 2345-6789");
  assert.deepStrictEqual([l.e164, l.national, l.type, l.warnings], ["+552123456789", "(21) 2345-6789", "landline", []]);
  assert.strictEqual(n("55 91234-5678").e164, "+5555912345678", "area code 55");
});

test("prefix options off", () => {
  assert.strictEqual(n("0 15 11 91234-5678", { stripCarrier: false }).e164, null);
  assert.strictEqual(n("011 91234-5678", { stripZero: false }).e164, null);
  assert.strictEqual(n("00 55 11 91234-5678", { stripIntl: false }).e164, null);
});

test("warnings: area missing, too short, too long, unknown kind", () => {
  const warns = (r, re) => r.warnings.some((w) => re.test(w));
  const no = normalize("91234-5678", { area: "" });
  assert.ok(no.e164 === null && warns(no, /area code is missing/));
  assert.ok(warns(n("+55 91234-5678"), /area code is missing/), "the default area is not put into a +55 number");
  assert.ok(warns(n("1234"), /Too short/));
  assert.ok(warns(n("1234567890123456"), /15 digits/));
  assert.ok(warns(n("11 912345-67890"), /Too long/));
  const odd = n("11 7123-4567");
  assert.ok(odd.type === null && odd.e164 === "+551171234567" && warns(odd, /neither/));
});

test("non-geographic numbers stay national", () => {
  for (const [s, national] of [["0800 123 4567", "0800 1234567"], ["0300-123-4567", "0300 1234567"], ["4004-1234", "4004-1234"]]) {
    const r = n(s);
    assert.deepStrictEqual([r.e164, r.national, r.type], [null, national, "nongeographic"], s);
  }
});

test("other countries are only cleaned and length-checked", () => {
  assert.strictEqual(n("+1 (212) 555-0100").e164, "+12125550100");
  assert.strictEqual(n("00 351 210 000 000").e164, "+351210000000");
  assert.strictEqual(n("+1234567890123456").e164, null);
  assert.strictEqual(n("+123").e164, null);
  assert.strictEqual(normalize("212 555 0100", { cc: "1", area: "" }).e164, "+12125550100");
});

test("bad input", () => {
  assert.strictEqual(n("").error, "empty");
  assert.strictEqual(n(undefined).error, "empty");
  for (const s of ["abc", "11+91234", "()", "1".repeat(41)]) assert.strictEqual(n(s).error, "chars", s);
  assert.strictEqual(n("1", { cc: "" }).error, "cc");
  assert.strictEqual(n("1", { area: "1" }).error, "area");
});
