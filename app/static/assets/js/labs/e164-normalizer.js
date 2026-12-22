/* E.164 normalizer for numbers as dialed in Brazil: +55, area code and subscriber number. Numbers of other countries
   are only cleaned and length-checked. Everything runs in the browser; nothing is sent or stored. */
(function (root) {
  "use strict";
  var FS = (root && root.FS) || { t: function (s) { return s; } };
  var MAX_E164 = 15, MAX_INPUT = 40;

  function dashed(s) { return s.slice(0, -4) + "-" + s.slice(-4); }
  function tooLong(digits) { return digits.length > MAX_E164 ? FS.t("Too long: E.164 has at most 15 digits.") : ""; }

  function normalize(input, options) {
    var o = options || {}, s = String(input == null ? "" : input).trim();
    var cc = o.cc === undefined ? "55" : String(o.cc).replace(/\D/g, ""), area = String(o.area || "").replace(/\D/g, "");
    var r = { e164: null, national: null, type: null, warnings: [], error: "" };
    if (!s) { r.error = "empty"; return r; }
    if (s.length > MAX_INPUT || !/^[+(]?[0-9 ().\/\\-]*$/.test(s) || !/\d/.test(s)) { r.error = "chars"; return r; }
    if (!/^[1-9]\d{0,2}$/.test(cc)) { r.error = "cc"; return r; }
    if (area && !/^[1-9]{2}$/.test(area) && cc === "55") { r.error = "area"; return r; }

    var digits = s.replace(/\D/g, ""), intl = /^\(?\+/.test(s);
    if (!intl && o.stripIntl !== false && digits.slice(0, 2) === "00") {
      intl = true;
      digits = digits.slice(2);
      r.warnings.push(FS.t("00 removed. A carrier code dialed after 00 is not detected: remove it by hand."));
    }
    if (!intl && cc === "55" && digits.slice(0, 2) === "55" && (digits.length === 12 || digits.length === 13)) {
      intl = true;
      r.warnings.push(FS.t("The number starts with 55 and has the length of a number with the country code, so 55 was read as one."));
    }

    var national = digits;
    if (intl) {
      if (digits.slice(0, cc.length) !== cc || cc !== "55") {
        r.type = "foreign";
        if (digits.length < 8) r.warnings.push(FS.t("Too short to be an international number."));
        else if (tooLong(digits)) r.warnings.push(tooLong(digits));
        else if (digits.charAt(0) === "0") r.warnings.push(FS.t("No country code starts with 0."));
        else r.e164 = "+" + digits;
        return r;
      }
      national = digits.slice(2);
    }

    /* 0300, 0500, 0800, 0900 and 3003, 4003, 4004 have no area code and no E.164 form to dial from abroad */
    if (/^0[3589]00\d{6,7}$/.test(national) || /^(3003|400[34])\d{4}$/.test(national)) {
      r.type = "nongeographic";
      r.national = national.length === 8 ? dashed(national) : national.slice(0, 4) + " " + national.slice(4);
      r.warnings.push(FS.t("Non-geographic number: kept in the national form."));
      return r;
    }

    if (!intl && national.charAt(0) === "0") {
      if (o.stripCarrier !== false && (national.length === 13 || national.length === 14)) national = national.slice(3);
      else if (o.stripZero !== false) national = national.slice(1);
    }

    if (cc !== "55") {
      var all = cc + area + national;
      r.type = "foreign";
      if (tooLong(all)) r.warnings.push(tooLong(all));
      else r.e164 = "+" + all;
      return r;
    }

    var code = "", sub = national;
    if (national.length === 10 || national.length === 11) { code = national.slice(0, 2); sub = national.slice(2); }
    else if ((national.length === 8 || national.length === 9) && !intl) code = area;

    if (sub.length === 9 && sub.charAt(0) === "9") r.type = "mobile";
    else if (sub.length === 8 && /^[2-5]/.test(sub)) r.type = "landline";

    if (sub.length < 8) r.warnings.push(FS.t("Too short for a Brazilian number."));
    else if (tooLong("55" + national)) r.warnings.push(tooLong("55" + national));
    else if (sub.length > 9) r.warnings.push(FS.t("Too long for a Brazilian number."));
    else if (!code) r.warnings.push(FS.t("The area code is missing."));
    else if (!/^[1-9]{2}$/.test(code)) r.warnings.push(FS.t("Brazilian area codes have no zero."));
    else {
      if (!r.type) r.warnings.push(FS.t("It is neither a mobile (9 digits, starting with 9) nor a landline (8 digits, starting with 2 to 5)."));
      r.e164 = "+55" + code + sub;
      r.national = "(" + code + ") " + dashed(sub);
    }
    return r;
  }

  var api = { normalize: normalize };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="e164-normalizer"]');
    if (!lab) return;
    var form = lab.querySelector("form");
    var out = lab.querySelector(".lab-out");
    var error = lab.querySelector(".lab-error");
    var ERRORS = {
      chars: FS.t("Enter digits and punctuation only, up to 40 characters."),
      cc: FS.t("The country code has 1 to 3 digits."),
      area: FS.t("The area code has 2 digits and no zero."),
    };
    var TYPES = { mobile: FS.t("mobile"), landline: FS.t("landline"), nongeographic: FS.t("non-geographic"), foreign: FS.t("another country") };
    function field(name) { return form.elements[name]; }
    function put(key, text) { lab.querySelector('[data-out="' + key + '"]').textContent = text; }

    function render() {
      var r = normalize(field("number").value, {
        cc: field("cc").value, area: field("area").value,
        stripCarrier: field("stripCarrier").checked, stripZero: field("stripZero").checked, stripIntl: field("stripIntl").checked,
      });
      error.textContent = ERRORS[r.error] || "";
      out.hidden = !!r.error;
      if (r.error) return;
      put("e164", r.e164 || "—");
      put("national", r.national || "—");
      put("type", TYPES[r.type] || "—");
      var list = lab.querySelector("[data-warnings]");
      list.textContent = "";
      r.warnings.forEach(function (w) {
        var p = list.appendChild(document.createElement("p"));
        p.className = "lab-note lab-warn";
        p.textContent = w;
      });
    }

    form.addEventListener("input", render);
    form.addEventListener("submit", function (e) { e.preventDefault(); });
    render();
  });
})(typeof self !== "undefined" ? self : this);
