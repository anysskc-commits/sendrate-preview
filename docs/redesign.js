(function () {
  "use strict";
  function $(id) { return document.getElementById(id); }

  function syncTrustDate() {
    var d = $("fx-date"), out = $("rd-updated-date");
    if (d && out && d.textContent && d.textContent.trim() !== "—") {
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
        arrow.textContent = "→";
        a.appendChild(arrow);
        var sr = document.createElement("span");
        sr.className = "sr-only";
        sr.textContent = " (Send Money)";
        a.appendChild(sr);
      }
    });
  }

  function start() {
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
