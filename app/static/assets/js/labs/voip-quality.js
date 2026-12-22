/* VoIP call quality: a simplified ITU-T G.107 E-model. Delay, jitter and packet loss become R, MOS and a G.109
   satisfaction category; R and MOS convert both ways. It estimates from network statistics; no audio is analysed. */
(function (root) {
  "use strict";

  /* Ie and Bpl: ITU-T G.113 Appendix I. delay: packetization + algorithmic delay in ms for the usual 20 ms packet (30 ms for G.723.1).
     The Ie values are the same ones codec-calculator.js uses for its MOS ceiling (a test compares them). */
  var CODECS = [
    { id: "g711", name: "G.711 (no PLC)", ie: 0, bpl: 4.3, delay: 20 },
    { id: "g711plc", name: "G.711 (PLC)", ie: 0, bpl: 25.1, delay: 20 },
    { id: "g729a", name: "G.729A + VAD", ie: 11, bpl: 19, delay: 25 },
    { id: "g7231", name: "G.723.1 6.3 kbit/s", ie: 15, bpl: 16.1, delay: 37.5 },
  ];

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }

  function finite(n, min, max) { return typeof n === "number" && isFinite(n) && n >= min && n <= max; }

  /* G.107 Annex B. The polynomial dips to 0.99 for R between 0 and about 6.5; those values are clamped to 1 */
  function rToMos(r) {
    r = num(r);
    if (!isFinite(r)) return NaN;
    if (r < 0) return 1;
    if (r > 100) return 4.5;
    return Math.max(1, 1 + 0.035 * r + r * (r - 60) * (100 - r) * 7e-6);
  }

  /* the inverse, by bisection: rToMos never falls as R grows, from 1 (R = 0) to 4.5 (R = 100) */
  function mosToR(mos) {
    mos = num(mos);
    if (!isFinite(mos)) return NaN;
    if (mos <= 1) return 0;
    if (mos >= 4.5) return 100;
    var lo = 0, hi = 100;
    for (var n = 0; n < 60; n++) {
      var mid = (lo + hi) / 2;
      if (rToMos(mid) < mos) lo = mid; else hi = mid;
    }
    return (lo + hi) / 2;
  }

  /* G.109 Table 1: the lower bound of each category, 5 (very satisfied) to 0 (not recommended) */
  function category(r) {
    return r >= 90 ? 5 : r >= 80 ? 4 : r >= 70 ? 3 : r >= 60 ? 2 : r >= 50 ? 1 : 0;
  }

  function compute(input) {
    var i = input || {};
    var net = num(i.network), jitter = num(i.jitter), factor = num(i.buffer), codecDelay = num(i.codecDelay);
    var loss = num(i.loss), burst = i.burst === undefined || i.burst === "" ? 1 : num(i.burst);
    var ie = num(i.ie), bpl = num(i.bpl);
    if (!finite(net, 0, 5000)) return { error: "network" };
    if (!finite(jitter, 0, 2000)) return { error: "jitter" };
    if (!finite(factor, 0, 10)) return { error: "buffer" };
    if (!finite(codecDelay, 0, 1000)) return { error: "codecDelay" };
    if (!finite(loss, 0, 100)) return { error: "loss" };
    if (!finite(burst, 1, 10)) return { error: "burst" };
    if (!finite(ie, 0, 120)) return { error: "ie" };
    if (!finite(bpl, 0.1, 100)) return { error: "bpl" };

    var bufferDelay = jitter * factor;
    var ta = net + bufferDelay + codecDelay;
    var id = 0.024 * ta + (ta > 177.3 ? 0.11 * (ta - 177.3) : 0);
    var ieEff = loss === 0 ? ie : ie + (95 - ie) * loss / (loss / burst + bpl);
    var r = 93.2 - id - ieEff;
    var lossPart = ieEff - ie;
    var dominant = "none";
    var top = Math.max(id, ie, lossPart);  /* below 5 R points nothing stands out */
    if (top >= 5) dominant = top === lossPart ? "loss" : top === ie ? "codec" : "delay";
    return {
      bufferDelay: bufferDelay, ta: ta, id: id, ie: ie, ieEff: ieEff, lossPart: lossPart, r: r, mos: rToMos(r),
      category: category(r), dominant: dominant, delay150: ta > 150, delay400: ta > 400,
    };
  }

  var api = { compute: compute, rToMos: rToMos, mosToR: mosToR, category: category, codecs: CODECS };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="voip-quality"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      network: FS.t("The network delay must be between 0 and 5000 ms."),
      jitter: FS.t("The jitter must be between 0 and 2000 ms."),
      buffer: FS.t("The jitter buffer factor must be between 0 and 10."),
      codecDelay: FS.t("The codec and packetization delay must be between 0 and 1000 ms."),
      loss: FS.t("The packet loss must be between 0 and 100 %."),
      burst: FS.t("The burst ratio must be between 1 and 10."),
      ie: FS.t("Ie must be between 0 and 120."),
      bpl: FS.t("Bpl must be between 0.1 and 100."),
    };

    function fmt(n, digits) { return n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
    function field(name) { return form.elements[name]; }
    function put(key, text) { lab.querySelector('[data-out="' + key + '"]').textContent = text; }
    function pick(attr, value) {
      Array.prototype.forEach.call(lab.querySelectorAll("[" + attr + "]"), function (el) { el.hidden = el.getAttribute(attr) !== String(value); });
    }

    function useCodec() {
      var codec = CODECS.filter(function (c) { return c.id === field("codec").value; })[0];
      if (!codec) return;
      field("ie").value = codec.ie;
      field("bpl").value = codec.bpl;
      field("codecDelay").value = codec.delay;
    }

    function render() {
      var r = compute({
        network: field("network").value, jitter: field("jitter").value, buffer: field("buffer").value, codecDelay: field("codecDelay").value,
        loss: field("loss").value, burst: field("burst").value, ie: field("ie").value, bpl: field("bpl").value,
      });
      error.textContent = r.error ? ERRORS[r.error] || "" : "";
      out.hidden = !!r.error;
      if (r.error) return;
      put("r", fmt(r.r, 1));
      put("mos", fmt(r.mos, 2));
      put("ta", fmt(r.ta, 1));
      put("buffer", fmt(r.bufferDelay, 1));
      put("id", fmt(r.id, 1));
      put("ie", fmt(r.ie, 1));
      put("ieEff", fmt(r.ieEff, 1));
      put("formula", [
        "Ta = " + field("network").value + " + " + fmt(r.bufferDelay, 1) + " + " + field("codecDelay").value + " = " + fmt(r.ta, 1) + " ms",
        "Id = 0.024 × " + fmt(r.ta, 1) + (r.ta > 177.3 ? " + 0.11 × (" + fmt(r.ta, 1) + " − 177.3)" : "") + " = " + fmt(r.id, 2),
        "Ie-eff = " + fmt(r.ie, 1) + " + (95 − " + fmt(r.ie, 1) + ") × " + field("loss").value + " / (" + field("loss").value + " / " + field("burst").value + " + " + field("bpl").value + ") = " + fmt(r.ieEff, 2),
        "R = 93.2 − " + fmt(r.id, 2) + " − " + fmt(r.ieEff, 2) + " = " + fmt(r.r, 1),
        "MOS = 1 + 0.035 × R + R × (R − 60) × (100 − R) × 7·10⁻⁶ = " + fmt(r.mos, 2),
      ].join("\n"));
      pick("data-cat", r.category);
      pick("data-dominant", r.dominant);
      lab.querySelector('[data-note="150"]').hidden = !r.delay150 || r.delay400;
      lab.querySelector('[data-note="400"]').hidden = !r.delay400;
    }

    function convert(from) {
      var r = field("convR"), m = field("convMos");
      var v = Number(from === "r" ? r.value : m.value);
      var bad = (from === "r" ? r.value : m.value).trim() === "" || !isFinite(v);
      lab.querySelector('[data-out="convError"]').hidden = !bad;
      if (bad) return;
      if (from === "r") m.value = rToMos(v).toFixed(2);
      else r.value = mosToR(v).toFixed(1);
    }

    form.addEventListener("input", function (e) {
      var name = e.target.name;
      if (name === "ie" || name === "bpl") field("codec").value = "custom";
      if (name === "codec" && field("codec").value !== "custom") useCodec();
      if (name === "convR") return convert("r");
      if (name === "convMos") return convert("mos");
      render();
    });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
    field("convR").value = "80";
    convert("r");
  });
})(typeof self !== "undefined" ? self : this);
