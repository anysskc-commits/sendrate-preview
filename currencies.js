(function () {
  "use strict";
  if (window.top !== window.self) { document.body.textContent = "Open SendRate in its own tab."; return; }
  var $ = function (i) { return document.getElementById(i); };
  fetch("https://api.frankfurter.dev/v2/currencies")
    .then(function (r) { if (!r.ok) throw new Error("HTTP"); return r.json(); })
    .then(function (data) {
      var items = data.filter(function (c) { return c && /^[A-Z]{3}$/.test(c.iso_code) && !/^X(AU|AG|PT|PD)$/.test(c.iso_code); });
      if (!items.length) throw new Error("empty");
      function render() {
        var term = $("search").value.trim().toLowerCase(), shown = 0;
        $("dir").textContent = "";
        items.forEach(function (c) {
          var label = c.iso_code + " · " + String(c.name || c.iso_code);
          if (term && label.toLowerCase().indexOf(term) === -1) return;
          var li = document.createElement("li"), a = document.createElement("a");
          a.textContent = label;
          a.href = "convert.html?from=" + c.iso_code + "&to=" + (c.iso_code === "USD" ? "EUR" : "USD");
          li.appendChild(a);
          $("dir").appendChild(li);
          shown++;
        });
        $("dir-status").textContent = shown ? shown + " currencies" : "No match.";
      }
      $("search").addEventListener("input", render);
      render();
    })
    .catch(function () { $("dir-status").textContent = "The currency list could not be loaded. Please reload later."; });
})();
