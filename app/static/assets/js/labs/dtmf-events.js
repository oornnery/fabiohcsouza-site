/* DTMF: the 16 keys with their frequencies and RFC 4733 event codes, duration in timestamp units and in ms, volume in dBm0. */
(function (root) {
  "use strict";

  var LOW = [697, 770, 852, 941];
  var HIGH = [1209, 1336, 1477, 1633];
  var PAD = ["123A", "456B", "789C", "*0#D"];  /* rows are the low frequency, columns the high one */
  var CODES = "0123456789*#ABCD";  /* the position is the RFC 4733 event code */

  var KEYS = CODES.split("").map(function (key, event) {
    var row = 0;
    while (PAD[row].indexOf(key) < 0) row++;
    return { key: key, event: event, low: LOW[row], high: HIGH[PAD[row].indexOf(key)] };
  });

  function num(v) { return typeof v === "string" && v.trim() === "" ? NaN : Number(v); }
  function finite(n, min, max) { return typeof n === "number" && isFinite(n) && n >= min && n <= max; }

  /* NaN for bad input */
  function unitsToMs(units, rate) {
    units = num(units);
    rate = num(rate);
    return finite(units, 0, 1e9) && finite(rate, 1, 1000000) ? (units * 1000) / rate : NaN;
  }

  function msToUnits(ms, rate) {
    ms = num(ms);
    rate = num(rate);
    return finite(ms, 0, 1e6) && finite(rate, 1, 1000000) ? Math.round((ms * rate) / 1000) : NaN;
  }

  /* the volume field has 6 bits: the power level is its value in −dBm0 */
  function dbm0(volume) {
    volume = num(volume);
    return finite(volume, 0, 63) && Math.floor(volume) === volume ? 0 - volume : NaN;
  }

  var api = { keys: KEYS, unitsToMs: unitsToMs, msToUnits: msToUnits, dbm0: dbm0 };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="dtmf-events"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var lang = document.documentElement.lang || "en";
    var error = lab.querySelector(".lab-error");
    var body = lab.querySelector('[data-out="keys"]');

    function field(name) { return form.elements[name]; }

    KEYS.forEach(function (k) {
      var tr = body.insertRow();
      [k.key, k.low, k.high, k.event].forEach(function (value, i) {
        var td = tr.insertCell();
        td.className = i ? "num" : "mono";
        td.textContent = value;
      });
    });
    lab.querySelector(".lab-out").hidden = false;

    function render(from) {
      var rate = field("rate").value;
      var units = field("units"), ms = field("ms");
      var value = from === "ms" ? msToUnits(ms.value, rate) : unitsToMs(units.value, rate);
      var level = dbm0(field("volume").value);
      if (!isNaN(value)) {
        if (from === "ms") units.value = value;
        else ms.value = Number(value.toFixed(3));
      }
      error.textContent = isNaN(value) ? FS.t("Enter a duration and a clock rate of 1 Hz or more, with no negative values.")
        : isNaN(level) ? FS.t("The volume must be a whole number between 0 and 63.") : "";
      lab.querySelector('[data-out="level"]').textContent = isNaN(level) ? "—" : level.toLocaleString(lang) + " dBm0";
      lab.querySelector('[data-note="long"]').hidden = !(Number(units.value) > 65535);
    }

    form.addEventListener("input", function (e) { render(e.target.name); });
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render("units");
  });
})(typeof self !== "undefined" ? self : this);
