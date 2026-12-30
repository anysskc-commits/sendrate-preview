(function () {
  "use strict";
  if (window.top !== window.self) { document.body.textContent = "Open SendRate in its own tab."; return; }
  var $ = function (i) { return document.getElementById(i); };
  var a = document.body.getAttribute("data-from"), b = document.body.getAttribute("data-to");
  var now = Date.now(), iso = function (ms) { return new Date(ms).toISOString().slice(0, 10); };
  var num = function (n) { return n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 4 : 2 }); };
  fetch("https://api.frankfurter.dev/v2/rates?base=" + a + "&quotes=" + b + "&from=" + iso(now - 30 * 86400000) + "&to=" + iso(now))
    .then(function (r) { if (!r.ok) throw new Error("HTTP"); return r.json(); })
    .then(function (data) {
      var pts = data.filter(function (p) {
        return p && p.base === a && p.quote === b && typeof p.rate === "number" && p.rate > 0 && p.rate <= 1000000 &&
          /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Date.parse(p.date) <= now + 86400000;
      }).sort(function (x, y) { return x.date < y.date ? -1 : 1; });
      var last = pts[pts.length - 1];
      if (!last || now - Date.parse(last.date) > 15 * 86400000) throw new Error("stale");
      var rates = pts.map(function (p) { return p.rate; });
      $("pair-rate").textContent = "1 " + a + " = " + num(last.rate) + " " + b + " (dated " + last.date + ")";
      $("pair-range").textContent = "Last 30 days: " + num(Math.min.apply(null, rates)) + " to " + num(Math.max.apply(null, rates)) + " " + b + ".";
      [1, 10, 100, 500, 1000].forEach(function (n) {
        var tr = document.createElement("tr");
        [num(n), num(n * last.rate)].forEach(function (v) { var td = document.createElement("td"); td.textContent = v; tr.appendChild(td); });
        $("pair-rows").appendChild(tr);
      });
    })
    .catch(function () { $("pair-rate").textContent = "The rate is unavailable right now. Please reload later."; });
})();
