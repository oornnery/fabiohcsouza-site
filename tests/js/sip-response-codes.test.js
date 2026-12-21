const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const { matches } = require("../../app/static/assets/js/labs/sip-response-codes.js");

const html = fs.readFileSync(path.join(__dirname, "../../app/templates/labs/tools/sip-response-codes.html"), "utf8");
const sections = html.split('<section class="sip-class"').slice(1);
const rows = [];
sections.forEach(function (sec) {
  const cls = /data-class="(\d)"/.exec(sec)[1];
  const re = /<tr id="c(\d+)" data-class="(\d)"><td class="num"><a href="#c\1">\1<\/a><\/td><td>([^<]+)<\/td>/g;
  let m;
  while ((m = re.exec(sec))) rows.push({ code: m[1], cls: cls, rowCls: m[2], phrase: m[3] });
});

test("every code is unique, between 100 and 699, inside the section of its class", function () {
  assert.ok(rows.length >= 70);
  const seen = new Set();
  rows.forEach(function (r) {
    assert.ok(!seen.has(r.code), "duplicate " + r.code);
    seen.add(r.code);
    const n = Number(r.code);
    assert.ok(n >= 100 && n <= 699, r.code);
    assert.strictEqual(String(Math.floor(n / 100)), r.cls, r.code + " is in the wrong section");
    assert.strictEqual(r.rowCls, r.cls);
  });
  assert.strictEqual((html.match(/<tr id="c/g) || []).length, rows.length, "a row without the expected shape");
});

test("the codes of RFC 3261 section 21 are all there", function () {
  const rfc3261 = [100, 180, 181, 182, 183, 200, 300, 301, 302, 305, 380, 400, 401, 402, 403, 404, 405, 406, 407, 408, 410, 413, 414, 415, 416, 420, 421, 423,
    480, 481, 482, 483, 484, 485, 486, 487, 488, 491, 493, 500, 501, 502, 503, 504, 505, 513, 600, 603, 604, 606];
  const have = new Set(rows.map(function (r) { return Number(r.code); }));
  rfc3261.forEach(function (c) { assert.ok(have.has(c), "missing " + c); });
});

test("every row links to its own id", function () {
  rows.forEach(function (r) { assert.ok(html.indexOf('href="#c' + r.code + '"') > 0); });
});

test("matches filters by code, phrase, text and class", function () {
  const row = { code: "486", phrase: "Busy Here", text: "The callee is busy on this device." };
  assert.ok(matches(row, "", "", 4));
  assert.ok(matches(row, "486", "", 4));
  assert.ok(matches(row, "busy here", "", 4));
  assert.ok(matches(row, "CALLEE device", "", 4), "all words, any order, any case");
  assert.ok(!matches(row, "487", "", 4));
  assert.ok(!matches(row, "busy trunk", "", 4));
  assert.ok(matches(row, "busy", "4", 4));
  assert.ok(!matches(row, "busy", "6", 4));
  assert.ok(matches(row, null, undefined, 4));
});
