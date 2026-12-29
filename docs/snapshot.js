/* Homepage market snapshot: real reference rates against USD, with timeout, retry, and cache fallback. */
(function () {
  "use strict";
  var box = document.getElementById("snapshot");
  if (!box || window.top !== window.self) return;
  var status = document.getElementById("snapshot-status");
  var codes = ["EUR", "GBP", "JPY", "CHF", "CAD", "AUD", "CNY", "INR", "SGD", "MXN"];
  var CACHE_KEY = "sr:snapshot:v1";
  var CACHE_TTL = 15 * 60 * 1000;

  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function el(tag, text, parent, cls) {
    var n = document.createElement(tag);
    if (text) n.textContent = text;
    if (cls) n.className = cls;
    if (parent) parent.appendChild(n);
    return n;
  }
  function readCache() {
    try { return JSON.parse(localStorage.getItem(CACHE_KEY) || "null"); } catch (e) { return null; }
  }
  function writeCache(entry) {
    try { localStorage.setItem(CACHE_KEY, JSON.stringify(entry)); } catch (e) {}
  }
  function fetchWithTimeout(url, ms) {
    var ctrl = typeof AbortController === "function" ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, ms) : null;
    return fetch(url, ctrl ? { signal: ctrl.signal } : undefined)
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .finally(function () { if (timer) clearTimeout(timer); });
  }

  function renderMoves(moves, isCached) {
    box.textContent = "";
    moves.sort(function (a, b) { return b.pct - a.pct; });
    [
      ["Top gainers against USD", moves.filter(function (m) { return m.pct > 0; }).slice(0, 3)],
      ["Top decliners against USD", moves.filter(function (m) { return m.pct < 0; }).reverse().slice(0, 3)]
    ].forEach(function (g) {
      var col = el("div", "", box);
      el("h3", g[0], col);
      var ul = el("ul", "", col);
      if (!g[1].length) el("li", "None in the latest observation", ul);
      g[1].forEach(function (m) {
        var li = el("li", "", ul);
        el("span", m.c + " · 1 USD = " + m.rate.toLocaleString("en-US", { maximumFractionDigits: 4 }), li);
        el("strong", (m.pct > 0 ? "▲ +" : "▼ ") + m.pct.toFixed(2) + "%", li, m.pct > 0 ? "gain" : "loss");
      });
    });
    var latest = moves.map(function (m) { return m.date; }).sort().pop();
    if (status) {
      status.textContent = (isCached ? "Cached snapshot · " : "")
        + "Change between the two latest observations. Latest date: " + latest + ". Source: Frankfurter.";
    }
  }

  function parseMoves(data, now) {
    if (!Array.isArray(data)) return [];
    var moves = [];
    codes.forEach(function (c) {
      var pts = data.filter(function (p) {
        return p && p.base === "USD" && p.quote === c
          && typeof p.rate === "number" && p.rate > 0 && p.rate <= 1000000
          && /^\d{4}-\d{2}-\d{2}$/.test(p.date)
          && Date.parse(p.date) <= now + 86400000;
      }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
      var last = pts[pts.length - 1], prev = pts[pts.length - 2];
      /* A currency gains when one USD buys fewer units of it. */
      if (last && prev && now - Date.parse(last.date) <= 14 * 86400000) {
        moves.push({ c: c, rate: last.rate, date: last.date, pct: (prev.rate / last.rate - 1) * 100 });
      }
    });
    return moves;
  }

  function showRetryState() {
    if (!status) return;
    status.textContent = "Market data is temporarily unavailable. ";
    var btn = el("button", "Retry", status, "btn-secondary btn-xs snapshot-retry-btn");
    btn.type = "button";
    btn.addEventListener("click", function () {
      status.textContent = "Loading market data…";
      loadSnapshot(true);
    });
  }

  function loadSnapshot(bypassCache) {
    var now = Date.now();
    var cached = readCache();
    if (!bypassCache && cached && Array.isArray(cached.moves) && cached.moves.length && now - cached.at < CACHE_TTL) {
      renderMoves(cached.moves.slice(), true);
      return;
    }
    var url = "https://api.frankfurter.dev/v2/rates?base=USD&quotes=" + codes.join(",")
      + "&from=" + iso(now - 21 * 86400000) + "&to=" + iso(now);

    fetchWithTimeout(url, 8000)
      .catch(function () {
        return new Promise(function (res) { setTimeout(res, 800); }).then(function () {
          return fetchWithTimeout(url, 8000);
        });
      })
      .then(function (data) {
        var moves = parseMoves(data, now);
        if (!moves.length) throw new Error("empty");
        writeCache({ at: now, moves: moves });
        renderMoves(moves, false);
      })
      .catch(function () {
        if (cached && Array.isArray(cached.moves) && cached.moves.length) {
          renderMoves(cached.moves.slice(), true);
        } else {
          showRetryState();
        }
      });
  }

  loadSnapshot(false);
})();
