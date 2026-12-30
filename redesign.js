/* SendRate redesign helpers: header theme toggle placement, trust strip date,
   converter summary card, exchange-rate history chart, best-deal tag and
   "Go to provider" labels. Presentation only: all numbers come from the
   existing page values or the same Frankfurter reference feed. */
(function () {
  "use strict";
  if (window.top !== window.self) return;
  var $ = function (id) { return document.getElementById(id); };
  var SVG_NS = "http://www.w3.org/2000/svg";

  /* Theme toggle: put it in the header on every page (homepage already does this). */
  function placeToggle() {
    var toggle = document.querySelector(".theme-toggle");
    var header = document.querySelector(".site-header .header-inner");
    if (toggle && header && toggle.parentNode !== header) header.appendChild(toggle);
  }
  placeToggle();
  setTimeout(placeToggle, 0);

  if (document.body.getAttribute("data-page") !== "home") return;

  /* ---------- Trust strip: real market reference date from the FX strip ---------- */
  function syncTrustDate() {
    var src = $("fx-date"), out = $("rd-updated-date");
    if (!src || !out) return;
    var t = (src.textContent || "").trim();
    out.textContent = t && t !== "—" ? t : (t === "—" ? "unavailable" : "loading…");
  }

  /* ---------- Converter summary card mirrors the calculator ---------- */
  function syncConverter() {
    var from = $("fromCur"), to = $("toCur"), amt = $("amount");
    if (!from || !to) return;
    var a = amt ? (amt.value || "").trim() : "";
    if ($("rd-conv-from")) $("rd-conv-from").textContent = (a ? a + " " : "") + from.value;
    var conv = $("fx-converted");
    if ($("rd-conv-to")) $("rd-conv-to").textContent = conv && conv.textContent.trim() && conv.textContent.trim() !== "…" ? conv.textContent.trim() : "— " + to.value;
    var rate = $("fx-rate");
    if ($("rd-conv-rate") && rate) $("rd-conv-rate").textContent = rate.textContent.trim();
  }
  var swapBtn = $("rd-conv-swap");
  if (swapBtn) swapBtn.addEventListener("click", function () { var s = $("swap-route"); if (s) s.click(); });

  /* ---------- History chart (Frankfurter reference rates) ---------- */
  var days = 30, seq = 0, cache = {};
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function fmtRate(n) {
    if (!isFinite(n)) return "—";
    return n.toLocaleString("en-US", n >= 1 ? { maximumFractionDigits: 4 } : { maximumSignificantDigits: 6 });
  }
  function loadHistory(base, quote, d) {
    var key = base + quote + d;
    if (cache[key]) return Promise.resolve(cache[key]);
    var now = Date.now();
    var url = "https://api.frankfurter.dev/v2/rates?base=" + encodeURIComponent(base) + "&quotes=" + encodeURIComponent(quote)
      + "&from=" + iso(now - (d + 4) * 86400000) + "&to=" + iso(now);
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 9000) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined).then(function (r) {
      if (!r.ok) throw new Error("HTTP " + r.status);
      return r.json();
    }).then(function (data) {
      var rows = (Array.isArray(data) ? data : []).filter(function (p) {
        return p && p.base === base && p.quote === quote && typeof p.rate === "number" && p.rate > 0 && p.rate <= 1e7
          && /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Date.parse(p.date) <= now + 86400000;
      }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      cache[key] = rows;
      return rows;
    }).finally(function () { if (timer) clearTimeout(timer); });
  }
  function drawChart(host, rows, opts) {
    while (host.firstChild) host.removeChild(host.firstChild);
    if (!rows || rows.length < 2) return false;
    var W = 600, H = opts.height || 220, padL = opts.axis ? 92 : 6, padR = 8, padT = 12, padB = opts.axis ? 28 : 6;
    var v = rows.map(function (r) { return r.rate; });
    var lo = Math.min.apply(null, v), hi = Math.max.apply(null, v), span = hi - lo || Math.abs(hi) * 0.01 || 1;
    lo -= span * 0.08; hi += span * 0.08; span = hi - lo;
    var x = function (i) { return padL + i * (W - padL - padR) / (rows.length - 1); };
    var y = function (val) { return padT + (hi - val) / span * (H - padT - padB); };
    var svg = document.createElementNS(SVG_NS, "svg");
    svg.setAttribute("viewBox", "0 0 " + W + " " + H);
    svg.setAttribute("preserveAspectRatio", "none");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", opts.label || "Rate history");
    svg.setAttribute("class", "rd-chart-svg");
    function add(tag, attrs, text) {
      var n = document.createElementNS(SVG_NS, tag);
      Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
      if (text) n.textContent = text;
      svg.appendChild(n);
      return n;
    }
    if (opts.axis) {
      for (var g = 0; g <= 3; g++) {
        var val = lo + span * g / 3, yy = y(val);
        add("line", { x1: padL, x2: W - padR, y1: yy, y2: yy, "class": "rd-grid" });
        var tx = add("text", { x: padL - 8, y: yy + 4, "text-anchor": "end", "class": "rd-axis" }, fmtRate(val));
      }
      var ticks = [0, Math.round((rows.length - 1) / 3), Math.round(2 * (rows.length - 1) / 3), rows.length - 1];
      ticks.forEach(function (i, k) {
        var d = new Date(rows[i].date + "T00:00:00Z");
        var lab = d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });
        add("text", { x: x(i), y: H - 8, "text-anchor": k === 0 ? "start" : (k === ticks.length - 1 ? "end" : "middle"), "class": "rd-axis" }, lab);
      });
    }
    var pts = rows.map(function (r, i) { return x(i).toFixed(1) + "," + y(r.rate).toFixed(1); });
    add("polygon", { points: padL + "," + (H - padB) + " " + pts.join(" ") + " " + x(rows.length - 1).toFixed(1) + "," + (H - padB), "class": "rd-area" });
    add("polyline", { points: pts.join(" "), "class": "rd-line", fill: "none" });
    host.appendChild(svg);
    return true;
  }
  function setStatus(text) {
    var host = $("rd-chart");
    if (!host) return;
    host.textContent = "";
    var p = document.createElement("p");
    p.className = "rd-chart-status";
    p.id = "rd-chart-status";
    p.setAttribute("role", "status");
    p.textContent = text;
    host.appendChild(p);
  }
  function refreshChart() {
    var from = $("fromCur"), to = $("toCur");
    if (!from || !to || !$("rd-chart")) return;
    var s = from.value, t = to.value, id = ++seq;
    if ($("rd-chart-pair")) $("rd-chart-pair").textContent = s + " / " + t;
    if (s === t) {
      setStatus("Same currency: the rate is always 1.");
      if ($("rd-chart-rate")) $("rd-chart-rate").textContent = "1";
      if ($("rd-chart-change")) $("rd-chart-change").textContent = "";
      var mini0 = $("rd-conv-chart"); if (mini0) mini0.textContent = "";
      return;
    }
    setStatus("Loading chart…");
    loadHistory(s, t, days).then(function (rows) {
      if (id !== seq) return;
      var cutoff = Date.now() - days * 86400000;
      var use = rows.filter(function (r) { return Date.parse(r.date) >= cutoff - 86400000; });
      if (use.length < 2) use = rows;
      var host = $("rd-chart");
      var ok = drawChart(host, use, { axis: true, height: 230, label: s + " to " + t + " indicative reference rate history" });
      var mini = $("rd-conv-chart");
      if (mini) drawChart(mini, use, { axis: false, height: 90 });
      if (!ok) {
        setStatus("Rate history is unavailable for " + s + " → " + t + ".");
        if ($("rd-chart-rate")) $("rd-chart-rate").textContent = "—";
        if ($("rd-chart-change")) $("rd-chart-change").textContent = "";
        return;
      }
      var last = use[use.length - 1], first = use[0];
      if ($("rd-chart-rate")) $("rd-chart-rate").textContent = fmtRate(last.rate);
      var pct = (last.rate / first.rate - 1) * 100;
      var ch = $("rd-chart-change");
      if (ch) {
        ch.textContent = (pct >= 0 ? "▲ +" : "▼ ") + pct.toFixed(2) + "% · " + first.date + " to " + last.date;
        ch.className = "rd-chart-change " + (pct >= 0 ? "gain" : "loss");
      }
    }).catch(function () {
      if (id !== seq) return;
      setStatus("Rate history could not be loaded right now.");
      if ($("rd-chart-rate")) $("rd-chart-rate").textContent = "—";
      if ($("rd-chart-change")) $("rd-chart-change").textContent = "";
    });
  }
  var ranges = $("rd-ranges");
  if (ranges) ranges.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-days]");
    if (!b) return;
    days = +b.getAttribute("data-days");
    Array.prototype.forEach.call(ranges.querySelectorAll("button"), function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    refreshChart();
  });

  var lastPair = "";
  function syncAll() {
    syncTrustDate();
    syncConverter();
    var from = $("fromCur"), to = $("toCur");
    if (from && to) {
      var key = from.value + ">" + to.value;
      if (key !== lastPair && from.value && to.value) { lastPair = key; refreshChart(); }
    }
  }

  /* ---------- Results table labels: Best Deal tag and Go to <provider> ---------- */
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
    syncAll();
    relabelRows();
    var targets = ["fx-strip", "results", "fromCur", "toCur"].map($).filter(Boolean);
    if (window.MutationObserver) {
      var mo = new MutationObserver(function () { syncAll(); relabelRows(); });
      targets.forEach(function (n) { mo.observe(n, { childList: true, subtree: true, characterData: true }); });
    }
    ["fromCur", "toCur", "fromCountry", "toCountry"].forEach(function (id) {
      var n = $(id); if (n) n.addEventListener("change", function () { setTimeout(syncAll, 0); });
    });
    var amt = $("amount"); if (amt) amt.addEventListener("input", function () { setTimeout(syncConverter, 0); });
    setInterval(syncAll, 1500);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start); else start();
})();
