(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }

  function syncTrustDate() {
    var d = $("fx-date"), out = $("rd-updated-date");
    if (d && out && d.textContent && d.textContent.trim() !== "\u2014") {
      out.textContent = d.textContent.trim();
    }
  }

  function relabelRows() {
    Array.prototype.forEach.call(document.querySelectorAll("#results .cmp-row"), function (row) {
      var tag = row.querySelector(".best-tag");
      if (tag && tag.textContent !== "Best Deal") tag.textContent = "Best Deal";
      var a = row.querySelector("a.btn-row-send");
      if (a && !a.getAttribute("data-rd-label")) {
        var name = (row.querySelector(".provider-name") || {}).textContent || "";
        a.setAttribute("data-rd-label", "1");
        a.textContent = "";
        a.appendChild(document.createTextNode("Go to " + name.trim() + " "));
        var arrow = document.createElement("span");
        arrow.setAttribute("aria-hidden", "true");
        arrow.textContent = "\u2192";
        a.appendChild(arrow);
        var sr = document.createElement("span");
        sr.className = "sr-only";
        sr.textContent = " (Send Money)";
        a.appendChild(sr);
      }
    });
  }

  /* ---------- Compact mobile menu: one Menu button reveals every destination ---------- */
  function setupMenu() {
    var header = document.querySelector(".site-header");
    var inner = header && header.querySelector(".header-inner");
    var nav = inner && inner.querySelector(".nav");
    if (!header || !inner || !nav || inner.querySelector(".mf-menu-btn")) return;
    if (!nav.id) nav.id = "site-nav";
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "mf-menu-btn";
    btn.setAttribute("aria-controls", nav.id);
    btn.setAttribute("aria-expanded", "false");
    btn.setAttribute("aria-label", "Menu");
    var bars = document.createElement("span");
    bars.className = "mf-menu-bars";
    bars.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 3; i++) bars.appendChild(document.createElement("i"));
    btn.appendChild(bars);
    btn.appendChild(document.createTextNode("Menu"));
    inner.insertBefore(btn, nav);
    function setOpen(open) {
      header.classList.toggle("mf-menu-open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    }
    btn.addEventListener("click", function () {
      setOpen(!header.classList.contains("mf-menu-open"));
    });
    document.addEventListener("keydown", function (ev) {
      if (ev.key === "Escape" && header.classList.contains("mf-menu-open")) {
        setOpen(false);
        btn.focus();
      }
    });
    document.addEventListener("click", function (ev) {
      if (header.classList.contains("mf-menu-open") && !header.contains(ev.target)) setOpen(false);
    });
  }

  function start() {
    setupMenu();
    syncTrustDate();
    relabelRows();
    var targets = ["fx-strip", "results"].map($).filter(Boolean);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () {
        syncTrustDate();
        relabelRows();
      });
      targets.forEach(function (n) {
        mo.observe(n, { childList: true, subtree: true, characterData: true });
      });
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start);
  } else {
    start();
  }
})();
