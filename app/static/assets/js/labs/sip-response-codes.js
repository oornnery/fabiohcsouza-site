/* Filters the table of SIP response codes (already in the HTML) by code, phrase or text and by class.
   A row has id="c<code>"; the hash #c486 opens and highlights it (the highlight is :target in the CSS). */
(function (root) {
  "use strict";

  /* row: {code, phrase, text}; query: words typed, all of them must appear (case-insensitive); cls: "" or "1".."6" */
  function matches(row, query, cls, rowClass) {
    if (cls && String(rowClass) !== String(cls)) return false;
    var hay = (row.code + " " + row.phrase + " " + row.text).toLowerCase();
    var words = String(query || "").toLowerCase().split(/\s+/).filter(Boolean);
    for (var i = 0; i < words.length; i++) if (hay.indexOf(words[i]) < 0) return false;
    return true;
  }

  var api = { matches: matches };
  if (typeof module !== "undefined" && module.exports) { module.exports = api; return; }

  FS.on(function () {
    var lab = document.querySelector('[data-lab="sip-response-codes"]');
    if (!lab) return;
    var q = lab.querySelector('[data-f="q"]'), sel = lab.querySelector('[data-f="class"]');
    var count = lab.querySelector('[data-f="count"]'), empty = lab.querySelector('[data-f="empty"]');
    var rows = Array.prototype.map.call(lab.querySelectorAll("tr[id^='c']"), function (tr) {
      var cells = tr.children;
      return { tr: tr, cls: tr.dataset.class, data: { code: cells[0].textContent, phrase: cells[1].textContent, text: cells[4].textContent } };
    });
    var sections = lab.querySelectorAll(".sip-class");

    function apply() {
      var shown = 0;
      rows.forEach(function (r) {
        var ok = matches(r.data, q.value, sel.value, r.cls);
        r.tr.hidden = !ok;
        if (ok) shown++;
      });
      Array.prototype.forEach.call(sections, function (s) { s.hidden = !s.querySelector("tr[id]:not([hidden])"); });
      count.textContent = shown;
      empty.hidden = shown > 0;
    }

    function reveal() {
      var target = location.hash && document.getElementById(location.hash.slice(1));
      if (target && target.hidden) { q.value = ""; sel.value = ""; apply(); }
      if (target && lab.contains(target)) target.scrollIntoView({ block: "center" });
    }

    lab.querySelector("form").addEventListener("submit", function (e) { e.preventDefault(); });
    q.addEventListener("input", apply);
    sel.addEventListener("change", apply);
    window.addEventListener("hashchange", reveal);
    apply();
    reveal();
  });
})(typeof self !== "undefined" ? self : this);
