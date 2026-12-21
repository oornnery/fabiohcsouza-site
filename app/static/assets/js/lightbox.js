/* Images that open larger: a project's cover and gallery (<a href="full image" data-zoom>, a plain link without
   scripts) and the images of a text (.prose img not already in a link: this wraps them in one). One <dialog> per
   page, opened with showModal(): focus stays inside, Esc closes, focus goes back to the image that opened it.
   ← → (or a swipe) move between the images of the page; a click outside the image closes; the alt text is the
   caption, with "2 / 5". The fade is CSS and stops under prefers-reduced-motion. */
FS.on(function () {
  "use strict";
  document.querySelectorAll(".prose img:not(.avatar)").forEach(function (img) {
    if (img.closest("a, .card, .items, .lab, dialog")) return;
    var a = document.createElement("a");
    a.href = img.src;  // with a srcset, src is the largest copy
    a.setAttribute("data-zoom", "");
    img.replaceWith(a);
    a.append(img);
  });
  var links = Array.prototype.slice.call(document.querySelectorAll("a[data-zoom]"));
  if (!links.length || !window.HTMLDialogElement) return;

  var box = document.createElement("dialog");
  box.className = "lightbox";
  box.setAttribute("aria-label", FS.t("Image viewer"));
  box.innerHTML = '<figure><img alt=""><figcaption><span class="lb-count"></span> <span class="lb-alt"></span></figcaption></figure>' +
    '<button type="button" class="tap lb-close">' + FS.icon("x") + "</button>" +
    '<button type="button" class="tap lb-prev">\u2190</button><button type="button" class="tap lb-next">\u2192</button>';
  document.body.append(box);
  var img = box.querySelector("img"), count = box.querySelector(".lb-count"), alt = box.querySelector(".lb-alt");
  [["lb-close", FS.t("Close")], ["lb-prev", FS.t("Previous image")], ["lb-next", FS.t("Next image")]].forEach(function (b) {
    var btn = box.querySelector("." + b[0]);
    btn.setAttribute("aria-label", b[1]);
    btn.title = b[1];
  });
  box.querySelector(".lb-prev").hidden = box.querySelector(".lb-next").hidden = links.length < 2;
  var at = 0, opener = null, startX = null, swiped = false;

  function show(i) {
    at = (i + links.length) % links.length;
    var thumb = links[at].querySelector("img");
    img.src = links[at].href;
    img.alt = thumb ? thumb.alt : "";
    alt.textContent = img.alt;
    count.textContent = links.length > 1 ? at + 1 + " / " + links.length : "";
  }
  function close() { box.close(); }

  links.forEach(function (a, i) {
    a.addEventListener("click", function (e) {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;  // a new tab still works
      e.preventDefault();
      opener = a;
      show(i);
      box.showModal();
      box.querySelector(".lb-close").focus();
    });
  });
  box.querySelector(".lb-close").addEventListener("click", close);
  box.querySelector(".lb-prev").addEventListener("click", function () { show(at - 1); });
  box.querySelector(".lb-next").addEventListener("click", function () { show(at + 1); });
  box.addEventListener("click", function (e) {
    if (swiped) { swiped = false; return; }  // the end of a swipe is not a click outside
    if (e.target === box || e.target.tagName === "FIGURE") close();
  });
  box.addEventListener("keydown", function (e) {
    if (e.key === "ArrowLeft") show(at - 1);
    else if (e.key === "ArrowRight") show(at + 1);
  });
  box.addEventListener("close", function () { if (opener) opener.focus(); });
  box.addEventListener("pointerdown", function (e) { startX = e.clientX; });
  box.addEventListener("pointerup", function (e) {
    if (startX === null || links.length < 2) return;
    var dx = e.clientX - startX;
    startX = null;
    swiped = Math.abs(dx) > 50;
    if (swiped) show(dx > 0 ? at - 1 : at + 1);
  });
});
