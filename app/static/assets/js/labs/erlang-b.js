/* Erlang B: offered load, blocking probability and trunks for a target blocking. Runs in the browser. */
(function (root) {
  "use strict";

  var MAX_LOAD = 100000;
  var MAX_TRUNKS = 200000;

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }
  function finite(n, min, max) { return typeof n === "number" && isFinite(n) && n >= min && n <= max; }

  /* B(0) = 1; B(n) = A·B(n−1) / (n + A·B(n−1)). No factorials, so it does not overflow. */
  function blocking(load, trunks) {
    var b = 1;
    for (var n = 1; n <= trunks && b > 0; n++) b = (load * b) / (n + load * b);
    return b;
  }

  /* the fewest trunks whose blocking is at or below the target (0 to 1) */
  function trunksFor(load, target) {
    var b = 1, n = 0;
    while (b > target) {
      n++;
      b = (load * b) / (n + load * b);
    }
    return n;
  }

  function compute(input) {
    var i = input || {};
    var calls = num(i.calls), duration = num(i.duration), trunks = num(i.trunks), target = num(i.target);
    var load;
    if (i.mode === "erlangs") {
      load = num(i.load);
      if (!finite(load, 0, MAX_LOAD)) return { error: "load" };
    } else {
      if (!finite(calls, 0, 10000000)) return { error: "calls" };
      if (!finite(duration, 0, 86400)) return { error: "duration" };
      load = (calls * duration) / 3600;
      if (load > MAX_LOAD) return { error: "load" };
    }
    if (!finite(trunks, 0, MAX_TRUNKS) || Math.floor(trunks) !== trunks) return { error: "trunks" };
    if (!finite(target, 0.001, 99)) return { error: "target" };
    var b = blocking(load, trunks);
    return { load: load, trunks: trunks, blocking: b, carried: load * (1 - b), needed: trunksFor(load, target / 100) };
  }

  var api = { compute: compute, blocking: blocking, trunksFor: trunksFor };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="erlang-b"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      load: FS.t("The offered load must be between 0 and 100000 erlangs."),
      calls: FS.t("The calls per hour must be between 0 and 10000000."),
      duration: FS.t("The average call duration must be between 0 and 86400 s."),
      trunks: FS.t("The trunks must be a whole number between 0 and 200000."),
      target: FS.t("The target blocking must be between 0.001 and 99 %."),
    };

    function fmt(n, digits) { return n.toLocaleString(lang, { maximumFractionDigits: digits }); }
    function field(name) { return form.elements[name]; }
    function put(key, text) { lab.querySelector('[data-out="' + key + '"]').textContent = text; }

    function render() {
      var mode = field("mode").value;
      Array.prototype.forEach.call(lab.querySelectorAll("[data-show]"), function (el) { el.hidden = el.getAttribute("data-show") !== mode; });
      var r = compute({
        mode: mode, calls: field("calls").value, duration: field("duration").value, load: field("load").value,
        trunks: field("trunks").value, target: field("target").value,
      });
      error.textContent = r.error ? ERRORS[r.error] : "";
      out.hidden = !!r.error;
      if (r.error) return;
      put("load", fmt(r.load, 2));
      put("blocking", fmt(r.blocking * 100, 3) + " %");
      put("needed", fmt(r.needed, 0));
      put("carried", fmt(r.carried, 2));
    }

    form.addEventListener("input", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
