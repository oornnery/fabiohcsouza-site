/* Dialplan tester: a dialed number against Asterisk extension patterns (_NXX...), literal extensions and regular
   expressions, one per line. It marks the most specific match. Everything runs in the browser; nothing is sent or stored. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };
  var MAX_NUMBER = 64, MAX_LINES = 200;
  /* Each position of a pattern has a weight: how many characters it accepts. Comparing the weights left to right gives
     the longest literal prefix first, then the narrower set, which is Asterisk's order. */
  var DIGITS = { X: ["[0-9]", 10], Z: ["[1-9]", 9], N: ["[2-9]", 8] };
  var REGEX_REST = 999, ONE_OR_MORE = 1000, ZERO_OR_MORE = 1001;

  function asterisk(pattern) {
    var source = "", weights = [];
    for (var i = 1; i < pattern.length; i++) {
      var ch = pattern.charAt(i), digit = DIGITS[ch.toUpperCase()];
      if (digit) { source += digit[0]; weights.push(digit[1]); }
      else if (ch === "[") {
        var end = pattern.indexOf("]", i), set = end < 0 ? "" : pattern.slice(i + 1, end);
        if (!/^[0-9A-Da-d*#+-]+$/.test(set)) return null;
        var one = new RegExp("^[" + set + "]$");  /* throws on a reversed range, caught by the caller */
        source += "[" + set + "]";
        weights.push("0123456789ABCDabcd*#+".split("").filter(function (c) { return one.test(c); }).length);
        i = end;
      }
      /* Asterisk ignores whatever follows . or ! */
      else if (ch === ".") { source += ".+"; weights.push(ONE_OR_MORE); break; }
      else if (ch === "!") { source += ".*"; weights.push(ZERO_OR_MORE); break; }
      else if (/[0-9A-Da-d*#+]/.test(ch)) { source += ch.replace(/[*+]/, "\\$&"); weights.push(1); }
      else if (ch !== "-") return null;
    }
    return weights.length ? { regex: new RegExp("^" + source + "$"), weights: weights } : null;
  }

  function literalPrefix(source) {
    if (source.indexOf("|") >= 0) return 0;
    var m = /^\^((?:[0-9#]|\\[+*#])*)([?*{]?)/.exec(source);
    if (!m) return 0;
    var n = m[1].replace(/\\/g, "").length;
    return m[2] && n ? n - 1 : n;  /* the last literal is optional or repeated */
  }

  function read(line) {
    try {
      if (line.charAt(0) === "_") {
        var a = asterisk(line);
        return a ? { kind: "asterisk", regex: a.regex, weights: a.weights } : { kind: "asterisk", invalid: true };
      }
      if (/^\+?[0-9*#]+$/.test(line)) return { kind: "exact", exact: line, weights: [] };
      var weights = [], n = literalPrefix(line);
      while (weights.length < n) weights.push(1);
      /* shortcut: the visitor's own regex may backtrack for long on 64 characters; move to a Worker if that happens */
      return { kind: "regex", regex: new RegExp(line), weights: weights.concat(REGEX_REST) };
    } catch (e) {
      return { kind: line.charAt(0) === "_" ? "asterisk" : "regex", invalid: true };
    }
  }

  function compare(a, b) {
    if (a.kind === "exact" || b.kind === "exact") return (a.kind === "exact" ? 0 : 1) - (b.kind === "exact" ? 0 : 1);
    for (var i = 0; i < Math.max(a.weights.length, b.weights.length); i++) {
      var d = (a.weights[i] || 0) - (b.weights[i] || 0);
      if (d) return d;
    }
    return 0;
  }

  function test(number, text) {
    var n = String(number == null ? "" : number).trim();
    var lines = String(text == null ? "" : text).split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean);
    var r = { rows: [], truncated: lines.length > MAX_LINES, error: n.length > MAX_NUMBER ? "long" : "" };
    if (r.error || !n) return r;
    var best = null;
    lines.slice(0, MAX_LINES).forEach(function (line) {
      var p = read(line);
      var row = { pattern: line, kind: p.kind, invalid: !!p.invalid, match: false, best: false };
      if (!p.invalid) row.match = p.kind === "exact" ? p.exact === n : p.regex.test(n);
      if (row.match && (!best || compare(p, best.parsed) < 0)) best = { row: row, parsed: p };
      r.rows.push(row);
    });
    if (best) best.row.best = true;
    return r;
  }

  var api = { test: test };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="dialplan-tester"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var body = lab.querySelector("tbody");
    var KINDS = { asterisk: "Asterisk", exact: FS.t("Extension"), regex: FS.t("Regular expression") };

    function cell(row, text, cls) {
      var td = row.appendChild(document.createElement("td"));
      td.textContent = text;
      if (cls) td.className = cls;
    }
    function render() {
      var r = test(form.elements.number.value, form.elements.patterns.value);
      error.textContent = r.error ? FS.t("The number is longer than 64 characters.") : "";
      out.hidden = !r.rows.length;
      body.textContent = "";
      r.rows.forEach(function (x) {
        var tr = body.appendChild(document.createElement("tr"));
        cell(tr, x.pattern, "mono");
        cell(tr, KINDS[x.kind]);
        cell(tr, x.invalid ? FS.t("invalid pattern") : x.match ? FS.t("yes") : FS.t("no"), x.invalid ? "lab-warn" : x.match ? "lab-ok" : "");
        cell(tr, x.best ? FS.t("most specific") : "", "lab-ok");
      });
      lab.querySelector('[data-note="nomatch"]').hidden = r.rows.some(function (x) { return x.match; });
      lab.querySelector('[data-note="truncated"]').hidden = !r.truncated;
    }

    form.addEventListener("input", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
