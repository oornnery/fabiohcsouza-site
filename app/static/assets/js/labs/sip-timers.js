/* SIP transaction timers: RFC 3261 section 17 and Table 4, from T1, T2, T4 and the transport. Runs in the browser. */
(function (root) {
  "use strict";

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }
  function finite(n, min, max) { return typeof n === "number" && isFinite(n) && n >= min && n <= max; }

  /* retransmissions sent before the transaction times out at 64×T1; the interval doubles up to `cap` */
  function schedule(t1, cap) {
    var list = [], interval = t1, at = t1;
    while (at < 64 * t1) {
      list.push({ n: list.length + 1, interval: interval, at: at });
      interval = Math.min(interval * 2, cap);
      at += interval;
    }
    return list;
  }

  /* timer values in ms; null = the timer does not run on this transport */
  function compute(input) {
    var i = input || {};
    var t1 = num(i.t1), t2 = num(i.t2), t4 = num(i.t4), udp = i.transport !== "reliable";
    if (!finite(t1, 1, 60000)) return { error: "t1" };
    if (!finite(t2, t1, 600000)) return { error: "t2" };
    if (!finite(t4, 0, 600000)) return { error: "t4" };
    var timeout = 64 * t1;
    return {
      timeout: timeout,
      invite: udp ? schedule(t1, Infinity) : [],
      nonInvite: udp ? schedule(t1, t2) : [],
      timers: {
        A: udp ? t1 : null, B: timeout, D: udp ? 32000 : 0, E: udp ? t1 : null, F: timeout,
        G: udp ? t1 : null, H: timeout, I: udp ? t4 : 0, J: udp ? timeout : 0, K: udp ? t4 : 0,
      },
    };
  }

  var api = { compute: compute, schedule: schedule };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sip-timers"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      t1: FS.t("T1 must be between 1 and 60000 ms."),
      t2: FS.t("T2 must be between T1 and 600000 ms."),
      t4: FS.t("T4 must be between 0 and 600000 ms."),
    };

    function fmt(n) { return n.toLocaleString(lang, { maximumFractionDigits: 3 }); }
    function field(name) { return form.elements[name]; }

    function rows(key, list) {
      var body = lab.querySelector('[data-out="' + key + '"]');
      body.textContent = "";
      list.forEach(function (row) {
        var tr = body.insertRow();
        [row.n, row.interval, row.at].forEach(function (value) {
          var td = tr.insertCell();
          td.className = "num";
          td.textContent = fmt(value);
        });
      });
    }

    function render() {
      var r = compute({ t1: field("t1").value, t2: field("t2").value, t4: field("t4").value, transport: field("transport").value });
      error.textContent = r.error ? ERRORS[r.error] : "";
      out.hidden = !!r.error;
      if (r.error) return;
      Object.keys(r.timers).forEach(function (name) {
        var value = r.timers[name], text;
        if (value === null) text = FS.t("not used");
        else text = (name === "D" && value ? "≥ " : "") + fmt(value) + " ms";
        lab.querySelector('[data-timer="' + name + '"]').textContent = text;
      });
      rows("invite", r.invite);
      rows("nonInvite", r.nonInvite);
      lab.querySelector("[data-udp]").hidden = !r.invite.length;
      lab.querySelector("[data-reliable]").hidden = !!r.invite.length;
    }

    form.addEventListener("input", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
