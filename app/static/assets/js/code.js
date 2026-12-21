/* Code blocks, diagrams and tables, on every page:
   - a copy button on each <figure class="code"> (added here: no dead button without JavaScript; none without the
     clipboard API); the text copied is the code, not the caption; "Copied" goes to a live region
   - what is wider than its box scrolls inside it: it gets tabindex="0" (a keyboard can scroll it, WCAG 2.1.1) and a
     faded edge until the end is in view (.scrolls, prose.css) */
FS.on(function () {
  "use strict";
  var live = document.createElement("div");
  live.className = "sr-only";
  live.setAttribute("role", "status");
  document.body.append(live);

  if (navigator.clipboard) {
    document.querySelectorAll("figure.code").forEach(function (fig) {
      var pre = fig.querySelector("pre");
      var bar = fig.querySelector("figcaption") || fig;
      if (!pre) return;
      var b = document.createElement("button");
      b.type = "button";
      b.className = "code-copy";
      b.textContent = FS.t("Copy");
      b.setAttribute("aria-label", FS.t("Copy code"));
      b.addEventListener("click", function () {
        navigator.clipboard.writeText(pre.textContent.replace(/\n$/, "")).then(function () {
          b.textContent = FS.t("Copied");
          b.classList.add("done");
          live.textContent = FS.t("Copied");
          setTimeout(function () { b.textContent = FS.t("Copy"); b.classList.remove("done"); live.textContent = ""; }, 1600);
        }, function () { /* refused: the button stays as it was */ });
      });
      bar.append(b);
    });
  }

  var wide = document.querySelectorAll(".prose pre, .prose .table-wrap, .prose .ladder-scroll");
  function edge(el) { el.classList.toggle("at-end", el.scrollLeft + el.clientWidth >= el.scrollWidth - 2); }
  function fit() {
    wide.forEach(function (el) {
      var more = el.scrollWidth > el.clientWidth + 2;
      el.classList.toggle("scrolls", more);
      if (more) el.setAttribute("tabindex", "0"); else el.removeAttribute("tabindex");
      edge(el);
    });
  }
  wide.forEach(function (el) { el.addEventListener("scroll", function () { edge(el); }, { passive: true }); });
  addEventListener("resize", fit);
  fit();
});
