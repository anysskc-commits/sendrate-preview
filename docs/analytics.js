/* Multi-currency historical analytics (7D, 30D, 90D, 1Y, 5Y) with interactive chart inspection. */
(function () {
  "use strict";
  if (window.top !== window.self) return;
  var NS = "http://www.w3.org/2000/svg";
  var COLORS = ["#0d7c75", "#06b6d4", "#f59e0b"];
  var base = document.getElementById("base");
  var days = document.getElementById("days");
  var status = document.getElementById("an-status");
  var chart = document.getElementById("an-chart");
  var rows = document.getElementById("an-rows");
  var kpis = document.getElementById("an-kpis");
  var tip = document.getElementById("an-tooltip");
  var picks = [].slice.call(document.querySelectorAll('input[name="q"]'));
  var seq = 0;

  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function num(n) { return n.toLocaleString("en-US", { maximumFractionDigits: n < 10 ? 4 : 2 }); }
  function el(t, text, parent, cls) {
    var n = document.createElement(t);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }
  function svgEl(t, attrs, parent) {
    var n = document.createElementNS(NS, t);
    Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(n);
    return n;
  }

  function load() {
    var id = ++seq, b = base.value, qs = picks.filter(function (p) { return p.checked && p.value !== b; }).map(function (p) { return p.value; });
    chart.textContent = "";
    rows.textContent = "";
    if (kpis) kpis.textContent = "";
    if (tip) tip.textContent = "";
    if (!qs.length || qs.length > 3) { status.textContent = "Choose between 1 and 3 currencies other than the base."; return; }
    status.textContent = "Loading historical reference rates…";
    var now = Date.now(), from = iso(now - Number(days.value) * 86400000), to = iso(now);
    fetch("https://api.frankfurter.dev/v2/rates?base=" + b + "&quotes=" + qs.join(",") + "&from=" + from + "&to=" + to)
      .then(function (r) { if (!r.ok) throw new Error("HTTP"); return r.json(); })
      .then(function (data) {
        if (id !== seq) return;
        var series = [];
        qs.forEach(function (q, i) {
          var pts = data.filter(function (p) {
            return p && p.base === b && p.quote === q && typeof p.rate === "number" && p.rate > 0 && p.rate <= 1000000 &&
              /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Date.parse(p.date) <= now + 86400000;
          }).sort(function (a, c) { return a.date < c.date ? -1 : 1; });
          if (pts.length >= 2) series.push({ q: q, c: COLORS[i % COLORS.length], pts: pts, f: pts[0].rate });
        });
        if (!series.length) throw new Error("empty");

        var dates = Array.from(new Set([].concat.apply([], series.map(function (s) { return s.pts.map(function (p) { return p.date; }); })))).sort();
        var ys = [].concat.apply([], series.map(function (s) { return s.pts.map(function (p) { return p.rate / s.f * 100; }); }));
        var lo = Math.min.apply(null, ys), hi = Math.max.apply(null, ys);
        if (lo === hi) { lo -= 1; hi += 1; }
        var pad = (hi - lo) * 0.08;
        lo -= pad; hi += pad;
        var X = function (d) { return 48 + (dates.indexOf(d) / Math.max(dates.length - 1, 1)) * 536; };
        var Y = function (v) { return 208 - (v - lo) / (hi - lo) * 184; };

        /* Gridlines & Y-axis labels */
        [hi, (hi + lo) / 2, lo].forEach(function (v) {
          svgEl("line", { x1: 48, x2: 584, y1: Y(v).toFixed(1), y2: Y(v).toFixed(1), stroke: "currentColor", "stroke-opacity": ".15", "stroke-dasharray": "3 3" }, chart);
          var txt = svgEl("text", { x: 4, y: (Y(v) + 4).toFixed(1), fill: "currentColor", "font-size": 10 }, chart);
          txt.textContent = v.toFixed(1);
        });
        /* Baseline 100 line */
        if (100 >= lo && 100 <= hi) {
          svgEl("line", { x1: 48, x2: 584, y1: Y(100).toFixed(1), y2: Y(100).toFixed(1), stroke: "currentColor", "stroke-opacity": ".35" }, chart);
        }
        /* X-axis start/end dates */
        var dStart = svgEl("text", { x: 48, y: 232, fill: "currentColor", "font-size": 10 }, chart);
        dStart.textContent = dates[0];
        var dEnd = svgEl("text", { x: 520, y: 232, fill: "currentColor", "font-size": 10 }, chart);
        dEnd.textContent = dates[dates.length - 1];

        var stats = [];
        series.forEach(function (s) {
          var list = s.pts.map(function (p) { return X(p.date).toFixed(1) + "," + Y(p.rate / s.f * 100).toFixed(1); }).join(" ");
          svgEl("polyline", { fill: "none", stroke: s.c, "stroke-width": 2.6, points: list }, chart);
          var rs = s.pts.map(function (p) { return p.rate; });
          var last = rs[rs.length - 1];
          var pct = (last / s.f - 1) * 100;
          var avg = rs.reduce(function (a, v) { return a + v; }, 0) / rs.length;
          stats.push({ q: s.q, pct: pct, last: last, hi: Math.max.apply(null, rs), lo: Math.min.apply(null, rs), avg: avg });

          var tr = el("tr", "", rows);
          var th = el("th", "", tr);
          var dot = el("span", "● ", th);
          dot.style.color = s.c;
          th.appendChild(document.createTextNode(b + "/" + s.q));
          el("td", num(last), tr);
          el("td", (pct > 0 ? "+" : "") + pct.toFixed(2) + "%", tr, pct >= 0 ? "gain" : "loss");
          el("td", num(Math.max.apply(null, rs)), tr);
          el("td", num(Math.min.apply(null, rs)), tr);
          el("td", num(avg), tr);
          el("td", s.pts[0].date + " – " + s.pts[s.pts.length - 1].date, tr);
        });

        /* KPI Summary Cards */
        if (kpis && stats.length) {
          var sorted = stats.slice().sort(function (a, c) { return c.pct - a.pct; });
          var best = sorted[0], worst = sorted[sorted.length - 1];
          var items = [
            ["Strongest move (" + b + " buys)", b + "/" + best.q + " (" + (best.pct >= 0 ? "+" : "") + best.pct.toFixed(2) + "%)"],
            ["Weakest move (" + b + " buys)", b + "/" + worst.q + " (" + (worst.pct >= 0 ? "+" : "") + worst.pct.toFixed(2) + "%)"],
            ["Observations", dates.length + " trading days"],
            ["Date span", dates[0] + " → " + dates[dates.length - 1]]
          ];
          items.forEach(function (it) {
            var card = el("div", "", kpis, "metric-cell");
            el("span", it[0], card, "metric-label");
            el("span", it[1], card, "metric-val");
          });
        }

        /* Interactive crosshair & tooltip */
        var marker = svgEl("line", { x1: 48, x2: 48, y1: 16, y2: 214, stroke: "#06b6d4", "stroke-width": 1.2, "stroke-dasharray": "4 3", opacity: "0" }, chart);
        function showDateIndex(idx) {
          var d = dates[Math.max(0, Math.min(dates.length - 1, idx))];
          if (!d || !tip) return;
          var xPos = X(d).toFixed(1);
          marker.setAttribute("x1", xPos);
          marker.setAttribute("x2", xPos);
          marker.setAttribute("opacity", "1");
          var parts = series.map(function (s) {
            var pt = s.pts.filter(function (p) { return p.date === d; })[0];
            if (!pt) return s.q + ": —";
            var idxVal = (pt.rate / s.f * 100).toFixed(2);
            return b + "/" + s.q + " " + num(pt.rate) + " (index " + idxVal + ")";
          });
          tip.textContent = d + " · " + parts.join(" · ");
        }
        chart.onmousemove = function (ev) {
          var rect = chart.getBoundingClientRect();
          if (!rect.width) return;
          var rel = ((ev.clientX - rect.left) / rect.width) * 600;
          var frac = (rel - 48) / 536;
          showDateIndex(Math.round(frac * (dates.length - 1)));
        };
        chart.onmouseleave = function () { marker.setAttribute("opacity", "0"); };
        if (tip) tip.textContent = "Hover across the chart to inspect exact dates. Latest observation: " + dates[dates.length - 1] + ".";

        status.textContent = "Showing " + series.length + " currency series against " + b + " (" + dates[0] + " to " + dates[dates.length - 1] + "). Source: Frankfurter API v2.";
      })
      .catch(function () { if (id === seq) status.textContent = "Historical data is unavailable right now. Please try again later."; });
  }

  picks.forEach(function (p) {
    p.addEventListener("change", function () {
      var on = picks.filter(function (x) { return x.checked && x.value !== base.value; });
      if (on.length > 3) { p.checked = false; status.textContent = "Choose at most 3 currencies."; return; }
      load();
    });
  });
  base.addEventListener("change", load);
  days.addEventListener("change", load);
  load();
})();
