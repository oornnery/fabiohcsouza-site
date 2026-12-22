const test = require("node:test");
const assert = require("node:assert");
const crypto = require("node:crypto");
const { md5, sha256, parseHeader, compute } = require("../../app/static/assets/js/labs/digest-calculator.js");

test("MD5 and SHA-256 agree with node:crypto, UTF-8 and block edges included", () => {
  const node = (alg, s) => crypto.createHash(alg).update(s, "utf8").digest("hex");
  for (const s of ["", "abc", "senha çã € 𝄞", ...[55, 56, 63, 64, 65, 119, 120, 1000].map((n) => "a".repeat(n))]) {
    assert.strictEqual(md5(s), node("md5", s), "md5 " + s.length);
    assert.strictEqual(sha256(s), node("sha256", s), "sha256 " + s.length);
  }
});

const rfc2617 = {
  username: "Mufasa", realm: "testrealm@host.com", password: "Circle Of Life", method: "GET", uri: "/dir/index.html",
  nonce: "dcd98b7102dd2f0e8b11d0f600bfb0c093", qop: "auth", nc: "00000001", cnonce: "0a4f113b", algorithm: "MD5",
};

test("RFC 2617 section 3.5", () => {
  assert.strictEqual(compute(rfc2617).response, "6629fae49393a05397450978507c4ef1");
});

test("RFC 7616 section 3.9.1", () => {
  const i = {
    ...rfc2617, realm: "http-auth@example.org", password: "Circle of Life",
    nonce: "7ypf/xlj9XXwfDPEoM4URrv/xwf94BcCAzFZH4GiTo0v", cnonce: "f2/wE4q74E6zIJEtWaHKaf5wv/H5QzzpXusqGemxURZJ",
  };
  assert.strictEqual(compute({ ...i, algorithm: "SHA-256" }).response, "753927fa0e85d155564e2e272a28d1802ca10daf4496794697cf8db5856cb6c1");
  assert.strictEqual(compute(i).response, "8ca523f5e9506fed4657c9700eebdbec");
});

test("without qop and with MD5-sess", () => {
  const plain = compute({ ...rfc2617, qop: "none", nc: "", cnonce: "" });
  assert.strictEqual(plain.response, md5(plain.ha1 + ":" + rfc2617.nonce + ":" + plain.ha2));
  const sess = compute({ ...rfc2617, algorithm: "md5-sess" });
  assert.strictEqual(sess.ha1, md5(compute(rfc2617).ha1 + ":" + rfc2617.nonce + ":0a4f113b"));
});

test("what cannot be computed", () => {
  assert.strictEqual(compute({ ...rfc2617, algorithm: "SHA-512-256" }).error, "algorithm");
  assert.strictEqual(compute({ ...rfc2617, qop: "auth-int" }).error, "qop");
  assert.strictEqual(compute({ ...rfc2617, nonce: "" }).error, "missing");
  assert.strictEqual(compute({ ...rfc2617, cnonce: "" }).error, "cnonce");
  assert.strictEqual(compute(undefined).error, "missing");
});

test("headers: folded lines, quoted commas, escapes and the next header", () => {
  const h = parseHeader('Authorization: Digest username="Mufasa",\nrealm="testrealm@host.com",\r\n  nonce="a,b\\"c", qop=auth,nc=00000001, response="ff"\nContact: <sip:a@b;nonce=x>');
  assert.strictEqual(h.name, "Authorization");
  assert.deepStrictEqual(h.params, { username: "Mufasa", realm: "testrealm@host.com", nonce: 'a,b"c', qop: "auth", nc: "00000001", response: "ff" });
  const challenge = parseHeader('SIP/2.0 401 Unauthorized\r\nWWW-Authenticate: Digest realm="example.com", qop="auth,auth-int", algorithm=SHA-256, nonce="n"');
  assert.strictEqual(challenge.params.qop, "auth,auth-int");
  assert.strictEqual(challenge.params.algorithm, "SHA-256");
  assert.strictEqual(parseHeader('Digest realm="x"').name, "");
  for (const bad of ["", "Basic abc", null, undefined]) assert.strictEqual(parseHeader(bad), null);
});
