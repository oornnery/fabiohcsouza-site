/* /tags: "All tags" shows the less used ones (each tag is a page of its own, rendered by the server).
   /posts: date filter (?m=2026 or ?m=2026-10) hides rows with data-out and shows a "Showing … · show all" note.
   /projects: category filter. Without scripts each filter is an anchor to its section; here a click filters in
   place (rows of other categories get data-out), the address keeps ?c=<category> and the filter gets aria-current.
   A section shows while one of its rows does, also during a search. */
FS.on(function () {
  "use strict";
  var more = document.querySelector("[data-filters-more]");
  if (more) {
    var box = more.closest(".filters"), label = more.textContent;
    var show = function (open) {
      box.classList.toggle("open", open);
      more.setAttribute("aria-expanded", String(open));
      more.textContent = open ? FS.t("Fewer tags") : label;
    };
    more.hidden = false;
    show(box.classList.contains("open"));
    more.addEventListener("click", function () { show(!box.classList.contains("open")); });
  }

  var m = FS.params.get("m");
  if (m && /^\d{4}(-\d{2})?$/.test(m) && document.querySelector("[data-date]")) {
    document.querySelectorAll("[data-date]").forEach(function (r) { r.toggleAttribute("data-out", r.dataset.date.indexOf(m) !== 0); });
    FS.resetPagers();
    var note = document.querySelector(".archive-note");
    if (note) {
      var parts = m.split("-");  // "Sep 2026" / "set. de 2026", from the browser's own locale data
      note.querySelector("[data-archive-label]").textContent = parts[1]
        ? new Date(+parts[0], +parts[1] - 1, 1).toLocaleString(document.documentElement.lang, { month: "short", year: "numeric" })
        : parts[0];
      note.hidden = false;
    }
  }

  var cats = document.querySelector("[data-cats]");
  if (cats) {
    var links = Array.prototype.slice.call(cats.querySelectorAll("a[data-cat]"));
    var input = document.querySelector("[data-search]");
    var sync = function () {
      document.querySelectorAll("[data-cat-section]").forEach(function (s) {
        s.hidden = !s.querySelector("[data-item]:not([data-out]):not([data-miss])");
      });
    };
    var pick = function (cat) {
      if (!links.some(function (a) { return a.dataset.cat === cat; })) cat = "";  // an unknown ?c= shows everything
      links.forEach(function (a) { if (a.dataset.cat === cat) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
      document.querySelectorAll("[data-item][data-cat]").forEach(function (r) { r.toggleAttribute("data-out", !!cat && r.dataset.cat !== cat); });
      if (input) input.dispatchEvent(new Event("input")); else sync();  // the search runs again: its count, then sync
      return cat;
    };
    links.forEach(function (a) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var url = new URL(location.href), cat = pick(a.dataset.cat);
        if (cat) url.searchParams.set("c", cat); else url.searchParams.delete("c");
        url.hash = "";
        history.pushState(null, "", url);
      });
    });
    document.addEventListener("fs:search", sync);
    addEventListener("popstate", function () { pick(new URLSearchParams(location.search).get("c") || ""); });
    pick(FS.params.get("c") || "");
  }
});
