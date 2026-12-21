/* IP address converter: reads an address in any common notation and writes it in all the others (IPv4: dotted, integer, hex, octal, binary,
   mapped, 6to4, reverse name; IPv6: compressed, expanded, decimal, hex, binary, reverse name, embedded IPv4, EUI-64). compute(text) is pure (BigInt). */
(function (root) {
  "use strict";

  /* ---- address parsing (the converter carries the same copy; tests/js compares them) ---- */
  function parse4(s) {
    var m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s), v = 0n;
    if (!m) return null;
    for (var i = 1; i <= 4; i++) {
      if (m[i].length > 1 && m[i].charAt(0) === "0") return null;   // 010 is octal in some stacks: refuse to guess
      if (Number(m[i]) > 255) return null;
      v = (v << 8n) | BigInt(m[i]);
    }
    return v;
  }

  function parse6(s) {
    var z = s.indexOf("%"), k, v4, halves, head, tail, n, groups, v = 0n, i;
    if (z >= 0) s = s.slice(0, z);   // a zone id (fe80::1%eth0) is not part of the address
    s = s.toLowerCase();
    if (s.indexOf(":") < 0 || /[^0-9a-f:.]/.test(s)) return null;
    if (s.indexOf(".") >= 0) {   // ::ffff:192.0.2.1: the last 32 bits in dotted form
      k = s.lastIndexOf(":");
      v4 = parse4(s.slice(k + 1));
      if (v4 === null) return null;
      s = s.slice(0, k + 1) + (v4 >> 16n).toString(16) + ":" + (v4 & 0xffffn).toString(16);
    }
    halves = s.split("::");
    if (halves.length > 2) return null;
    head = halves[0] === "" ? [] : halves[0].split(":");
    tail = halves.length === 2 && halves[1] !== "" ? halves[1].split(":") : [];
    n = head.length + tail.length;
    if (halves.length === 2 ? n > 7 : n !== 8) return null;
    groups = head.concat(halves.length === 2 ? new Array(8 - n).fill("0") : [], tail);
    for (i = 0; i < 8; i++) {
      if (!/^[0-9a-f]{1,4}$/.test(groups[i])) return null;
      v = (v << 16n) | BigInt("0x" + groups[i]);
    }
    return v;
  }

  /* text -> {version: 4|6, value: BigInt} or null */
  function parseAddress(text) {
    var s = String(text == null ? "" : text).trim(), v;
    if (s.charAt(0) === "[" && s.slice(-1) === "]") s = s.slice(1, -1);
    if (s.indexOf(":") >= 0) { v = parse6(s); return v === null ? null : { version: 6, value: v }; }
    v = parse4(s);
    return v === null ? null : { version: 4, value: v };
  }

  function format4(v) {
    return [24n, 16n, 8n, 0n].map(function (sh) { return String((v >> sh) & 255n); }).join(".");
  }

  /* RFC 5952: lowercase, no leading zeros, "::" for the longest run of zero groups (leftmost on a tie), never for a single group */
  function format6(v) {
    var g = [], i, best = -1, len = 0, start = -1, run = 0, out;
    for (i = 7; i >= 0; i--) g.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16));
    for (i = 0; i < 8; i++) {
      if (g[i] === "0") { if (run === 0) start = i; run++; if (run > len) { len = run; best = start; } } else run = 0;
    }
    if (len < 2) return g.join(":");
    out = g.slice(0, best).join(":") + "::" + g.slice(best + len).join(":");
    return out;
  }

  function expand6(v) {
    var g = [], i;
    for (i = 7; i >= 0; i--) g.push(((v >> BigInt(i * 16)) & 0xffffn).toString(16).padStart(4, "0"));
    return g.join(":");
  }

  /* ---- what was typed ---- */
  function nibbles(v) { return v.toString(16).padStart(32, "0"); }

  /* text -> {kind, version, value} or {error: "empty" | "unrecognized" | "range"} */
  function detect(text) {
    var s = String(text == null ? "" : text).trim(), m, a, v;
    if (!s) return { error: "empty" };
    m = /^((?:[0-9a-f]\.){32})ip6\.arpa\.?$/i.exec(s);
    if (m) return { kind: "reverse6", version: 6, value: BigInt("0x" + m[1].replace(/\./g, "").split("").reverse().join("")) };
    m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.in-addr\.arpa\.?$/i.exec(s);
    if (m && (v = parse4([m[4], m[3], m[2], m[1]].join(".")) ) !== null) return { kind: "reverse4", version: 4, value: v };
    a = parseAddress(s);
    if (a) return { kind: a.version === 6 ? "ipv6" : "dotted", version: a.version, value: a.value };
    m = /^(?:0b)?([01]{32})$/i.exec(s) || /^([01]{8})[. ]([01]{8})[. ]([01]{8})[. ]([01]{8})$/.exec(s);
    if (m) return { kind: "binary", version: 4, value: BigInt("0b" + m.slice(1).join("")) };
    m = /^0x([0-9a-f]{1,8})$/i.exec(s) || (/[a-f]/i.test(s) ? /^([0-9a-f]{8})$/i.exec(s) : null);
    if (m) return { kind: "hex", version: 4, value: BigInt("0x" + m[1]) };
    m = /^0o?([0-7]{1,11})$/i.exec(s);
    if (m && s.length > 1) return v4Int(BigInt("0o" + m[1]), "octal");
    if (/^\d{1,10}$/.test(s)) return v4Int(BigInt(s), "integer");
    return { error: "unrecognized" };
  }

  function v4Int(v, kind) { return v > 0xffffffffn ? { error: "range" } : { kind: kind, version: 4, value: v }; }

  function byteHex(b) { return b.toString(16).padStart(2, "0"); }

  function compute(text) {
    var d = detect(text), v, out, low, hi, b, i, mac;
    if (d.error) return { ok: false, error: d.error };
    v = d.value;
    out = { ok: true, detected: d.kind, version: d.version };
    if (d.version === 4) {
      out.dotted = format4(v);
      out.integer = v.toString();
      out.hex = "0x" + v.toString(16).toUpperCase().padStart(8, "0");
      out.octal = v === 0n ? "0" : "0" + v.toString(8);
      out.binary = v.toString(2).padStart(32, "0").match(/.{8}/g).join(".");
      out.mapped = "::ffff:" + out.dotted + " (" + format6((0xffffn << 32n) | v) + ")";
      out.nat64 = format6((0x0064ff9bn << 96n) | v);
      out.sixToFour = format6((0x2002n << 112n) | (v << 80n)) + "/48";
      out.reverse = [0n, 8n, 16n, 24n].map(function (sh) { return String((v >> sh) & 255n); }).join(".") + ".in-addr.arpa";
      return out;
    }
    out.compressed = format6(v);
    out.expanded = expand6(v);
    out.decimal = v.toString();
    out.hex = nibbles(v);
    out.binary = v.toString(2).padStart(128, "0").match(/.{16}/g).join(" ");
    out.reverse = nibbles(v).split("").reverse().join(".") + ".ip6.arpa";
    low = v & 0xffffffffn;
    hi = v >> 32n;
    out.embedded = null;
    if (hi === 0xffffn) out.embedded = { kind: "ipv4-mapped", v4: format4(low) };
    else if (hi === (0x0064ff9bn << 64n)) out.embedded = { kind: "nat64", v4: format4(low) };
    else if (v >> 112n === 0x2002n) out.embedded = { kind: "6to4", v4: format4((v >> 80n) & 0xffffffffn) };
    b = [];
    for (i = 7; i >= 0; i--) b.push(Number((v >> BigInt(i * 8)) & 255n));
    mac = null;
    if (b[3] === 0xff && b[4] === 0xfe) mac = [b[0] ^ 2, b[1], b[2], b[5], b[6], b[7]].map(byteHex).join(":");
    out.mac = mac;
    return out;
  }

  var api = { compute: compute, detect: detect, parseAddress: parseAddress, format4: format4, format6: format6, expand6: expand6 };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="ip-converter"]');
    if (!lab) return;
    var input = lab.querySelector('[data-f="input"]'), out = lab.querySelector(".lab-out"), error = lab.querySelector(".lab-error");
    var ERRORS = {
      "unrecognized": FS.t("I could not read that as an IP address. Try 192.0.2.130, 3221226114, 0xC0000282 or 2001:db8::1."),
      "range": FS.t("An IPv4 address is at most 4294967295 (32 bits).")
    };
    var KINDS = {
      "dotted": FS.t("IPv4, dotted decimal"), "integer": FS.t("IPv4, 32-bit integer"), "hex": FS.t("IPv4, hexadecimal"), "octal": FS.t("IPv4, octal"),
      "binary": FS.t("IPv4, binary"), "reverse4": FS.t("IPv4, reverse DNS name"), "ipv6": FS.t("IPv6 address"), "reverse6": FS.t("IPv6, reverse DNS name")
    };
    var EMBEDDED = {
      "ipv4-mapped": FS.t("IPv4-mapped (::ffff:0:0/96)"), "nat64": FS.t("NAT64 (64:ff9b::/96, RFC 6052)"), "6to4": FS.t("6to4 (2002::/16, deprecated by RFC 7526)")
    };
    var FIELDS = ["dotted", "integer", "hex", "octal", "binary", "mapped", "nat64", "sixToFour", "reverse", "compressed", "expanded", "decimal", "mac"];

    function set(name, value) {
      Array.prototype.forEach.call(lab.querySelectorAll('[data-f="' + name + '"]'), function (dd) {
        dd.textContent = value == null ? "" : value;
        dd.hidden = value == null;
        if (dd.previousElementSibling) dd.previousElementSibling.hidden = value == null;
      });
    }

    function render() {
      var r = compute(input.value);
      if (!r.ok) {
        out.hidden = true;
        error.hidden = false;
        error.textContent = r.error === "empty" ? "" : ERRORS[r.error];
        return;
      }
      error.hidden = true;
      out.hidden = false;
      Array.prototype.forEach.call(lab.querySelectorAll("[data-v]"), function (el) { el.hidden = el.dataset.v !== String(r.version); });
      FIELDS.forEach(function (k) { set(k, r[k]); });
      set("detected", KINDS[r.detected]);
      set("embedded", r.embedded ? r.embedded.v4 + " · " + EMBEDDED[r.embedded.kind] : null);
    }

    input.addEventListener("input", render);
    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
