/* Sets the theme before the page paints, then adds a toggle. */
(function () {
  "use strict";
  var KEY = "sendrate:theme", root = document.documentElement, saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) { /* storage unavailable */ }
  var dark = saved ? saved === "dark" : !!(window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches);
  function apply() { root.setAttribute("data-theme", dark ? "dark" : "light"); }
  apply();
  document.addEventListener("DOMContentLoaded", function () {
    if (window.top !== window.self) {
      /* Every page loads this file, so the framing guard here covers pages without app.js. */
      var a = document.createElement("a");
      a.href = window.location.href;
      a.target = "_blank";
      a.rel = "noopener noreferrer";
      a.textContent = "Open SendRate in its own tab";
      document.body.textContent = "";
      document.body.appendChild(a);
      return;
    }
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    function label() { btn.textContent = dark ? "☀ Light" : "☾ Dark"; btn.setAttribute("aria-label", "Switch to " + (dark ? "light" : "dark") + " theme"); }
    label();
    btn.addEventListener("click", function () {
      dark = !dark;
      apply();
      label();
      try { localStorage.setItem(KEY, dark ? "dark" : "light"); } catch (e) { /* storage unavailable */ }
    });
    document.body.appendChild(btn);
  });
})();
