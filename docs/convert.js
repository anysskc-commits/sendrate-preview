(function () {
  "use strict";
  var API = "https://api.frankfurter.dev/v2";
  var $ = function (i) { return document.getElementById(i); };
  var SVG_NS = "http://www.w3.org/2000/svg";
  var names = {}, days = 30, seq = 0, initialUnsupported = false;
  var METALS = ["XAU", "XAG", "XPT", "XPD"];
  var SUPPORTED_ORIGINS = ["USD", "GBP", "EUR", "AUD", "CAD", "AED", "QAR", "SAR", "MYR", "SGD"];
  var REGION = {
    US: "USD", GB: "GBP", AU: "AUD", CA: "CAD", NP: "NPR", IN: "INR", AE: "AED",
    JP: "JPY", NZ: "NZD", SG: "SGD", MY: "MYR", KR: "KRW", QA: "QAR", SA: "SAR",
    ZA: "ZAR", NG: "NGN", PK: "PKR", BD: "BDT", PH: "PHP", BR: "BRL", MX: "MXN",
    CN: "CNY", CH: "CHF", DE: "EUR", FR: "EUR", ES: "EUR", IT: "EUR", IE: "EUR", NL: "EUR"
  };

  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
    return null;
  }

  function fetchJsonOnce(url) {
    var ctl = new AbortController();
    var t = setTimeout(function () { ctl.abort(); }, 10000);
    return fetch(url, { signal: ctl.signal }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).finally(function () { clearTimeout(t); });
  }

  function get(url, ttl) {
    var key = "sr-conv:" + url;
    var hit = store(key);
    if (hit && Date.now() - hit.at < ttl) return Promise.resolve(hit);
    return fetchJsonOnce(url).catch(function () {
      return new Promise(function (resolve) { setTimeout(resolve, 1000); }).then(function () {
        return fetchJsonOnce(url);
      });
    }).then(function (d) {
      var e = { at: Date.now(), data: d };
      store(key, e);
      return e;
    }).catch(function (err) {
      if (hit) { hit.stale = true; return hit; }
      throw err;
    });
  }

  function flag(c) {
    if (!c || c.length < 2 || c.charAt(0) === "X") return "🌐";
    return String.fromCodePoint(127397 + c.charCodeAt(0), 127397 + c.charCodeAt(1));
  }

  function parseAmount(raw) {
    var s = String(raw == null ? "" : raw)
      .replace(/[\u0966-\u096f]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0966); })
      .replace(/[,\s_]/g, "");
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return NaN;
    var n = Number(s);
    return Number.isFinite(n) ? n : NaN;
  }

  function code(id) {
    var m = $(id).value.toUpperCase().match(/\b[A-Z]{3}\b/g) || [];
    return m.filter(function (c) { return names[c]; })[0] || "";
  }

  function setCode(id, c) {
    $(id).value = flag(c) + " " + c + " " + names[c];
  }

  function num(n) {
    if (!Number.isFinite(n)) return "—";
    if (n === 0) return "0";
    return n.toLocaleString("en-US", n >= 1
      ? { maximumFractionDigits: 4 }
      : { maximumSignificantDigits: 6 });
  }

  function clearChart() {
    var svg = $("chart");
    while (svg.firstChild) svg.removeChild(svg.firstChild);
  }

  function chart(rows) {
    clearChart();
    var v = rows.map(function (r) { return r.rate; });
    if (v.length < 2) {
      $("change").textContent = "Not enough history for this pair.";
      return;
    }
    var lo = Math.min.apply(null, v);
    var hi = Math.max.apply(null, v);
    var span = hi - lo || 1;
    var pts = v.map(function (y, i) {
      return (i * 600 / (v.length - 1)).toFixed(1) + "," + (150 - (y - lo) / span * 140).toFixed(1);
    }).join(" ");
    var poly = document.createElementNS(SVG_NS, "polyline");
    poly.setAttribute("fill", "none");
    poly.setAttribute("stroke", "#059669");
    poly.setAttribute("stroke-width", "3");
    poly.setAttribute("stroke-linecap", "round");
    poly.setAttribute("stroke-linejoin", "round");
    poly.setAttribute("points", pts);
    $("chart").appendChild(poly);
    var pct = (v[v.length - 1] / v[0] - 1) * 100;
    $("change").textContent = (pct >= 0 ? "+" : "") + pct.toFixed(2) + "% from " + rows[0].date + " to " + rows[rows.length - 1].date + " (low " + num(lo) + ", high " + num(hi) + ")";
  }

  function fail(msg) {
    $("result").textContent = msg;
    $("meta").textContent = "";
    clearChart();
    $("change").textContent = "";
    $("rate-rows").textContent = "";
  }

  function syncSaveLabel(a, b) {
    var btn = $("save");
    if (!btn) return;
    var fav = store("sr-fav") || [];
    var saved = a && b && fav.indexOf(a + "-" + b) > -1;
    btn.textContent = saved ? "★ Saved (click to remove)" : "☆ Save favourite";
  }

  function update() {
    var a = code("from");
    var b = code("to");
    var amt = parseAmount($("amount").value);
    var id = ++seq;
    syncSaveLabel(a, b);
    if (!a || !b) {
      if (initialUnsupported) return fail("This converter only supports currencies listed by Frankfurter. No different currency has been substituted. Choose a currency from the list, or use the homepage converter.");
      return fail("Choose a currency from the list.");
    }
    initialUnsupported = false;
    if (!(amt > 0)) return fail("Enter an amount above zero.");
    try { history.replaceState(null, "", "?from=" + a + "&to=" + b); } catch (e) {}
    var isSouthAsia = (b === "NPR" || b === "INR");
    $("compare").hidden = !isSouthAsia;
    if (isSouthAsia && $("compare-link")) {
      var href = "nepal-india.html?to=" + b + (SUPPORTED_ORIGINS.indexOf(a) > -1 ? "&from=" + a : "");
      $("compare-link").setAttribute("href", href);
      $("compare-link").textContent = "Compare " + a + " to " + b + " transfer providers →";
    }
    if (a === b) { fail(num(amt) + " " + a); return; }
    fail("Loading rate…");
    var today = new Date().toISOString().slice(0, 10);
    var start = new Date(Date.now() - days * 86400000).toISOString().slice(0, 10);
    get(API + "/rates?base=" + a + "&quotes=" + b + "&from=" + start + "&to=" + today, 3600000).then(function (e) {
      if (id !== seq) return;
      var rows = (Array.isArray(e.data) ? e.data : []).filter(function (r) {
        return r && r.quote === b && typeof r.rate === "number" && Number.isFinite(r.rate) && r.rate > 0 && r.rate < 1e12 && /^\d{4}-\d{2}-\d{2}$/.test(String(r.date || ""));
      }).sort(function (x, y) { return x.date < y.date ? -1 : x.date > y.date ? 1 : 0; });
      if (!rows.length) return fail("No rate is available for " + a + " to " + b + ".");
      var last = rows[rows.length - 1];
      var age = Math.floor((Date.now() - Date.parse(last.date)) / 86400000);
      $("result").textContent = num(amt) + " " + a + " = " + num(amt * last.rate) + " " + b;
      $("meta").textContent = "1 " + a + " = " + num(last.rate) + " " + b + ". Reference rate from Frankfurter, dated " + last.date + (age > 4 ? " (old data)" : "") + ", retrieved " + new Date(e.at).toLocaleString() + (e.stale ? ". Saved copy: the service could not be reached." : ".") + " Not a transfer quote.";
      var dp = $("precision").value;
      if (dp !== "") {
        var o = { minimumFractionDigits: Number(dp), maximumFractionDigits: Number(dp) };
        $("result").textContent = num(amt) + " " + a + " = " + (amt * last.rate).toLocaleString("en-US", o) + " " + b;
      }
      remember($("result").textContent + " (rate dated " + last.date + ")");
      table(rows);
      chart(rows);
    }).catch(function () {
      if (id === seq) fail("Rates could not be loaded. Check your connection and try again.");
    });
  }

  var rememberTimer = null;
  function showRecent() {
    var list = store("sr-history");
    $("recent").textContent = "";
    (Array.isArray(list) ? list : []).forEach(function (t) {
      var li = document.createElement("li");
      li.textContent = String(t);
      $("recent").appendChild(li);
    });
  }
  /* Saved only after typing stops, so half-typed amounts are not recorded. */
  function remember(text) {
    clearTimeout(rememberTimer);
    rememberTimer = setTimeout(function () {
      var list = store("sr-history");
      list = (Array.isArray(list) ? list : []).filter(function (t) { return t !== text; });
      store("sr-history", [text].concat(list).slice(0, 8));
      showRecent();
    }, 1500);
  }
  function table(rows) {
    var body = $("rate-rows");
    body.textContent = "";
    rows.slice().reverse().forEach(function (r) {
      var tr = document.createElement("tr");
      [r.date, num(r.rate)].forEach(function (v) {
        var td = document.createElement("td");
        td.textContent = v;
        tr.appendChild(td);
      });
      body.appendChild(tr);
    });
  }

  function pairs() {
    var fav = store("sr-fav") || [];
    [["popular", ["USD-EUR", "GBP-USD", "USD-INR", "USD-NPR", "AUD-NPR", "USD-PHP", "USD-MXN", "GBP-EUR"]], ["favs", fav]].forEach(function (g) {
      var box = $(g[0]);
      box.textContent = g[1].length ? "" : "None saved yet.";
      g[1].forEach(function (p) {
        var c = String(p).split("-");
        if (c.length !== 2 || !names[c[0]] || !names[c[1]]) return;
        var el = document.createElement("button");
        el.type = "button";
        el.textContent = flag(c[0]) + " " + c[0] + " → " + c[1];
        el.onclick = function () { setCode("from", c[0]); setCode("to", c[1]); update(); };
        box.appendChild(el);
      });
    });
    syncSaveLabel(code("from"), code("to"));
  }

  function isFiatCurrency(c) {
    if (!c || typeof c !== "object") return false;
    var k = c.iso_code || c.code;
    if (!/^[A-Z]{3}$/.test(k) || METALS.indexOf(k) > -1) return false;
    if (c.type !== undefined) return c.type === "currency";
    return Boolean(c.iso_numeric);
  }

  get(API + "/currencies", 86400000).then(function (e) {
    var list = Array.isArray(e.data) ? e.data : [];
    list.forEach(function (c) {
      if (!isFiatCurrency(c)) return;
      var k = c.iso_code || c.code;
      names[k] = c.name || k;
      var o = document.createElement("option");
      o.value = flag(k) + " " + k + " " + names[k] + (c.symbol ? " (" + c.symbol + ")" : "");
      $("list").appendChild(o);
    });
    if (!Object.keys(names).length) {
      return fail("The currency list could not be loaded. Reload to try again.");
    }
    var q = new URLSearchParams(location.search);
    var home = REGION[(navigator.language || "").split("-")[1]] || "USD";
    var a = (q.get("from") || "").toUpperCase();
    var b = (q.get("to") || "").toUpperCase();
    if (a && !Object.prototype.hasOwnProperty.call(names, a)) $("from").value = a.slice(0, 12);
    else setCode("from", a && names[a] ? a : names[home] ? home : "USD");
    if (b && !Object.prototype.hasOwnProperty.call(names, b)) $("to").value = b.slice(0, 12);
    else setCode("to", b && names[b] ? b : home === "USD" ? "EUR" : "USD");
    initialUnsupported = !!((a && !Object.prototype.hasOwnProperty.call(names, a)) || (b && !Object.prototype.hasOwnProperty.call(names, b)));
    ["from", "to"].forEach(function (i) {
      $(i).addEventListener("focus", function () { this.select(); });
      $(i).addEventListener("change", update);
    });
    $("amount").addEventListener("input", update);
    $("precision").addEventListener("change", update);
    $("clear-recent").onclick = function () { clearTimeout(rememberTimer); store("sr-history", []); showRecent(); };
    showRecent();
    $("swap").onclick = function () {
      var x = $("from").value;
      $("from").value = $("to").value;
      $("to").value = x;
      update();
    };
    $("save").onclick = function () {
      var curA = code("from"), curB = code("to");
      var f = store("sr-fav") || [];
      var p = curA + "-" + curB;
      var idx = f.indexOf(p);
      if (!curA || !curB) return;
      if (idx > -1) f.splice(idx, 1); else f.push(p);
      store("sr-fav", f);
      pairs();
    };
    $("range").onchange = function () {
      days = +this.value;
      update();
    };
    pairs();
    update();
  }).catch(function () {
    fail("The currency list could not be loaded. Reload to try again.");
  });
})();
