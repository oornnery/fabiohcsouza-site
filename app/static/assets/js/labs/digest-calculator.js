/* SIP digest authentication (RFC 2617, RFC 7616, RFC 8760): HA1, HA2 and the response, from typed values or a pasted
   header. MD5 and SHA-256 are here because Web Crypto has no MD5. Everything runs in the browser; nothing is sent or stored. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };

  /* MD-style padding: 0x80, zeros, then the length in bits in the last 8 bytes of a 64-byte block */
  function blocks(str, littleEndian) {
    var bytes = new TextEncoder().encode(str), len = bytes.length, size = ((len + 8 >> 6) + 1) * 64;
    var buf = new Uint8Array(size), view = new DataView(buf.buffer);
    buf.set(bytes);
    buf[len] = 0x80;
    view.setUint32(size - (littleEndian ? 8 : 4), (len << 3) >>> 0, littleEndian);
    view.setUint32(size - (littleEndian ? 4 : 8), Math.floor(len / 0x20000000), littleEndian);
    return view;
  }
  function hex(words, littleEndian) {
    var view = new DataView(new ArrayBuffer(4));
    return words.map(function (w) {
      view.setUint32(0, w >>> 0, littleEndian);
      return ("0000000" + view.getUint32(0).toString(16)).slice(-8);
    }).join("");
  }

  var MD5_S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  var MD5_K = [];
  for (var i = 0; i < 64; i++) MD5_K.push(Math.floor(Math.abs(Math.sin(i + 1)) * 4294967296) >>> 0);

  function md5(str) {
    var view = blocks(String(str), true), h = [0x67452301, 0xefcdab89, 0x98badcfe, 0x10325476];
    for (var off = 0; off < view.byteLength; off += 64) {
      var a = h[0], b = h[1], c = h[2], d = h[3];
      for (var n = 0; n < 64; n++) {
        var round = n >> 4, f, g;
        if (round === 0) { f = (b & c) | (~b & d); g = n; }
        else if (round === 1) { f = (d & b) | (~d & c); g = (5 * n + 1) % 16; }
        else if (round === 2) { f = b ^ c ^ d; g = (3 * n + 5) % 16; }
        else { f = c ^ (b | ~d); g = (7 * n) % 16; }
        var x = (a + f + MD5_K[n] + view.getUint32(off + g * 4, true)) | 0, s = MD5_S[round * 4 + n % 4];
        a = d; d = c; c = b;
        b = (b + ((x << s) | (x >>> (32 - s)))) | 0;
      }
      h = [(h[0] + a) | 0, (h[1] + b) | 0, (h[2] + c) | 0, (h[3] + d) | 0];
    }
    return hex(h, true);
  }

  /* the first 32 bits of the fractional parts of the cube roots of the first 64 primes (FIPS 180-4) */
  var SHA_K = [];
  for (var p = 2; SHA_K.length < 64; p++) {
    var prime = true;
    for (var q = 2; q * q <= p; q++) if (p % q === 0) prime = false;
    if (prime) SHA_K.push(Math.floor((Math.cbrt(p) % 1) * 4294967296) >>> 0);
  }

  function ror(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256(str) {
    var view = blocks(String(str), false);
    var h = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    for (var off = 0; off < view.byteLength; off += 64) {
      var w = [], v = h.slice();
      for (var n = 0; n < 64; n++) {
        if (n < 16) w[n] = view.getUint32(off + n * 4);
        else {
          var x = w[n - 15], y = w[n - 2];
          w[n] = (w[n - 16] + (ror(x, 7) ^ ror(x, 18) ^ (x >>> 3)) + w[n - 7] + (ror(y, 17) ^ ror(y, 19) ^ (y >>> 10))) | 0;
        }
        var e = v[4], a = v[0];
        var t1 = (v[7] + (ror(e, 6) ^ ror(e, 11) ^ ror(e, 25)) + ((e & v[5]) ^ (~e & v[6])) + SHA_K[n] + w[n]) | 0;
        var t2 = ((ror(a, 2) ^ ror(a, 13) ^ ror(a, 22)) + ((a & v[1]) ^ (a & v[2]) ^ (v[1] & v[2]))) | 0;
        v = [(t1 + t2) | 0, a, v[1], v[2], (v[3] + t1) | 0, e, v[5], v[6]];
      }
      h = h.map(function (old, j) { return (old + v[j]) | 0; });
    }
    return hex(h, false);
  }

  /* "WWW-Authenticate: Digest realm=..., ..." (or the Proxy- and Authorization forms, or from "Digest" on).
     Returns the header name and its parameters, or null when there is no Digest header in the text. */
  function parseHeader(text) {
    var s = String(text == null ? "" : text);
    var m = /^[ \t]*(?:(WWW-Authenticate|Proxy-Authenticate|Authorization|Proxy-Authorization)[ \t]*:\s*)?Digest\s+/im.exec(s);
    if (!m) return null;
    var rest = s.slice(m.index + m[0].length).split(/\r?\n(?=[A-Za-z0-9-]+[ \t]*:)|\r?\n[ \t]*\r?\n/)[0];
    var params = {}, re = /([A-Za-z0-9_-]+)\s*=\s*(?:"((?:[^"\\]|\\.)*)"|([^,\s"]*))/g, p;
    while ((p = re.exec(rest))) params[p[1].toLowerCase()] = p[2] !== undefined ? p[2].replace(/\\(.)/g, "$1") : p[3];
    return { name: m[1] || "", params: params };
  }

  var ALGORITHMS = { "md5": "MD5", "md5-sess": "MD5-sess", "sha-256": "SHA-256" };

  function compute(input) {
    var i = input || {};
    function get(k) { return i[k] == null ? "" : String(i[k]); }
    var algorithm = ALGORITHMS[(get("algorithm") || "MD5").toLowerCase()], qop = get("qop").toLowerCase();
    if (qop === "none") qop = "";
    if (!algorithm) return { error: "algorithm" };
    if (qop && qop !== "auth") return { error: "qop" };
    if (!get("username") || !get("method") || !get("uri") || !get("nonce")) return { error: "missing" };
    var sess = algorithm === "MD5-sess";
    if ((qop && !get("nc")) || ((qop || sess) && !get("cnonce"))) return { error: "cnonce" };
    var hash = algorithm === "SHA-256" ? sha256 : md5;
    var ha1 = hash(get("username") + ":" + get("realm") + ":" + get("password"));
    if (sess) ha1 = hash(ha1 + ":" + get("nonce") + ":" + get("cnonce"));
    var ha2 = hash(get("method") + ":" + get("uri"));
    var middle = qop ? [get("nonce"), get("nc"), get("cnonce"), qop] : [get("nonce")];
    return { algorithm: algorithm, ha1: ha1, ha2: ha2, response: hash([ha1].concat(middle, ha2).join(":")) };
  }

  var api = { md5: md5, sha256: sha256, parseHeader: parseHeader, compute: compute };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="digest-calculator"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var header = null;  /* the pasted header, when there is one */
    var ERRORS = {
      algorithm: FS.t("This tool computes MD5, MD5-sess and SHA-256 only."),
      qop: FS.t("This tool computes qop=auth or no qop, not auth-int."),
      missing: FS.t("Fill in the username, method, digest URI and nonce."),
      cnonce: FS.t("qop=auth needs nc and cnonce; MD5-sess needs cnonce."),
    };
    function field(name) { return form.elements[name]; }
    function put(key, text) { lab.querySelector('[data-out="' + key + '"]').textContent = text; }
    function note(key, show) { lab.querySelector('[data-note="' + key + '"]').hidden = !show; }

    function fill() {
      header = parseHeader(field("header").value);
      note("noheader", !header && field("header").value.trim() !== "");
      if (!header) return;
      var p = header.params, answer = p.response !== undefined;
      ["username", "uri", "nc", "cnonce"].forEach(function (k) { if (p[k] !== undefined) field(k).value = p[k]; });
      field("realm").value = p.realm || "";
      field("nonce").value = p.nonce || "";
      var offered = (p.qop || "").toLowerCase().split(/\s*,\s*/);
      field("qop").value = !p.qop ? "none" : offered.indexOf("auth") >= 0 ? "auth" : "auth-int";
      var algorithm = ALGORITHMS[(p.algorithm || "MD5").toLowerCase()];
      field("algorithm").value = algorithm || "other";
      if (!answer && p.qop && !field("nc").value) field("nc").value = "00000001";
    }

    function render() {
      var input = {};
      ["username", "realm", "password", "method", "uri", "nonce", "qop", "nc", "cnonce", "algorithm"].forEach(function (k) { input[k] = field(k).value; });
      var r = compute(input);
      error.textContent = r.error ? ERRORS[r.error] : "";
      out.hidden = !!r.error;
      if (r.error) return;
      put("ha1", r.ha1);
      put("ha2", r.ha2);
      put("response", r.response);
      var given = header && header.params.response;
      var same = !!given && given.toLowerCase() === r.response;
      note("match", !!given && same);
      note("differs", !!given && !same);
    }

    form.addEventListener("input", function (e) {
      if (e.target.name === "header") fill();
      render();
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    fill();
    render();
  });
})(typeof self !== "undefined" ? self : this);
