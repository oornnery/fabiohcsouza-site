/* Codec comparison: for the packetization time, IP version and layer 2 you choose, the payload, packets per second and
   bandwidth of each codec, and the MOS ceiling its Ie gives in the E-model. Runs in the browser; nothing leaves the page. */
(function (root) {
  "use strict";

  /* pt: RTP payload type (RFC 3551 Table 4; "dynamic" is negotiated in SDP); rate: audio sampling rate; clock: RTP clock rate;
     kbps, frameMs, frameBytes, ptimes: as in voip-bandwidth.js (a test compares them); frame: the codec's own frame in ms,
     null for sample-based codecs; ie: ITU-T G.113 Appendix I (null where this tool does not use a value). */
  var CODECS = [
    { id: "g711u", name: "G.711 µ-law (PCMU)", pt: 0, rate: 8000, clock: 8000, kbps: 64, frame: null, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60], ie: 0 },
    { id: "g711a", name: "G.711 A-law (PCMA)", pt: 8, rate: 8000, clock: 8000, kbps: 64, frame: null, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60], ie: 0 },
    { id: "g722", name: "G.722", pt: 9, rate: 16000, clock: 8000, kbps: 64, frame: null, frameMs: 10, frameBytes: 80, ptimes: [10, 20, 30, 40, 60], ie: null },
    { id: "g726", name: "G.726-32", pt: "dynamic", rate: 8000, clock: 8000, kbps: 32, frame: null, frameMs: 10, frameBytes: 40, ptimes: [10, 20, 30, 40, 60], ie: null },
    { id: "g729", name: "G.729", pt: 18, rate: 8000, clock: 8000, kbps: 8, frame: 10, frameMs: 10, frameBytes: 10, ptimes: [10, 20, 30, 40, 60], ie: 11 },
    { id: "gsm", name: "GSM-FR", pt: 3, rate: 8000, clock: 8000, kbps: 13.2, frame: 20, frameMs: 20, frameBytes: 33, ptimes: [20, 40, 60], ie: null },
    { id: "ilbc20", name: "iLBC 20 ms", pt: "dynamic", rate: 8000, clock: 8000, kbps: 15.2, frame: 20, frameMs: 20, frameBytes: 38, ptimes: [20, 40, 60], ie: null },
    { id: "ilbc30", name: "iLBC 30 ms", pt: "dynamic", rate: 8000, clock: 8000, kbps: 13.33, frame: 30, frameMs: 30, frameBytes: 50, ptimes: [30, 60], ie: null },
    { id: "opus", name: "Opus", pt: "dynamic", rate: 48000, clock: 48000, kbps: 32, frame: null, frameMs: 10, frameBytes: 0, ptimes: [10, 20, 30, 40, 60], ie: null },
  ];
  var L2 = { none: 0, eth: 18, vlan: 22 };
  var R0 = 93.2;  /* G.107 default R with every other parameter at its default */

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }
  function own(table, key) { return Object.prototype.hasOwnProperty.call(table, key) ? table[key] : 0; }
  function round2(n) { return Math.round(n * 100) / 100; }

  function rToMos(r) {
    if (r < 0) return 1;
    if (r > 100) return 4.5;
    return Math.max(1, 1 + 0.035 * r + r * (r - 60) * (100 - r) * 7e-6);
  }

  /* one row per codec; payload, pps, ip, eth and mos are null where the codec does not allow that packetization time */
  function compute(input) {
    var i = input || {};
    var ptime = num(i.ptime);
    var ipHeader = Number(i.ip) === 6 ? 40 : 20;
    var l2 = own(L2, i.l2);
    var opus = num(i.opusKbps);
    if (!isFinite(ptime) || ptime <= 0) return { error: "ptime" };
    if (!(opus >= 6 && opus <= 510)) return { error: "opus" };
    var rows = CODECS.map(function (c) {
      var kbps = c.id === "opus" ? opus : c.kbps;
      var row = { id: c.id, name: c.name, pt: c.pt, rate: c.rate, clock: c.clock, kbps: kbps, frame: c.frame, payload: null, pps: null, ip: null, eth: null,
        mos: c.ie === null ? null : round2(rToMos(R0 - c.ie)) };
      if (c.ptimes.indexOf(ptime) < 0) return row;
      var payload = c.id === "opus" ? Math.round(kbps * ptime / 8) : (ptime / c.frameMs) * c.frameBytes;
      var pps = 1000 / ptime;
      row.payload = payload;
      row.pps = round2(pps);
      row.ip = round2((payload + 12 + 8 + ipHeader) * 8 * pps / 1000);
      row.eth = round2((payload + 12 + 8 + ipHeader + l2) * 8 * pps / 1000);
      return row;
    });
    return { rows: rows };
  }

  function defaultRows() { return compute({ ptime: 20, ip: 4, l2: "eth", opusKbps: 32 }).rows; }

  var api = { compute: compute, defaultRows: defaultRows, codecs: CODECS, rToMos: rToMos };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="codec-calculator"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      ptime: FS.t("Choose a packetization time."),
      opus: FS.t("The Opus bitrate must be between 6 and 510 kbit/s."),
    };

    function fmt(n, digits) { return n.toLocaleString(lang, { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
    function field(name) { return form.elements[name]; }

    function render() {
      var result = compute({ ptime: field("ptime").value, ip: field("ip").value, l2: field("l2").value, opusKbps: field("opusKbps").value });
      error.textContent = result.error ? ERRORS[result.error] || "" : "";
      if (result.error) return;
      result.rows.forEach(function (row) {
        var tr = lab.querySelector('tr[data-id="' + row.id + '"]');
        if (!tr) return;
        var cells = {
          kbps: fmt(row.kbps, row.kbps % 1 ? 2 : 0),
          payload: row.payload === null ? "–" : fmt(row.payload, 0),
          pps: row.pps === null ? "–" : fmt(row.pps, row.pps % 1 ? 2 : 0),
          ip: row.ip === null ? "–" : fmt(row.ip, 1),
          eth: row.eth === null ? "–" : fmt(row.eth, 1),
        };
        Object.keys(cells).forEach(function (col) { tr.querySelector('[data-col="' + col + '"]').textContent = cells[col]; });
      });
    }

    form.addEventListener("input", render);
    form.addEventListener("change", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
