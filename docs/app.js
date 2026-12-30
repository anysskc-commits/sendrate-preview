/* SendRate v3 front-end (shared by index.html and the corridor landing pages).
 * - Indicative market reference rates: Frankfurter API v2.
 * - Estimated provider bank-transfer quotes: Wise Comparison API v4 (only for corridors
 *   verified to be covered; see config.js origins[].wise).
 * No rate is hardcoded. Successful responses are cached in localStorage per corridor.
 * If a live fetch fails, the last cached value may be shown, clearly labelled as cached
 * with its timestamp; if there is no cache, an "unavailable" message + Retry is shown.
 * Guessed numbers are never shown. */
(function () {
  "use strict";

  var CFG = window.SENDRATE_CONFIG;
  var UNAVAILABLE = "Live rate temporarily unavailable";
  var TIMEOUT_MS = 12000;
  var CACHE_PREFIX = "sendrate.v3.";
  var RATE_BASIS = 1000; // send amount used as the rate basis in 1-unit / rate-only mode
  var NO_FEED_NOTICE = "Live provider quotes aren't in the Wise API feed for this corridor yet — showing live indicative market rate & provider directory";
  var COMPARE_UNAVAILABLE = "Live provider quotes unavailable for this corridor right now — showing indicative market rate & provider directory";

  var ORIGINS = (CFG && CFG.origins) || [];
  function originInfo(code) {
    for (var i = 0; i < ORIGINS.length; i++) if (ORIGINS[i].code === code) return ORIGINS[i];
    return { code: code, country: code, flag: "", symbol: "", primary: false, wise: false };
  }
  /* wise is per destination: { NPR: true/false, INR: true/false } (a plain boolean is
     still accepted for backwards compatibility and applies to both destinations). */
  function wiseSupported(code, dest) {
    var w = originInfo(code).wise;
    if (w && typeof w === "object") return !!w[dest || state.dest];
    return !!w;
  }

  var state = {
    dest: "NPR",
    source: "USD",
    amount: 1000,
    range: 30,
    latest: {},   // base -> { date, rates, cached?, savedAt? } | { error: true }
    history: {},  // "USD-NPR-30" -> { points, cached?, savedAt? } | { error: true }
    quotes: {},   // "USD-NPR-1000" -> { providers, rateMode?, basis?, cached?, savedAt? } | { error } | { noFeed }
    includeBanks: false,
    ratesLoaded: {}, // dest -> true once that destination's reference rates were requested (lazy per destination)
    sendFrom: {},    // "EUR-NPR" -> sending country chosen by the user (multi-country corridors only)
    quoteSeq: 0,
    histSeq: 0
  };

  var $ = function (id) { return document.getElementById(id); };

  /* Provider logo fallback: if a logo fails to load, try the PNG, then swap in a
     styled 2-letter monogram so a broken-image icon is never shown. */
  document.addEventListener("error", function (e) {
    var img = e.target;
    if (!img || img.tagName !== "IMG" || !img.classList || !img.classList.contains("provider-logo")) return;
    var png = img.getAttribute("data-fallback");
    if (png && img.getAttribute("src") !== png) { img.setAttribute("src", png); return; }
    var badge = img.parentNode;
    if (!badge) return;
    badge.classList.add("is-mono");
    badge.innerHTML = '<span class="logo-mono" aria-hidden="true">' + esc(img.getAttribute("data-mono") || "SR") + "</span>";
  }, true);

  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- localStorage cache ---------- */
  function cacheGet(key) {
    try {
      var raw = window.localStorage.getItem(CACHE_PREFIX + key);
      if (!raw) return null;
      var obj = JSON.parse(raw);
      return obj && obj.data && obj.savedAt ? obj : null;
    } catch (e) { return null; }
  }
  function cacheSet(key, data) {
    try { window.localStorage.setItem(CACHE_PREFIX + key, JSON.stringify({ savedAt: Date.now(), data: data })); } catch (e) {}
  }

  /* One retry for temporary failures (network, timeout, 429, 5xx); never for bad requests. */
  function fetchJson(url, retried) {
    var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    var timer = setTimeout(function () { if (ctrl) ctrl.abort(); }, TIMEOUT_MS);
    return fetch(url, { signal: ctrl ? ctrl.signal : undefined, cache: "no-store" })
      .then(function (res) {
        if (!res.ok) {
          var err = new Error("HTTP " + res.status);
          err.permanent = res.status !== 429 && res.status < 500;
          throw err;
        }
        return res.json();
      })
      .finally(function () { clearTimeout(timer); })
      .catch(function (err) {
        if (retried || err.permanent || err.name === "SyntaxError") throw err;
        return new Promise(function (done) { setTimeout(done, 1000); }).then(function () { return fetchJson(url, true); });
      });
  }

  /* API and cache data are untrusted: rates are bounded, dates must be real calendar dates. */
  var MAX_RATE = 1000000;
  var MAX_AGE_DAYS = 14;
  function positive(n) { return typeof n === "number" && isFinite(n) && n > 0; }
  function validRate(n) { return positive(n) && n <= MAX_RATE; }
  function dateMs(iso) {
    if (typeof iso !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return NaN;
    var d = new Date(iso + "T00:00:00Z");
    return !isNaN(d.getTime()) && d.toISOString().slice(0, 10) === iso ? d.getTime() : NaN;
  }
  /* A real date that is not in the future (one day of time-zone slack). */
  function validDate(iso) { return dateMs(iso) <= Date.now() + 86400000; }
  /* For live "latest" responses only; cached values may be older and are labelled as cached. */
  function freshDate(iso) { return validDate(iso) && Date.now() - dateMs(iso) <= (MAX_AGE_DAYS + 1) * 86400000; }
  function validPoint(p) { return !!p && validRate(p.rate) && validDate(p.date); }
  function own(obj, key) { return !!obj && Object.prototype.hasOwnProperty.call(obj, key); }

  /* ---------- Frankfurter: latest (one request per origin->destination pair) ----------
     NPR and INR are fetched, parsed, cached and failed independently, so a missing or
     failed rate for one destination never marks the other destination unavailable.
     state.latest["USD-NPR"] = { date, rate, cached?, savedAt? } | { error: true } */
  function pairKey(base, dest) { return base + "-" + dest; }

  function parseLatestPair(rows, base, dest) {
    if (!Array.isArray(rows)) throw new Error("bad payload");
    var out = null;
    rows.forEach(function (r) {
      if (r && r.base === base && r.quote === dest && validRate(r.rate) && freshDate(r.date)) {
        if (!out || r.date > out.date) out = { date: r.date, rate: r.rate };
      }
    });
    if (!out) throw new Error("missing rate");
    return out;
  }

  /* Latest entry for one origin->destination pair, or null while loading. */
  function latestFor(base, dest) {
    var d = state.latest[pairKey(base, dest)];
    if (!d) return null;
    if (d.error) return { error: true };
    var rates = {};
    rates[dest] = d.rate;
    return { date: d.date, rates: rates, cached: !!d.cached, savedAt: d.savedAt };
  }

  function loadLatestPair(base, dest) {
    var sk = pairKey(base, dest);
    var key = "latest." + sk; // cached independently per origin->dest pair, with its own savedAt
    var url = CFG.ratesApi + "?base=" + encodeURIComponent(base) + "&quotes=" + encodeURIComponent(dest);
    return fetchJson(url)
      .then(function (rows) {
        var parsed = parseLatestPair(rows, base, dest);
        cacheSet(key, parsed);
        state.latest[sk] = parsed;
      })
      .catch(function () {
        var c = cacheGet(key);
        if (c && validPoint(c.data)) {
          state.latest[sk] = { date: c.data.date, rate: c.data.rate, cached: true, savedAt: c.savedAt };
          return;
        }
        // Fall back to the older combined cache entry (both destinations together), if present.
        var old = cacheGet("latest." + base);
        if (old && old.data && old.data.rates && validRate(old.data.rates[dest]) && validDate(old.data.date)) {
          state.latest[sk] = { date: old.data.date, rate: old.data.rates[dest], cached: true, savedAt: old.savedAt };
          return;
        }
        state.latest[sk] = { error: true };
      });
  }

  /* ---------- Frankfurter: history ---------- */
  function isoDaysBefore(iso, days) {
    var d = new Date(iso + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() - days);
    return d.toISOString().slice(0, 10);
  }
  function histKey() { return state.source + "-" + state.dest + "-" + state.range; }

  function parseHistory(rows, base, dest) {
    if (!Array.isArray(rows)) throw new Error("bad payload");
    var pts = rows
      .filter(function (r) { return r && r.base === base && r.quote === dest && validPoint(r); })
      .map(function (r) { return { date: r.date, rate: r.rate }; })
      .sort(function (a, b) { return a.date < b.date ? -1 : 1; });
    if (pts.length < 2) throw new Error("not enough history");
    return pts;
  }

  function loadHistory(base, dest, range, endDate) {
    var key = base + "-" + dest + "-" + range;
    var ckey = "history." + key;
    var url = CFG.ratesApi + "?base=" + encodeURIComponent(base) + "&quotes=" + dest +
      "&from=" + isoDaysBefore(endDate, range) + "&to=" + endDate;
    return fetchJson(url)
      .then(function (rows) {
        var pts = parseHistory(rows, base, dest);
        cacheSet(ckey, pts);
        state.history[key] = { points: pts };
      })
      .catch(function () {
        var c = cacheGet(ckey);
        var saved = c && Array.isArray(c.data) ? c.data.filter(validPoint) : [];
        if (saved.length >= 2) state.history[key] = { points: saved, cached: true, savedAt: c.savedAt };
        else state.history[key] = { error: true };
      });
  }

  /* ---------- Formatting ---------- */
  function fmtRate(n) {
    var max = n < 1 ? 6 : 4;
    var min = n < 1 ? 4 : 2;
    return n.toLocaleString("en-US", { minimumFractionDigits: min, maximumFractionDigits: max });
  }
  function fmtAmount(n) {
    return n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
  function fmtPlain(n) { return n.toLocaleString("en-US", { maximumFractionDigits: 4 }); }
  function fmtDate(iso) {
    var d = new Date(iso + "T00:00:00Z");
    if (isNaN(d.getTime())) return "unknown date";
    return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  function fmtStamp(ms) {
    var d = new Date(ms);
    if (isNaN(d.getTime())) return "an earlier visit";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var hh = String(d.getUTCHours()).padStart(2, "0");
    var mm = String(d.getUTCMinutes()).padStart(2, "0");
    return d.getUTCDate() + " " + months[d.getUTCMonth()] + " " + d.getUTCFullYear() + ", " + hh + ":" + mm + " UTC";
  }
  /* Source-currency decimals: Gulf dinars (KWD, OMR, BHD) use 3 decimals (fils/baisa);
     JPY and KRW have no minor unit, so whole-number amounts show no decimals. */
  var THREE_DP = { KWD: 1, OMR: 1, BHD: 1 };
  var ZERO_DP = { JPY: 1, KRW: 1 };
  function fmtSrcAmount(n, cur) {
    if (THREE_DP[cur]) return n.toLocaleString("en-US", { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    if (ZERO_DP[cur] && Math.abs(n - Math.round(n)) < 1e-9) return n.toLocaleString("en-US", { maximumFractionDigits: 0 });
    return fmtAmount(n);
  }
  function fmtSrcMoney(n, cur) {
    var sym = originInfo(cur).symbol;
    var num = fmtSrcAmount(n, cur);
    return sym ? sym + num : num + " " + cur;
  }
  function fmtCollected(iso) {
    var d = new Date(iso);
    if (!iso || isNaN(d.getTime())) return "Collection time not provided";
    var months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    var hh = String(d.getUTCHours()).padStart(2, "0");
    var mm = String(d.getUTCMinutes()).padStart(2, "0");
    return "Collected " + d.getUTCDate() + " " + months[d.getUTCMonth()] + ", " + hh + ":" + mm + " UTC";
  }
  function cachedNote(savedAt, what, retryId) {
    return '<p class="cached-note"><span>Showing cached ' + esc(what) + " from " + esc(fmtStamp(savedAt)) + " — live fetch failed.</span>" +
      '<button type="button" class="btn btn-outline btn-sm" data-retry="' + retryId + '">Retry live fetch</button></p>';
  }
  function destInfo() { return CFG.destinations[state.dest]; }
  var MAX_AMOUNT = 1000000000;
  function amountOk() { return isFinite(state.amount) && state.amount > 0 && state.amount <= MAX_AMOUNT; }

  /* ---------- Origin controls ---------- */
  function renderOriginControls() {
    var row = $("origin-row");
    if (!row) return;
    if (!row.childNodes.length) {
      var html = ORIGINS.filter(function (o) { return o.primary; }).map(function (o) {
        return '<button type="button" class="origin-pill" data-origin="' + o.code + '" aria-pressed="false">' +
          '<span class="flag" aria-hidden="true">' + o.flag + "</span> " + esc(o.country) + ' <span class="ccy">(' + o.code + ")</span></button>";
      }).join("");
      var more = ORIGINS.filter(function (o) { return !o.primary; });
      if (more.length) {
        html += '<span class="more-wrap"><select class="more-select" id="more-origins" aria-label="More countries">' +
          '<option value="">More countries</option>' +
          more.map(function (o) { return '<option value="' + o.code + '">' + o.flag + " " + esc(o.country) + " (" + o.code + ")</option>"; }).join("") +
          "</select></span>";
      }
      row.innerHTML = html;
    }
    var pills = row.querySelectorAll("[data-origin]");
    for (var i = 0; i < pills.length; i++) {
      var on = pills[i].getAttribute("data-origin") === state.source;
      pills[i].classList.toggle("active", on);
      pills[i].setAttribute("aria-pressed", on ? "true" : "false");
    }
    var sel = $("more-origins");
    if (sel) {
      var isMore = !originInfo(state.source).primary;
      sel.value = isMore ? state.source : "";
      sel.classList.toggle("active", isMore);
    }
    var ccy = $("amount-ccy");
    if (ccy) {
      var o = originInfo(state.source);
      ccy.textContent = (o.flag ? o.flag + " " : "") + state.source;
    }
    var route = $("calc-route");
    if (route) {
      var so = originInfo(state.source), di = destInfo();
      route.innerHTML = '<span class="route-chip">' + so.flag + " " + esc(so.country) + " · " + so.code + '</span><span class="arrow" aria-hidden="true">→</span>' +
        '<span class="route-chip">' + di.flag + " " + esc(di.country) + " · " + state.dest + "</span>";
    }
  }

  /* ---------- Wise Comparison API v4 ---------- */
  function quoteKey() { return state.source + "-" + state.dest + "-" + state.amount; }

  function quoteUrl(src, dst, amt) {
    return CFG.comparisonApi + "?sourceCurrency=" + encodeURIComponent(src) +
      "&targetCurrency=" + encodeURIComponent(dst) + "&sendAmount=" + encodeURIComponent(String(amt));
  }

  function fetchProviders(src, dst, amt) {
    return fetchJson(quoteUrl(src, dst, amt)).then(function (data) {
      if (!data || !Array.isArray(data.providers)) throw new Error("bad payload");
      return data.providers;
    });
  }

  function excluded(alias) {
    var list = CFG.excludedAliases || ["instarem"];
    return list.indexOf(String(alias || "").toLowerCase()) !== -1;
  }

  function usableQuote(q) {
    return q && positive(q.receivedAmount) && validRate(q.rate) &&
      typeof q.fee === "number" && isFinite(q.fee) && q.fee >= 0;
  }
  function countryCode(q) {
    return q && typeof q.sourceCountry === "string" && /^[A-Za-z]{2}$/.test(q.sourceCountry) ? q.sourceCountry.toUpperCase() : null;
  }
  function feedProviders(providers) {
    return (providers || []).filter(function (p) {
      return p && typeof p.alias === "string" && !excluded(p.alias) && (p.type === "moneyTransferProvider" || p.type === "bank");
    });
  }

  /* Sending countries. Some currencies (notably EUR) return several quotes per provider,
     one per sending country (sourceCountry). Every provider's quotes are kept as returned;
     the country filter is applied only when rendering, so a user in Germany never sees a
     quote collected for another country presented as their best option. */
  var COUNTRY_NAMES = {
    AT: "Austria", BE: "Belgium", BG: "Bulgaria", HR: "Croatia", CY: "Cyprus", CZ: "Czechia", DK: "Denmark",
    EE: "Estonia", FI: "Finland", FR: "France", DE: "Germany", GR: "Greece", HU: "Hungary", IE: "Ireland",
    IT: "Italy", LV: "Latvia", LT: "Lithuania", LU: "Luxembourg", MT: "Malta", NL: "Netherlands", PL: "Poland",
    PT: "Portugal", RO: "Romania", SK: "Slovakia", SI: "Slovenia", ES: "Spain", SE: "Sweden",
    GB: "United Kingdom", US: "United States", AU: "Australia", CA: "Canada", AE: "United Arab Emirates",
    JP: "Japan", MY: "Malaysia", SG: "Singapore", NZ: "New Zealand", HK: "Hong Kong", CH: "Switzerland",
    NO: "Norway", KR: "South Korea", QA: "Qatar", SA: "Saudi Arabia", KW: "Kuwait", OM: "Oman", BH: "Bahrain"
  };
  var PRIMARY_SEND_COUNTRY = {
    EUR: "DE", USD: "US", GBP: "GB", AUD: "AU", CAD: "CA", AED: "AE", JPY: "JP", MYR: "MY", SGD: "SG",
    NZD: "NZ", HKD: "HK", CHF: "CH", SEK: "SE", NOK: "NO", DKK: "DK", KRW: "KR", QAR: "QA", SAR: "SA",
    KWD: "KW", OMR: "OM", BHD: "BH"
  };
  function countryName(cc) { return COUNTRY_NAMES[cc] || cc; }
  function countryLabel(cc) { return COUNTRY_NAMES[cc] ? COUNTRY_NAMES[cc] + " (" + cc + ")" : cc; }

  /* Distinct sending-country codes in the feed, with how many providers quote from each. */
  function sendingCountryCounts(providers) {
    var counts = {};
    feedProviders(providers).forEach(function (p) {
      var seen = {};
      (Array.isArray(p.quotes) ? p.quotes : []).forEach(function (q) {
        var cc = usableQuote(q) ? countryCode(q) : null;
        if (cc && !seen[cc]) { seen[cc] = true; counts[cc] = (counts[cc] || 0) + 1; }
      });
    });
    return counts;
  }
  function sendFromKey() { return state.source + "-" + state.dest; }

  /* Selected sending country for the current corridor, or null when the feed has no
     sending-country information. Default: the user's earlier choice, else the currency's
     primary country (DE for EUR) if present, else the country quoted by most providers. */
  function selectedSendCountry(providers) {
    var counts = sendingCountryCounts(providers);
    var codes = Object.keys(counts);
    if (!codes.length) return null;
    var chosen = state.sendFrom[sendFromKey()];
    if (chosen && counts[chosen]) return chosen;
    var primary = PRIMARY_SEND_COUNTRY[state.source];
    if (primary && counts[primary]) return primary;
    codes.sort(function (a, b) { return counts[b] - counts[a] || (a < b ? -1 : 1); });
    return codes[0];
  }

  /* Pick one quote per provider. With a sending country selected, only that country's
     quotes are used; quotes without a sourceCountry (country-neutral providers such as
     Wise) are kept as a fallback. Providers that only quote from other countries are
     left out for this selection. */
  function normalizeProviders(providers, country) {
    var out = [];
    feedProviders(providers).forEach(function (p) {
      var qs = (Array.isArray(p.quotes) ? p.quotes : []).filter(usableQuote);
      if (!qs.length) return;
      var neutral = false;
      if (country) {
        var own = qs.filter(function (q) { return countryCode(q) === country; });
        if (own.length) qs = own;
        else {
          qs = qs.filter(function (q) { return !countryCode(q); });
          neutral = qs.length > 0;
        }
        if (!qs.length) return;
      }
      qs.sort(function (a, b) { return b.receivedAmount - a.receivedAmount; });
      var lg = (p.logos && p.logos.normal) || {};
      var name = (typeof p.name === "string" && p.name ? p.name : p.alias).slice(0, 80);
      out.push({ alias: p.alias.toLowerCase(), name: name, type: p.type, quote: qs[0], variants: qs.length,
        sendCountry: country || null, neutral: neutral, logo: { svg: lg.svgUrl || null, png: lg.pngUrl || null } });
    });
    return out;
  }

  function currentSendCountry(data) {
    if (!data || data.error || data.noFeed || !Array.isArray(data.providers)) return null;
    return selectedSendCountry(data.providers);
  }

  /* Show the "Sending from" selector only when the feed has 2+ distinct sending countries. */
  function renderSendFrom(data) {
    var wrap = $("send-from");
    if (!wrap) {
      var anchor = $("bank-toggle-wrap");
      if (!anchor || !anchor.parentNode) return;
      wrap = document.createElement("div");
      wrap.className = "send-from";
      wrap.id = "send-from";
      wrap.hidden = true;
      wrap.innerHTML = '<label for="send-from-select">Sending from</label><select id="send-from-select" aria-describedby="send-from-note"></select>' +
        '<span class="send-from-note" id="send-from-note">Quotes are filtered to the country you send from.</span>';
      anchor.parentNode.insertBefore(wrap, anchor);
    }
    var counts = data && !data.error && !data.noFeed && Array.isArray(data.providers) ? sendingCountryCounts(data.providers) : {};
    var codes = Object.keys(counts);
    if (codes.length < 2) { wrap.hidden = true; return; }
    var sel = $("send-from-select");
    var current = selectedSendCountry(data.providers);
    codes.sort(function (a, b) { return countryName(a) < countryName(b) ? -1 : 1; });
    sel.innerHTML = codes.map(function (cc) {
      return '<option value="' + esc(cc) + '"' + (cc === current ? " selected" : "") + ">" + esc(countryLabel(cc)) + "</option>";
    }).join("");
    sel.value = current;
    wrap.hidden = false;
  }

  function hasUsableQuotes(providers) {
    return normalizeProviders(providers).some(function (p) {
      return p.type === "moneyTransferProvider" && positive(p.quote.receivedAmount);
    });
  }

  function monogram(name) {
    var words = String(name || "").replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[^A-Za-z0-9 ]+/g, " ").trim().split(/\s+/).filter(Boolean);
    if (!words.length) return "SR";
    if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
    return (words[0][0] + words[1][0]).toUpperCase();
  }

  /* Provider logos may only load from the hosts the Wise Comparison API actually serves them from
     (checked across all 42 corridors, Dec 2026): Wise's own CDN and wise.com. Keep in sync with
     the img-src list in each page's CSP <meta>. Anything else falls back to the monogram pill. */
  var ALLOWED_LOGO_HOSTS = ["dq8dwmysp7hk1.cloudfront.net", "wise.com"];

  function safeLogoUrl(u) {
    if (typeof u !== "string" || !u) return null;
    var parsed;
    try { parsed = new URL(u); } catch (e) { return null; }
    if (parsed.protocol !== "https:") return null;
    if (parsed.username || parsed.password) return null;
    if (parsed.port) return null;
    if (ALLOWED_LOGO_HOSTS.indexOf(parsed.hostname) === -1) return null;
    return parsed.href;
  }

  /* Official logo from the Wise Comparison API (provider.logos.normal.svgUrl / pngUrl),
     shown in a white rounded badge. Falls back to a monogram pill when no logo exists. */
  function logoBadge(name, logo, extraClass) {
    var mono = monogram(name);
    var cls = "logo-badge" + (extraClass ? " " + extraClass : "");
    var svg = logo && safeLogoUrl(logo.svg);
    var png = logo && safeLogoUrl(logo.png);
    var src = svg || png;
    if (!src) return '<span class="' + cls + ' is-mono" aria-hidden="true"><span class="logo-mono">' + esc(mono) + "</span></span>";
    return '<span class="' + cls + '"><img class="provider-logo" src="' + esc(src) + '" alt="' + esc(name) + ' logo" loading="lazy" decoding="async"' +
      (png && png !== src ? ' data-fallback="' + esc(png) + '"' : "") + ' data-mono="' + esc(mono) + '"></span>';
  }

  function avatarPill(name) {
    return '<span class="avatar-pill" aria-hidden="true">' + esc(monogram(name)) + "</span>";
  }

  function providerUrl(alias) {
    var dir = CFG.providers.filter(function (p) { return p.alias === alias; })[0];
    if (dir && dir.url) return dir.url;
    return own(CFG.providerLinks, alias) ? CFG.providerLinks[alias] : null;
  }

  function cachedQuoteEntry(src, dst, amt) {
    var c = cacheGet("quotes." + src + "-" + dst + "-" + amt);
    if (c && c.data && Array.isArray(c.data.providers) && hasUsableQuotes(c.data.providers)) {
      return { providers: c.data.providers, rateMode: !!c.data.rateMode, basis: c.data.basis, cached: true, savedAt: c.savedAt };
    }
    return null;
  }

  function loadQuotes() {
    if (!amountOk()) { renderCompare(); renderBest(); return Promise.resolve(); }
    var key = quoteKey();
    if (state.quotes[key]) { renderCompare(); renderProviders(); renderBest(); return Promise.resolve(); }
    var src = state.source, dst = state.dest, amt = state.amount;

    if (!wiseSupported(src, dst)) {
      state.quotes[key] = { noFeed: true };
      renderCompare(); renderProviders(); renderBest();
      return Promise.resolve();
    }

    var seq = ++state.quoteSeq;
    renderCompare(true); renderBest();

    function finish(entry) {
      state.quotes[key] = entry;
      if (seq !== state.quoteSeq || key !== quoteKey()) return; // stale response
      renderCompare(); renderProviders(); renderBest();
    }
    function failWithCache() {
      var c = cachedQuoteEntry(src, dst, amt);
      if (!c && amt < RATE_BASIS) {
        c = cachedQuoteEntry(src, dst, RATE_BASIS);
        if (c) { c.rateMode = true; c.basis = RATE_BASIS; }
      }
      finish(c || { error: true });
    }

    function useBasis() {
      var basisKey = src + "-" + dst + "-" + RATE_BASIS;
      var cached = state.quotes[basisKey];
      var p = (cached && !cached.error && !cached.rateMode && !cached.cached && !cached.noFeed)
        ? Promise.resolve(cached.providers)
        : fetchProviders(src, dst, RATE_BASIS).then(function (providers) {
            state.quotes[basisKey] = { providers: providers };
            if (hasUsableQuotes(providers)) cacheSet("quotes." + basisKey, { providers: providers });
            return providers;
          });
      return p.then(function (providers) {
        if (hasUsableQuotes(providers)) finish({ providers: providers, rateMode: true, basis: RATE_BASIS });
        else finish({ error: true, empty: true });
      }).catch(failWithCache);
    }

    // Amount 1: Wise returns no transfer-provider quotes for 1 unit, so go straight to the basis.
    if (amt === 1) return useBasis();

    return fetchProviders(src, dst, amt).then(function (providers) {
      if (hasUsableQuotes(providers)) {
        cacheSet("quotes." + key, { providers: providers });
        finish({ providers: providers });
      } else if (amt < RATE_BASIS) return useBasis();
      else finish({ providers: providers });
    }).catch(function () {
      if (amt < RATE_BASIS) return useBasis();
      failWithCache();
    });
  }

  function currentQuotes() {
    if (!amountOk()) return null;
    return state.quotes[quoteKey()] || null;
  }

  function visibleList(data, byRate) {
    var all = normalizeProviders(data.providers, currentSendCountry(data));
    var banks = all.filter(function (p) { return p.type === "bank"; });
    var list = all.filter(function (p) { return p.type === "moneyTransferProvider" || (state.includeBanks && p.type === "bank"); });
    if (byRate) list.sort(function (a, b) { return b.quote.rate - a.quote.rate; });
    else list.sort(function (a, b) { return b.quote.receivedAmount - a.quote.receivedAmount; });
    return { list: list, banks: banks };
  }

  /* ---------- Best payout summary (inside calculator) ---------- */
  function refLine(latest) {
    if (!latest) return '<div class="best-ref"><span class="skeleton sk-line" style="width:70%;margin:0"></span></div>';
    if (latest.error || !validRate(latest.rates[state.dest])) {
      return '<div class="best-ref"><span>' + UNAVAILABLE + " — indicative market rate</span></div>";
    }
    return '<div class="best-ref"><span class="badge' + (latest.cached ? " badge-cached" : "") + '">' +
      (latest.cached ? "Cached reference" : "Market rate (not a transfer quote)") + "</span>" +
      "<span>Mid-market: <strong>1 " + state.source + " = " + fmtRate(latest.rates[state.dest]) + " " + state.dest + "</strong></span>" +
      "<span>Frankfurter v2 · " + esc(fmtDate(latest.date)) + "</span>" +
      (amountOk() ? "<span>≈ " + esc(destInfo().symbol) + " " + fmtAmount(state.amount * latest.rates[state.dest]) + " at mid-market (before fees)</span>" : "") +
      "</div>";
  }

  function renderBest() {
    var box = $("best-box");
    if (!box) return;
    var info = destInfo();
    var latest = latestFor(state.source, state.dest);
    box.className = "best-box";

    if (!amountOk()) {
      box.classList.add("is-empty");
      box.innerHTML = '<div class="best-top"><span class="best-kicker">Recipient gets</span></div>' +
        '<p class="best-sub">Enter an amount greater than 0 to compare.</p>' + refLine(latest);
      return;
    }
    var data = currentQuotes();
    var skel = '<div class="best-top"><span class="best-kicker">Best estimated receive</span></div>' +
      '<span class="skeleton sk-line" style="width:40%"></span><span class="skeleton sk-lg"></span><span class="skeleton sk-line" style="width:65%"></span>';

    if (!data) { box.innerHTML = skel + refLine(latest); return; }

    var cachedHtml = "";
    if (data.cached) { box.classList.add("is-cached"); cachedHtml = cachedNote(data.savedAt, "provider quotes", "quotes"); }
    if (latest && latest.cached) cachedHtml += cachedNote(latest.savedAt, "reference rate", "rates");

    if (data.noFeed || data.error) {
      box.classList.add("is-empty");
      var msg = data.noFeed ? NO_FEED_NOTICE : COMPARE_UNAVAILABLE;
      var refBig = latest && !latest.error && validRate(latest.rates[state.dest])
        ? '<span class="best-amount">' + esc(info.symbol) + " " + fmtAmount(state.amount * latest.rates[state.dest]) + " <small>" + state.dest + "</small></span>" +
          '<p class="best-sub">Indicative amount at the mid-market reference rate, before provider fees and margins.</p>'
        : (latest ? '<p class="unavailable">' + UNAVAILABLE + '</p><button type="button" class="btn btn-outline btn-sm" data-retry="rates">Retry</button>' : skel);
      box.innerHTML = '<div class="best-top"><span class="best-kicker">Indicative receive (reference)</span></div>' + refBig +
        '<p class="notice">' + esc(msg) + "</p>" + cachedHtml +
        (data.error && !data.noFeed ? '<div class="best-actions"><button type="button" class="btn btn-outline btn-sm" data-retry="quotes">Retry provider quotes</button></div>' : "") +
        refLine(latest);
      return;
    }

    var v = visibleList(data, !!data.rateMode);
    if (!v.list.length) {
      box.classList.add("is-empty");
      box.innerHTML = '<div class="best-top"><span class="best-kicker">Best estimated receive</span></div>' +
        '<p class="notice">' + esc(COMPARE_UNAVAILABLE) + "</p>" + refLine(latest);
      return;
    }
    var top = v.list[0], q = top.quote;
    var n = v.list.length;
    var jump = '<a class="jump-link" href="#compare-card">Compare all ' + n + " provider" + (n === 1 ? "" : "s") + " ↓</a>";
    var head, body;
    if (data.rateMode) {
      var one = state.amount === 1;
      head = '<span class="best-kicker">#1 Best exchange rate</span><span class="badge badge-quote">Estimated quote</span>';
      body = '<div class="best-provider-row">' + logoBadge(top.name, top.logo, "logo-best") + '<p class="best-provider">' + esc(top.name) + "</p></div>" +
        '<span class="best-amount">1 ' + state.source + " = " + fmtRate(q.rate) + " <small>" + state.dest + "</small></span>" +
        '<p class="best-sub">' + (one ? "1-unit rate" : "Rate-only, " + fmtPlain(state.amount) + " " + state.source) +
        " · fee " + esc(fmtSrcMoney(q.fee, state.source)) + " (on " + RATE_BASIS.toLocaleString("en-US") + " " + state.source + " quote) · " + esc(fmtCollected(q.dateCollected)) + "</p>";
    } else {
      head = '<span class="best-kicker">#1 Best estimated receive</span><span class="badge badge-quote">Estimated quote</span>';
      body = '<div class="best-provider-row">' + logoBadge(top.name, top.logo, "logo-best") + '<p class="best-provider">' + esc(top.name) + "</p></div>" +
        '<span class="best-amount" data-best-received="' + q.receivedAmount + '">' + esc(info.symbol) + " " + fmtAmount(q.receivedAmount) + " <small>" + state.dest + "</small></span>" +
        '<p class="best-sub">For ' + fmtSrcAmount(state.amount, state.source) + " " + state.source + " · rate 1 " + state.source + " = " + fmtRate(q.rate) + " " + state.dest +
        " · fee " + esc(fmtSrcMoney(q.fee, state.source)) + " · " + esc(fmtCollected(q.dateCollected)) + "</p>";
    }
    box.innerHTML = '<div class="best-top">' + head + "</div>" + body + cachedHtml +
      '<div class="best-actions">' + jump + "</div>" + refLine(latest);
  }


  /* ---------- Taptap Send in the comparison (no live quote) ----------
     Taptap Send's website calculator loads rates from
     https://api.taptapsend.com/api/fxRates. That endpoint is undocumented,
     requires internal Appian client headers, and answers browser requests
     from other origins with HTTP 403 "Invalid CORS request" (CORS is limited
     to https://www.taptapsend.com). SendRate therefore never calls it and
     never shows a Taptap Send exchange rate or payout. On corridors Taptap
     Send supports, a companion card sits inside the comparison list with the
     transfer fee published on its official support pages (checked Dec 2026)
     and a link to check the live rate in the app.
     Supported sending countries: the origins whose public website calculator
     lists Nepal or India as a destination (same set for both, Dec 2026). */
  var TAPTAP_SEND_COUNTRIES = {
    GB: 1, AU: 1, AT: 1, BH: 1, BE: 1, BR: 1, BG: 1, CA: 1, HR: 1, CY: 1, CZ: 1, DK: 1,
    EE: 1, FI: 1, FR: 1, DE: 1, GR: 1, HU: 1, IE: 1, IT: 1, LV: 1, LT: 1, LU: 1, MT: 1,
    YT: 1, NL: 1, NO: 1, PL: 1, PT: 1, RO: 1, RE: 1, SK: 1, SI: 1, ES: 1, SE: 1, AE: 1, US: 1
  };
  var TAPTAP_SOURCE_COUNTRY = {
    USD: "US", GBP: "GB", AUD: "AU", CAD: "CA", AED: "AE", BHD: "BH",
    DKK: "DK", NOK: "NO", SEK: "SE", EUR: "DE"
  };
  var TAPTAP_NP_SUPPORT = "https://support.taptapsend.com/en/receiving-countries/how-can-i-send-money-to-nepal";
  var TAPTAP_IN_SUPPORT = "https://support.taptapsend.com/en/receiving-countries/how-can-i-send-money-to-india";

  function taptapSendCountry() {
    var data = currentQuotes();
    var sc = currentSendCountry(data);
    if (sc) return sc;
    var chosen = state.sendFrom && state.sendFrom[sendFromKey()];
    if (chosen && /^[A-Z]{2}$/.test(chosen)) return chosen;
    return TAPTAP_SOURCE_COUNTRY[state.source] || PRIMARY_SEND_COUNTRY[state.source] || null;
  }

  function taptapInComparison() {
    if (state.dest !== "NPR" && state.dest !== "INR") return false;
    var cc = taptapSendCountry();
    if (!cc || !TAPTAP_SEND_COUNTRIES[cc]) return false;
    if (!TAPTAP_SOURCE_COUNTRY[state.source] && state.source !== "EUR") return false;
    return true;
  }

  /* No hand-typed fees: they go stale and have no dated source. */
  function taptapFee() {
    return { fee: "Check in the Taptap Send app", note: "" };
  }

  function taptapComparisonCard() {
    if (!taptapInComparison()) return "";
    var fee = taptapFee();
    var nepal = state.dest === "NPR";
    var methods = nepal
      ? "Bank transfer, mobile wallet (IME Pay, Khalti, Prabhu Pay), cash pickup"
      : "Bank transfer (IFSC), UPI";
    var speed = nepal
      ? "TapTap Send Nepal support (checked Dec 2026): 95% of transfers arrive in under 5 minutes. Bank transfers are processed on weekdays; weekend transfers process Monday and may take up to 2 working days to appear."
      : "TapTap Send India support (checked Dec 2026): UPI within a few minutes; bank transfer under 2 hours, and may take up to 2 working days to appear.";
    var support = nepal ? TAPTAP_NP_SUPPORT : TAPTAP_IN_SUPPORT;
    var supportLabel = nepal ? "Nepal payout methods &amp; fees ↗" : "India payout methods &amp; fees ↗";
    return '<li class="quote quote-taptap" data-alias="taptap-send" data-taptap-comparison="1">' +
      '<div class="quote-top"><div class="quote-name">' + logoBadge("Taptap Send", null) + "<h3>Taptap Send</h3></div>" +
      '<span class="rank-badge taptap-badge">Live rate in app</span></div>' +
      '<div class="quote-received"><span class="received-label">Exchange rate</span>' +
      '<strong class="quote-amount taptap-rate">Check live rate in app</strong></div>' +
      '<dl class="quote-details quote-details-full">' +
        '<div><dt>Transfer fee</dt><dd class="taptap-fee">' + esc(fee.fee) + "</dd></div>" +
        '<div><dt>Delivery methods</dt><dd>' + esc(methods) + "</dd></div>" +
      "</dl>" +
      (fee.note ? '<p class="variant-note taptap-fee-note">' + esc(fee.note) + "</p>" : "") +
      '<p class="variant-note taptap-country">Fee shown for sending from ' + esc(countryLabel(taptapSendCountry())) + ". Not a ranked live quote.</p>" +
      '<p class="provider-detail">' + esc(speed) + "</p>" +
      '<p class="provider-detail"><strong>Fee transparency:</strong> Exact fee &amp; exchange rate shown in the TapTap Send app before confirmation; exchange-rate margin may apply.</p>' +
      '<a class="btn btn-outline" href="https://www.taptapsend.com/" target="_blank" rel="noopener noreferrer sponsored">Check live rate on Taptap Send →</a>' +
      '<a class="provider-details-link" href="' + support + '" target="_blank" rel="noopener noreferrer">' + supportLabel + "</a>" +
      "</li>";
  }

  function attachTaptapComparison() {
    var box = $("compare");
    if (!box) return;
    var old = box.querySelector("[data-taptap-comparison]");
    if (old) old.remove();
    var card = taptapComparisonCard();
    if (!card) return;
    var list = box.querySelector("ol.quote-list");
    if (list) {
      list.insertAdjacentHTML("beforeend", card);
      return;
    }
    box.insertAdjacentHTML("beforeend", '<ol class="quote-list quote-list-taptap">' + card + "</ol>");
  }

  /* ---------- Comparison list ---------- */
  /* ---------- Delivery method & estimated delivery (live quote cards) ---------- */
  /* Show only recipient payout methods explicitly reported with this quote. */
  function deliveryMethod(p, q) {
    var aliases = {
      bank_deposit: "Bank deposit", bank_transfer: "Bank deposit", bank_account: "Bank deposit",
      bank_wire: "Bank deposit", wire_transfer: "Bank deposit", account_deposit: "Bank deposit",
      cash_pickup: "Cash pickup", cash_collection: "Cash pickup", will_call: "Cash pickup",
      mobile_wallet: "Mobile wallet", mobile_money: "Mobile wallet", e_wallet: "Mobile wallet",
      ewallet: "Mobile wallet", digital_wallet: "Mobile wallet", wallet: "Mobile wallet",
      home_delivery: "Home delivery", door_delivery: "Home delivery", cash_delivery: "Home delivery",
      card: "Card", debit_card: "Card", credit_card: "Card", card_deposit: "Card", card_payout: "Card",
      other: "Other disclosed method"
    };
    var labels = [];
    if (q && typeof q === "object") {
      ["payOutMethod", "payoutMethod", "payOutMethods", "payoutMethods", "deliveryMethod", "deliveryMethods"].forEach(function (field) {
        var values = Array.isArray(q[field]) ? q[field] : [q[field]];
        values.forEach(function (v) {
          if (typeof v !== "string") return;
          var key = v.trim().replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().replace(/[\s-]+/g, "_");
          if (Object.prototype.hasOwnProperty.call(aliases, key) && labels.indexOf(aliases[key]) === -1) labels.push(aliases[key]);
        });
      });
    }
    return labels.length ? labels.join(", ") : "Not disclosed";
  }
  /* ISO-8601 duration (PT30M, PT1H, PT48H, P1D, P2D ...) -> seconds, or null. */
  function isoDurationSeconds(v) {
    if (typeof v !== "string") return null;
    var m = /^P(?:(\d+(?:\.\d+)?)W)?(?:(\d+(?:\.\d+)?)D)?(?:T(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?(?:(\d+(?:\.\d+)?)S)?)?$/.exec(v.trim());
    if (!m) return null;
    return (parseFloat(m[1] || 0) * 604800) + (parseFloat(m[2] || 0) * 86400) +
      (parseFloat(m[3] || 0) * 3600) + (parseFloat(m[4] || 0) * 60) + parseFloat(m[5] || 0);
  }
  function durParts(sec) {
    if (sec < 3600) return { n: Math.max(1, Math.round(sec / 60)), unit: "min", kind: "m" };
    if (sec < 86400) { var h = Math.round(sec / 3600); return { n: h, unit: "hr", kind: "h" }; }
    var d = Math.round(sec / 86400);
    return { n: d, unit: d === 1 ? "day" : "days", kind: "d" };
  }
  function fmtDeliveryDuration(de) {
    var dur = de && de.duration;
    if (!dur || typeof dur !== "object") return null;
    var a = isoDurationSeconds(dur.min), b = isoDurationSeconds(dur.max);
    if (a === null && b === null) return null;
    if (a === null) a = b;
    if (b === null) b = a;
    if (b < a) { var t = a; a = b; b = t; }
    if (b < 3600) return b <= 60 ? "Within minutes" : "Minutes – 1 hr";
    var pa = durParts(a), pb = durParts(b);
    if (pa.n === pb.n && pa.kind === pb.kind) return "~" + pb.n + " " + pb.unit;
    if (a < 3600) return "Minutes – " + pb.n + " " + pb.unit;
    if (pa.kind === pb.kind) return pa.n + "–" + pb.n + " " + pb.unit;
    return pa.n + " " + pa.unit + " – " + pb.n + " " + pb.unit;
  }
  function estimatedDelivery(p, q) {
    var f = fmtDeliveryDuration(q && q.deliveryEstimation);
    if (f) return f;
    return "Varies by payment method";
  }


  /* Net payout label + honest cost vs the Frankfurter reference market rate.
     benchmark = sendAmount * marketRate; totalCost = benchmark - receivedAmount;
     feeInDest = fee * marketRate; fxMarkup = totalCost - feeInDest.
     Never prints a negative cost or a negative FX markup. */
  var NET_LABEL = "Est. net after provider fee & rate · excludes card/bank fees";
  function marketRateNow() {
    var latest = latestFor(state.source, state.dest);
    if (!latest || latest.error || !latest.rates || !validRate(latest.rates[state.dest])) return null;
    return latest.rates[state.dest];
  }
  function destMoney(n) {
    return destInfo().symbol + " " + fmtAmount(n);
  }
  function costVsMarketText(q) {
    var send = state.amount;
    var fee = q && q.fee;
    var recv = q && q.receivedAmount;
    var mr = marketRateNow();
    if (!(typeof send === "number" && isFinite(send) && send > 0)) return "";
    if (!(typeof fee === "number" && isFinite(fee) && fee >= 0)) return "";
    if (!(typeof recv === "number" && isFinite(recv) && recv > 0)) return "";
    if (!(typeof mr === "number" && isFinite(mr) && mr > 0)) return "";
    var benchmark = send * mr;
    var totalCost = benchmark - recv;
    var feeInDest = fee * mr;
    var fxMarkup = totalCost - feeInDest;
    if (![benchmark, totalCost, feeInDest, fxMarkup].every(function (n) { return typeof n === "number" && isFinite(n); })) return "";
    if (totalCost <= 0.5) return "At or above reference market rate (promo or intraday move)";
    var feeTxt = fmtSrcAmount(fee, state.source) + " " + state.source;
    if (fxMarkup <= 0.5) {
      return "Est. cost vs market rate: " + destMoney(totalCost) + " (upfront fee " + feeTxt + "; rate near market)";
    }
    if (fee === 0) {
      return "Est. cost vs market rate: " + destMoney(totalCost) + " (no upfront fee; FX markup ~" + destMoney(totalCost) + ")";
    }
    return "Est. cost vs market rate: " + destMoney(totalCost) + " (fee " + feeTxt + " + FX markup ~" + destMoney(fxMarkup) + ")";
  }
  function netPayoutHtml() {
    return '<span class="net-note">' + esc(NET_LABEL) + "</span>";
  }
  function costVsMarketHtml(q) {
    var t = costVsMarketText(q);
    return t ? '<p class="cost-vs-market">' + esc(t) + "</p>" : "";
  }


  function setCostLine(host, anchor, text) {
    if (!host || !anchor) return;
    var existing = host.querySelector(".cost-vs-market");
    if (!text) { if (existing) existing.remove(); return; }
    if (existing) { existing.textContent = text; return; }
    var p = document.createElement("p");
    p.className = "cost-vs-market";
    p.textContent = text;
    anchor.insertAdjacentElement("afterend", p);
  }
  function fillCostLines() {
    var box = $("compare");
    if (!box) return;
    Array.prototype.forEach.call(box.querySelectorAll("li[data-rank]"), function (li) {
      if (li.classList.contains("quote-taptap") || li.getAttribute("data-taptap-comparison")) return;
      var amtEl = li.querySelector(".quote-amount[data-received]");
      if (!amtEl) return;
      var feeRaw = li.getAttribute("data-fee");
      var text = costVsMarketText({
        receivedAmount: Number(amtEl.getAttribute("data-received")),
        fee: feeRaw === null || feeRaw === "" ? NaN : Number(feeRaw)
      });
      var note = li.querySelector(".net-note");
      setCostLine(li.querySelector(".quote-received") || li, note || amtEl, text);
    });
    var bv = box.querySelector(".best-value");
    if (bv) {
      var ba = bv.querySelector(".bv-amount");
      var feeRaw = bv.getAttribute("data-fee");
      var recvRaw = bv.getAttribute("data-received");
      var text = costVsMarketText({
        receivedAmount: recvRaw === null || recvRaw === "" ? NaN : Number(recvRaw),
        fee: feeRaw === null || feeRaw === "" ? NaN : Number(feeRaw)
      });
      setCostLine(bv, bv.querySelector(".net-note") || ba, text);
    }
  }

  function quoteCard(p, i, opts) {
    var q = p.quote, info = destInfo();
    var badge;
    if (i === 0) badge = '<span class="rank-badge best">' + (opts.rateMode ? "#1 Best exchange rate" : "#1 Best estimated receive") + "</span>";
    else if (opts.rateMode) badge = '<span class="rank-badge">#' + (i + 1) + " · -" + fmtRate(opts.best - q.rate) + " " + state.dest + " per " + state.source + " vs #1</span>";
    else badge = '<span class="rank-badge">#' + (i + 1) + " · -" + esc(info.symbol) + " " + fmtAmount(opts.best - q.receivedAmount) + " vs #1</span>";
    var url = providerUrl(p.alias);
    var countryNote = "";
    if (p.sendCountry) {
      countryNote = p.neutral || !countryCode(q)
        ? '<p class="variant-note">This provider\'s quote is not tied to a specific sending country.</p>'
        : '<p class="variant-note">Quoted for sending from ' + esc(countryLabel(p.sendCountry)) + ".</p>";
    } else if (p.variants > 1) {
      countryNote = '<p class="variant-note">Best of ' + p.variants + " quotes" + (countryCode(q) ? " (quoted from " + esc(countryLabel(countryCode(q))) + ")" : "") + ".</p>";
    }
    var btn = url ? '<a class="btn ' + (i === 0 ? "btn-primary" : "btn-outline") + '" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer sponsored">Send with ' + esc(p.name) + " →</a>" : "";
    var main, feeLabel = "Transfer fee";
    if (!opts.rateMode) {
      main = '<span class="received-label">Recipient gets</span>' +
        '<strong class="quote-amount" data-received="' + q.receivedAmount + '">' + esc(info.symbol) + " " + fmtAmount(q.receivedAmount) + " <small>" + state.dest + "</small></strong>" +
        netPayoutHtml() + costVsMarketHtml(q);
    } else if (state.amount === 1) {
      main = '<span class="received-label">Estimated exchange rate</span>' +
        '<strong class="quote-amount" data-rate="' + q.rate + '">1 ' + state.source + " = " + fmtRate(q.rate) + " <small>" + state.dest + "</small></strong>";
      feeLabel = "Transfer fee (on " + opts.basisTxt + " " + state.source + " quote)";
    } else {
      main = '<span class="received-label">Rate-only value before transfer fees</span>' +
        '<strong class="quote-amount" data-rate="' + q.rate + '">' + esc(info.symbol) + " " + fmtAmount(state.amount * q.rate) + " <small>" + state.dest + "</small></strong>" +
        '<span class="rate-only-calc">' + esc(fmtPlain(state.amount)) + " " + state.source + " × " + fmtRate(q.rate) + "</span>";
      feeLabel = "Transfer fee (on " + opts.basisTxt + " " + state.source + " quote)";
    }
    return '<li class="quote' + (i === 0 ? " quote-best" : "") + '" data-alias="' + esc(p.alias) + '" data-rank="' + i + '" data-fee="' + (typeof q.fee === "number" && q.fee >= 0 ? q.fee : "") + '" data-secs="' + (maxSeconds(q) === null ? "" : maxSeconds(q)) + '">' +
      '<div class="quote-top"><div class="quote-name"><span class="rank-num">' + (i + 1) + "</span>" + logoBadge(p.name, p.logo) + "<h3>" + esc(p.name) + "</h3>" +
        (p.type === "bank" ? '<span class="chip">Bank</span>' : "") + "</div>" + badge + "</div>" +
      '<div class="quote-received">' + main + "</div>" +
      '<dl class="quote-details' + (opts.rateMode ? "" : " quote-details-full") + '">' +
        (opts.rateMode ? "" : '<div><dt>Total paid</dt><dd class="total-paid">You pay ' + esc(fmtSrcMoney(state.amount, state.source)) + "</dd></div>") +
        "<div><dt>Exchange rate</dt><dd>1 " + state.source + " = " + fmtRate(q.rate) + " " + state.dest + "</dd></div>" +
        "<div><dt>" + feeLabel + "</dt><dd>" + esc(fmtSrcMoney(q.fee, state.source)) + "</dd></div>" +
        (opts.rateMode ? "" : '<div><dt>Delivery method</dt><dd>' + esc(deliveryMethod(p, q)) + "</dd></div>" +
          '<div><dt>Estimated delivery</dt><dd>' + esc(estimatedDelivery(p, q)) + "</dd></div>") +
        '<div><dt>' + (opts.rateMode ? "Quote time" : "Quote timestamp") + '</dt><dd>' + esc(fmtCollected(q.dateCollected)) +
          (!opts.rateMode && quoteAgeLabel(q) ? ' <span class="chip quote-age">' + esc(quoteAgeLabel(q)) + "</span>" : "") + "</dd></div>" +
      "</dl>" + countryNote +
      (opts.rateMode ? "" : '<label class="pick"><input type="checkbox" data-cmp="' + esc(p.alias + "|" + (p.sendCountry || "")) + '"> Compare</label>') +
      '<details class="more"><summary>About this quote</summary><p>Estimate from the Wise Comparison API, not an offer. Intermediary or receiving-bank charges and the final checkout rate may change what arrives. Delivery times are not guaranteed.</p></details>' +
      btn + "</li>";
  }

  function renderCompare(loading) {
    renderCompareCore(loading);
    attachTaptapComparison();
    enhanceCompare(loading);
    estimateNeeded();
  }

  var sortMode = "payout";
  var speedMax = 0, methodFilter = "", picked = {};
  function maxSeconds(q) {
    var d = q.deliveryEstimation && q.deliveryEstimation.duration;
    return d ? isoDurationSeconds(d.max || d.min) : null;
  }
  /* Speed options come only from delivery estimates the API actually returned (data-secs).
     An option is offered only when at least one visible live quote meets it AND at least one
     does not, so choosing it can never empty the list and never repeats "Any speed". */
  var SPEED_CHOICES = [[3600, "Within 1 hour"], [86400, "Within 24 hours"]];
  function speedOptions() {
    var secs = Array.prototype.map.call($("compare").querySelectorAll("li[data-rank]"), function (li) {
      var v = li.getAttribute("data-secs");
      return v !== null && v !== "" ? Number(v) : null;
    });
    return SPEED_CHOICES.filter(function (c) {
      var match = secs.filter(function (v) { return v !== null && isFinite(v) && v <= c[0]; }).length;
      return match > 0 && match < secs.length;
    });
  }
  function speedControl() {
    var opts = speedOptions();
    if (!opts.length) return "";
    return '<label>Delivery <select data-act="speed"><option value="0">Any speed</option>' +
      opts.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("") +
      "</select></label>";
  }
  function applySpeed() {
    var items = $("compare").querySelectorAll("li[data-rank]"), hidden = 0;
    Array.prototype.forEach.call(items, function (li) {
      var v = li.getAttribute("data-secs");
      li.hidden = !!speedMax && !(v !== null && v !== "" && Number(v) <= speedMax); // "0" (PT0S) is a real estimate
      if (li.hidden) hidden++;
    });
    var n = $("compare").querySelector(".filter-note");
    if (n) n.textContent = hidden ? hidden + " quote(s) hidden: slower, or no delivery estimate." : "";
  }
  function renderPicked() {
    var box = $("compare"), out = box.querySelector(".cmp-table");
    if (!out) return;
    var rows = [];
    Array.prototype.forEach.call(box.querySelectorAll("input[data-cmp]"), function (c) {
      c.checked = !!picked[c.getAttribute("data-cmp")];
      if (!c.checked) return;
      var li = c.closest("li");
      rows.push("<tr><th scope=\"row\">" + esc(li.querySelector("h3").textContent) + "</th><td>" +
        esc(li.querySelector(".quote-amount").textContent) + "</td><td>" + esc(li.getAttribute("data-fee") || "—") + "</td></tr>");
    });
    out.innerHTML = rows.length > 1
      ? "<table><caption>Selected providers</caption><tr><th>Provider</th><th>Recipient gets</th><th>Fee (" + esc(state.source) + ")</th></tr>" + rows.join("") + "</table>"
      : rows.length ? "<p class=\"fine\">Select one more provider to compare.</p>" : "";
  }
  var copyText = "";
  /* "Live" label rule, same as the homepage: a quote is recent only when the provider's own
     quote time (dateCollected) is within the last 6 hours. Missing or invalid times are not recent. */
  var LIVE_QUOTE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  function quoteAgeLabel(q) {
    var ms = q && typeof q.dateCollected === "string" && q.dateCollected ? Date.parse(q.dateCollected) : NaN;
    if (!isFinite(ms)) return "Quote time not disclosed";
    var age = Date.now() - ms;
    if (age < -60 * 60 * 1000) return "Quote time not disclosed";
    return age <= LIVE_QUOTE_MAX_AGE_MS ? "" : "Older quote · over 6 hours old";
  }
  /* Best value uses only live payout quotes collected in the last 24 hours. */
  function isRecent(q) {
    var age = Date.now() - Date.parse(q.dateCollected);
    return age >= -3600000 && age <= 86400000;
  }
  function enhanceCompare(loading) {
    var box = $("compare"), data = currentQuotes();
    copyText = "";
    if (loading || !amountOk() || !data || data.error || data.noFeed) return;
    var info = destInfo(), head = "";
    if (!data.cached && !data.rateMode) {
      var fresh = visibleList(data, false).list.filter(function (p) { return isRecent(p.quote); });
      if (fresh.length) {
        var p = fresh[0], q = p.quote, url = providerUrl(p.alias);
        var money = function (n) { return info.symbol + " " + fmtAmount(n); };
        var fee = typeof q.fee === "number" && q.fee >= 0 ? fmtPlain(q.fee) + " " + state.source : "not supplied";
        var why = fresh[1]
          ? money(q.receivedAmount - fresh[1].quote.receivedAmount) + " more than the next-best quote (" + fresh[1].name + ")."
          : "It is the only recent quote, so there is nothing to compare it with.";
        copyText = p.name + ": " + fmtPlain(state.amount) + " " + state.source + " → about " + money(q.receivedAmount) +
          ". Rate " + fmtRate(q.rate) + ", fee " + fee + ". " + fmtCollected(q.dateCollected) +
          " (Wise Comparison API). Estimate only; confirm at checkout.";
        head = '<div class="best-value" data-received="' + q.receivedAmount + '" data-fee="' + (typeof q.fee === "number" && q.fee >= 0 ? q.fee : "") + '"><p class="bv-label">Best value · highest recipient payout</p>' +
          '<div class="quote-name">' + logoBadge(p.name, p.logo) + "<h3>" + esc(p.name) + "</h3></div>" +
          '<strong class="bv-amount">' + esc(money(q.receivedAmount)) + "</strong>" +
          '<p class="net-note">' + esc(NET_LABEL) + "</p>" +
          costVsMarketHtml(q) +
          "<p>Rate " + esc(fmtRate(q.rate)) + " · Fee " + esc(fee) + "</p><p>" + esc(why) + "</p>" +
          '<p class="fine">Ranked on the amount received, after fees, across all recent quotes, regardless of filters. ' + esc(fmtCollected(q.dateCollected)) + ".</p>" +
          (url ? '<a class="btn btn-primary" href="' + esc(url) + '" target="_blank" rel="noopener noreferrer sponsored">Go to ' + esc(p.name) + " →</a> " : "") +
          '<button type="button" class="btn btn-outline" data-act="copy">Copy result</button> <button type="button" class="btn btn-outline" data-act="share">Share</button></div>';
      }
    }
    var status = data.cached ? "Cached quotes" : data.rateMode ? "Indicative rates" : "Provider quotes · each shows its own quote time";
    box.insertAdjacentHTML("afterbegin", head + '<div class="compare-tools"><span class="chip">' + status + "</span>" +
      (data.rateMode ? "" : '<label>Sort <select data-act="sort"><option value="payout">Highest payout</option><option value="fee">Lowest fee</option></select></label>') +
      (data.rateMode ? "" : speedControl()) +
      '<button type="button" class="btn btn-ghost" data-act="refresh">Refresh quotes</button></div><p class="fine filter-note"></p>' +
      (data.rateMode ? "" : '<p class="fine">Live quotes are bank-transfer estimates. Tick up to 3 to compare.</p><div class="cmp-table"></div>'));
    var select = box.querySelector('[data-act="sort"]');
    if (select) { select.value = sortMode; applySort(); }
    var speed = box.querySelector('[data-act="speed"]');
    if (speed && !Array.prototype.some.call(speed.options, function (o) { return o.value === String(speedMax); })) speedMax = 0;
    if (!speed) speedMax = 0; // control hidden for this corridor: never keep a stale speed filter
    if (speed) speed.value = String(speedMax);
    applySpeed();
    renderPicked();
  }
  /* "My family needs X": estimate from the best recent quote, then check that estimate against
     live quotes for the estimated send amount itself (fees and rates change with the amount),
     and raise it until the best recent quote at that amount reaches the target. */
  var needSeq = 0, needChecked = {};
  function parseNeed(raw) {
    var s = String(raw || "").trim()
      .replace(/[\u0966-\u096F]/g, function (ch) { return String(ch.charCodeAt(0) - 0x0966); })
      .replace(/[,\s\u00a0_]/g, "");
    if (!/^\d+(\.\d+)?$/.test(s)) return NaN;
    var n = Number(s);
    return isFinite(n) ? n : NaN;
  }
  function bestRecent(providers, data) {
    var list = visibleList({ providers: providers }, false).list.filter(function (p) { return isRecent(p.quote); });
    return list.length ? list[0] : null;
  }
  function showNeed(amt, name) {
    $("need-result").textContent = "Send about " + fmtPlain(amt) + " " + state.source + " (estimate using " + name +
      "). Fees and rates change with the amount, so check the new quote.";
    $("need-use").setAttribute("data-value", String(amt));
    $("need-use").hidden = false;
  }
  function refineNeeded(target, amt, seq, tries) {
    var src = state.source, dst = state.dest;
    var key = src + "-" + dst + "-" + amt;
    var have = state.quotes[key];
    var got = (have && !have.error && !have.rateMode && !have.cached && !have.noFeed && Array.isArray(have.providers))
      ? Promise.resolve(have.providers)
      : needChecked[key] ? Promise.resolve(needChecked[key])
      : fetchProviders(src, dst, amt).then(function (providers) { needChecked[key] = providers; return providers; });
    got.then(function (providers) {
      if (seq !== needSeq || src !== state.source || dst !== state.dest || parseNeed($("need").value) !== target) return;
      var best = bestRecent(providers);
      if (!best) { $("need-use").hidden = false; return; } // keep the first estimate
      if (best.quote.receivedAmount >= target || tries >= 4) { showNeed(amt, best.name); return; }
      var next = Math.ceil(target / best.quote.rate + best.quote.fee);
      if (!(next > amt)) next = amt + Math.max(1, Math.ceil((target - best.quote.receivedAmount) / best.quote.rate));
      if (!isFinite(next) || next > 1e12) { showNeed(amt, best.name); return; }
      refineNeeded(target, next, seq, tries + 1);
    }).catch(function () {
      if (seq === needSeq) $("need-use").hidden = false; // offline or feed error: keep the first estimate
    });
  }
  function estimateNeeded() {
    var out = $("need-result"), use = $("need-use");
    if (!out) return;
    var seq = ++needSeq;
    use.hidden = true;
    var target = parseNeed($("need").value), data = currentQuotes();
    $("need-ccy").textContent = state.dest;
    if ($("need").value.trim() && !(target > 0) && !/^0*(\.0*)?$/.test($("need").value.trim())) {
      out.textContent = "Enter the amount in numbers, for example 50,000.";
      return;
    }
    if (!(target > 0)) { out.textContent = ""; return; }
    var best = data && !data.error && !data.noFeed && !data.cached && !data.rateMode && amountOk()
      ? visibleList(data, false).list.filter(function (p) { return isRecent(p.quote); })[0] : null;
    if (!best || typeof best.quote.fee !== "number" || best.quote.fee < 0) {
      out.textContent = "An estimate needs a recent live quote. None is available right now.";
      return;
    }
    var amt = Math.ceil(target / best.quote.rate + best.quote.fee);
    if (!isFinite(amt) || amt <= 0 || amt > 1e12) {
      out.textContent = "That amount is too large to estimate.";
      return;
    }
    showNeed(amt, best.name);
    use.hidden = true; // shown once the estimate has been checked at that send amount
    refineNeeded(target, amt, seq, 0);
  }

  /* Reorders cards only; rank badges keep showing each provider's payout rank. */
  function applySort() {
    var list = $("compare").querySelector("ol.quote-list");
    if (!list) return;
    var num = function (li, name) {
      var v = li.getAttribute(name);
      return v === null || v === "" ? Infinity : Number(v);
    };
    var key = sortMode === "fee" ? "data-fee" : "data-rank";
    Array.prototype.slice.call(list.children)
      .sort(function (a, b) { return (num(a, key) - num(b, key)) || (num(a, "data-rank") - num(b, "data-rank")); })
      .forEach(function (li) { list.appendChild(li); });
  }
  function bindCompareTools() {
    var box = $("compare");
    box.addEventListener("change", function (e) {
      var t = e.target, act = t.getAttribute("data-act"), id = t.getAttribute("data-cmp");
      if (act === "sort") { sortMode = t.value; applySort(); }
      else if (act === "speed") { speedMax = Number(t.value); applySpeed(); }
      else if (id !== null) {
        if (t.checked && box.querySelectorAll("input[data-cmp]:checked").length > 3) t.checked = false;
        picked[id] = t.checked;
        renderPicked();
      }
    });
    box.addEventListener("click", function (e) {
      var b = e.target.closest("button[data-act]");
      if (!b) return;
      if (b.getAttribute("data-act") === "refresh") {
        delete state.quotes[quoteKey()];
        renderCompare(true);
        loadQuotes();
      } else if (b.getAttribute("data-act") === "share" && copyText) {
        var link = location.origin + location.pathname + "?from=" + state.source + "&to=" + state.dest + "&amount=" + state.amount;
        if (navigator.share) navigator.share({ text: copyText, url: link }).catch(function () {});
        else window.open("https://wa.me/?text=" + encodeURIComponent(copyText + " " + link), "_blank", "noopener,noreferrer");
      } else if (copyText) {
        var done = function (t) { b.textContent = t; };
        if (!navigator.clipboard) return done("Copy not supported");
        navigator.clipboard.writeText(copyText).then(function () { done("Copied"); }, function () { done("Copy failed"); });
      }
    });
  }

  function renderCompareCore(loading) {
    syncPresets();
    renderOriginControls();
    var box = $("compare");
    var retry = $("compare-retry");
    var bankWrap = $("bank-toggle-wrap");
    var banner = $("rate-mode-banner");
    var cacheBox = $("compare-cache");
    var info = destInfo();
    $("compare-pair").textContent = state.source + " → " + state.dest + " · " + (amountOk() ? fmtSrcAmount(state.amount, state.source) + " " + state.source : "—");
    retry.hidden = true;
    banner.hidden = true;
    cacheBox.innerHTML = "";
    renderSendFrom(null);

    if (!amountOk()) {
      bankWrap.hidden = true;
      box.innerHTML = '<p class="muted">Enter an amount greater than 0 to compare provider quotes.</p>';
      return;
    }
    var data = currentQuotes();
    if (loading || !data) {
      bankWrap.hidden = true;
      box.innerHTML = '<span class="skeleton sk-card"></span><span class="skeleton sk-card"></span>';
      return;
    }
    if (data.noFeed) {
      bankWrap.hidden = true;
      box.innerHTML = '<p class="notice">' + esc(NO_FEED_NOTICE) + "</p>";
      return;
    }
    if (data.error) {
      bankWrap.hidden = true;
      box.innerHTML = '<p class="unavailable">' + esc(COMPARE_UNAVAILABLE) + "</p>";
      retry.hidden = false;
      retry.textContent = "Retry provider quotes";
      return;
    }
    if (data.cached) cacheBox.innerHTML = cachedNote(data.savedAt, "provider quotes", "quotes");
    renderSendFrom(data);

    var v = visibleList(data, !!data.rateMode);
    bankWrap.hidden = v.banks.length === 0;
    $("bank-toggle-label").textContent = "Include retail banks (" + v.banks.length + ")";
    var list = v.list;
    if (!list.length) {
      var sc = currentSendCountry(data);
      box.innerHTML = '<p class="notice">' + esc(sc && Object.keys(sendingCountryCounts(data.providers)).length > 1
        ? "No provider quotes for sending from " + countryLabel(sc) + " in the feed right now — choose another sending country, or see the indicative market rate & provider directory."
        : COMPARE_UNAVAILABLE) + "</p>";
      return;
    }

    if (data.rateMode) {
      var basisTxt = (data.basis || RATE_BASIS).toLocaleString("en-US");
      var one = state.amount === 1;
      banner.hidden = false;
      banner.textContent = one
        ? "1-unit rate mode: showing each provider's estimated exchange rate (quoted on " + basisTxt + " " + state.source + " bank transfer; transfer fees apply on actual sends)."
        : "Rate-only mode for " + fmtPlain(state.amount) + " " + state.source + ": this amount returned no usable provider quotes, so each provider's estimated exchange rate is shown (quoted on " + basisTxt + " " + state.source + " bank transfer; transfer fees apply on actual sends).";
      var bestR = list[0].quote.rate;
      box.innerHTML = '<ol class="quote-list rate-mode">' + list.map(function (p, i) {
        return quoteCard(p, i, { rateMode: true, best: bestR, basisTxt: basisTxt });
      }).join("") + "</ol>" +
        '<p class="fine">Estimated exchange rates per provider for ' + state.source + " → " + esc(info.country) + " (" + state.dest + "), taken from each provider's estimated bank-transfer quote for " + basisTxt + " " + state.source +
        " and sorted by highest exchange rate. Transfer fees are not deducted here; the amount your recipient actually gets depends on the fee and the amount you send.</p>";
      return;
    }

    var best = list[0].quote.receivedAmount;
    box.innerHTML = '<ol class="quote-list">' + list.map(function (p, i) {
      return quoteCard(p, i, { rateMode: false, best: best });
    }).join("") + "</ol>" +
      '<p class="fine">Estimated bank-transfer quotes for sending ' + fmtSrcAmount(state.amount, state.source) + " " + state.source + " to " + esc(info.country) + " (" + state.dest +
      "), sorted by estimated amount received" + (currentSendCountry(data) && Object.keys(sendingCountryCounts(data.providers)).length > 1
        ? " for sending from " + esc(countryLabel(currentSendCountry(data))) : "") +
      ". Payment method, delivery speed and your sending country can change the final amount.</p>";
  }

  /* ---------- History chart ---------- */
  function chartSvg(points) {
    var w = 640, h = 240, pl = 58, pr = 14, pt = 14, pb = 28;
    var vals = points.map(function (p) { return p.rate; });
    var min = Math.min.apply(null, vals), max = Math.max.apply(null, vals);
    var padV = (max - min) * 0.12 || max * 0.002 || 1;
    var lo = min - padV, hi = max + padV;
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    function X(i) { return pl + (i * (w - pl - pr)) / (points.length - 1); }
    function Y(v) { return pt + (1 - (v - lo) / (hi - lo)) * (h - pt - pb); }
    var coords = points.map(function (p, i) { return [X(i), Y(p.rate)]; });
    var line = coords.map(function (c, i) { return (i ? "L" : "M") + c[0].toFixed(1) + " " + c[1].toFixed(1); }).join(" ");
    var area = line + " L" + coords[coords.length - 1][0].toFixed(1) + " " + (h - pb) + " L" + coords[0][0].toFixed(1) + " " + (h - pb) + " Z";
    var grid = "";
    for (var g = 0; g < 4; g++) {
      var v = lo + ((hi - lo) * g) / 3;
      var y = Y(v).toFixed(1);
      grid += '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + y + '" y2="' + y + '" stroke="#e2e8f0" stroke-width="1"/>' +
        '<text class="axis-label" x="' + (pl - 8) + '" y="' + (Number(y) + 4) + '" text-anchor="end">' + fmtRate(v) + "</text>";
    }
    var avgY = Y(avg).toFixed(1);
    var last = coords[coords.length - 1];
    return '<svg class="chart" id="chart-svg" viewBox="0 0 ' + w + " " + h + '" role="img" aria-label="' + state.range + '-day indicative rate chart for ' + state.source + " to " + state.dest + '">' +
      "<defs><linearGradient id=\"cg\" x1=\"0\" y1=\"0\" x2=\"0\" y2=\"1\"><stop offset=\"0\" stop-color=\"#10b981\" stop-opacity=\"0.30\"/><stop offset=\"1\" stop-color=\"#10b981\" stop-opacity=\"0\"/></linearGradient></defs>" +
      grid +
      '<line x1="' + pl + '" x2="' + (w - pr) + '" y1="' + avgY + '" y2="' + avgY + '" stroke="#94a3b8" stroke-dasharray="4 4"/>' +
      '<path d="' + area + '" fill="url(#cg)"/>' +
      '<path d="' + line + '" fill="none" stroke="#059669" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke"/>' +
      '<line id="chart-cursor" x1="0" x2="0" y1="' + pt + '" y2="' + (h - pb) + '" stroke="#0f1f3d" stroke-opacity="0.25" visibility="hidden"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="5" fill="#0f1f3d" stroke="#fff" stroke-width="2"/>' +
      '<circle id="chart-dot" r="5" fill="#10b981" stroke="#fff" stroke-width="2" visibility="hidden"/>' +
      "</svg>";
  }

  function bindChartHover(points) {
    var svg = $("chart-svg");
    var wrap = svg && svg.parentNode;
    if (!svg || !wrap) return;
    var tip = wrap.querySelector(".chart-tip");
    function hide() {
      if (tip) tip.hidden = true;
      var c = $("chart-cursor"), d = $("chart-dot");
      if (c) c.setAttribute("visibility", "hidden");
      if (d) d.setAttribute("visibility", "hidden");
    }
    function move(ev) {
      var rect = svg.getBoundingClientRect();
      if (!rect.width) return;
      var px = ((ev.clientX - rect.left) / rect.width) * 640;
      var pl = 58, pr = 14;
      var t = (px - pl) / (640 - pl - pr);
      var i = Math.round(t * (points.length - 1));
      i = Math.max(0, Math.min(points.length - 1, i));
      var x = pl + (i * (640 - pl - pr)) / (points.length - 1);
      var c = $("chart-cursor");
      if (c) { c.setAttribute("x1", x); c.setAttribute("x2", x); c.setAttribute("visibility", "visible"); }
      if (tip) {
        tip.hidden = false;
        tip.textContent = fmtDate(points[i].date) + " · " + fmtRate(points[i].rate) + " " + state.dest;
        tip.style.left = ((x / 640) * rect.width) + "px";
        tip.style.top = "18px";
      }
    }
    svg.addEventListener("pointermove", move);
    svg.addEventListener("pointerdown", move);
    svg.addEventListener("pointerleave", hide);
  }

  function syncRangeTabs() {
    var tabs = document.querySelectorAll("#range-tabs .range-tab");
    for (var i = 0; i < tabs.length; i++) {
      var on = Number(tabs[i].getAttribute("data-range")) === state.range;
      tabs[i].classList.toggle("active", on);
      tabs[i].setAttribute("aria-selected", on ? "true" : "false");
    }
  }

  function renderContext() {
    var box = $("context");
    if (!box) return;
    syncRangeTabs();
    $("context-pair").textContent = state.source + " → " + state.dest;
    var latest = latestFor(state.source, state.dest);
    var h = state.history[histKey()];
    var label = state.range + "-day";

    if (!latest || (!h && !latest.error)) {
      box.innerHTML = '<span class="skeleton sk-line" style="width:40%"></span><span class="skeleton sk-chart"></span>';
      return;
    }
    if (latest.error || !h || h.error) {
      box.innerHTML = '<p class="unavailable">' + UNAVAILABLE + " — " + label + ' history could not be loaded.</p>' +
        '<button type="button" class="btn btn-ghost" data-retry="history">Retry</button>';
      return;
    }
    var pts = h.points;
    var vals = pts.map(function (p) { return p.rate; });
    var hiP = pts[vals.indexOf(Math.max.apply(null, vals))];
    var loP = pts[vals.indexOf(Math.min.apply(null, vals))];
    var avg = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
    var today = latest.rates[state.dest];
    var diffPct = ((today - avg) / avg) * 100;
    var rel, cls;
    if (Math.abs(diffPct) < 0.005) { rel = "Today is equal to the " + label + " average"; cls = "flat"; }
    else if (today > avg) { rel = "Today is above the " + label + " average"; cls = "up"; }
    else { rel = "Today is below the " + label + " average"; cls = "down"; }

    var notes = "";
    if (h.cached) notes += cachedNote(h.savedAt, "history", "history");
    if (latest.cached) notes += cachedNote(latest.savedAt, "reference rate", "rates");

    box.innerHTML = notes +
      '<div class="stats">' +
        '<div class="stat"><span class="stat-label">' + label + ' high</span><span class="stat-value">' + fmtRate(hiP.rate) + '</span><span class="stat-sub">' + esc(fmtDate(hiP.date)) + "</span></div>" +
        '<div class="stat"><span class="stat-label">' + label + ' low</span><span class="stat-value">' + fmtRate(loP.rate) + '</span><span class="stat-sub">' + esc(fmtDate(loP.date)) + "</span></div>" +
        '<div class="stat"><span class="stat-label">' + label + ' average</span><span class="stat-value">' + fmtRate(avg) + '</span><span class="stat-sub">' + pts.length + " daily rates</span></div>" +
        '<div class="stat"><span class="stat-label">Today (' + esc(fmtDate(latest.date)) + ')</span><span class="stat-value">' + fmtRate(today) + '</span><span class="stat-sub">' + (diffPct >= 0 ? "+" : "") + diffPct.toFixed(2) + "% vs average</span></div>" +
      "</div>" +
      '<p class="trend ' + cls + '">' + rel + " (" + fmtRate(avg) + " " + state.dest + "). Dashed line = average.</p>" +
      '<div class="chart-wrap">' + chartSvg(pts) + '<div class="chart-tip" hidden></div></div>' +
      '<div class="spark-axis"><span>' + esc(fmtDate(pts[0].date)) + "</span><span>" + esc(fmtDate(pts[pts.length - 1].date)) + "</span></div>" +
      '<p class="fine">Market rate (not a transfer quote) · Source: ' + esc(CFG.rateSourceLabel) + " (Frankfurter v2) · " + label + " window: " + esc(pts[0].date) + " to " + esc(pts[pts.length - 1].date) + ". Hover or tap the chart to see each day.</p>";
    bindChartHover(pts);
  }

  /* ---------- All corridors table ---------- */
  function renderTable() {
    var body = $("rates-body");
    if (!body) return;
    var info = destInfo();
    $("table-title").textContent = "All sending countries to " + info.country;
    var rows = CFG.sources.map(function (src) {
      var d = latestFor(src, state.dest);
      var o = originInfo(src);
      var label = '<span class="origin-cell"><span aria-hidden="true">' + o.flag + "</span> " + esc(o.country) + " · " + src + " → " + state.dest + "</span>";
      if (!d) return "<tr><td>" + label + '</td><td><span class="skeleton sk-line" style="width:80px;margin:0"></span></td><td></td></tr>';
      if (d.error || !validRate(d.rates[state.dest])) return "<tr><td>" + label + '</td><td class="unavailable-cell">' + UNAVAILABLE + ' <button type="button" class="btn btn-outline btn-sm" data-retry="rates">Retry</button></td><td>—</td></tr>';
      return '<tr data-src="' + src + '"' + (src === state.source ? ' class="selected"' : "") + '><td><button type="button" class="linklike" data-pick="' + src + '">' + label + "</button></td><td><strong>" +
        fmtRate(d.rates[state.dest]) + "</strong> " + state.dest + (d.cached ? ' <span class="badge badge-cached">cached</span>' : "") + "</td><td>" + esc(fmtDate(d.date)) + "</td></tr>";
    });
    body.innerHTML = rows.join("");
    $("table-source").textContent = "Market rate (not a transfer quote) · Source: " + CFG.rateSourceLabel + " (Frankfurter v2). Tap a corridor to load it in the calculator.";
  }

  /* ---------- NRB (reference link only) ---------- */
  function renderNrb() {
    var card = $("nrb-card");
    if (!card) return;
    card.hidden = state.dest !== "NPR";
    if (state.dest !== "NPR") return;
    $("nrb").innerHTML = "<p>For the official daily buy/sell rates published by the central bank of Nepal, see the Nepal Rastra Bank forex page.</p>";
  }

  /* ---------- Other providers ---------- */
  function providerCard(p, note) {
    var payouts = (p.payouts && p.payouts[state.dest]) || [];
    var speed = (p.speed && p.speed[state.dest]) || "";
    return '<article class="provider">' +
      '<div class="provider-top">' + avatarPill(p.name) + "<h3>" + esc(p.name) + "</h3></div>" +
      (note ? '<p class="no-quote-note">' + esc(note) + "</p>" : "") +
      '<div class="chips">' + payouts.map(function (x) { return '<span class="chip">' + esc(x) + "</span>"; }).join("") + "</div>" +
      (speed ? '<p class="speed"><span>Typical speed:</span> ' + esc(speed) + "</p>" : "") +
      (p.alias === "taptap-send" ?
        '<p class="provider-detail"><strong>Fee transparency:</strong> The exact transfer fee and exchange rate are shown in the TapTap Send app before confirmation. An exchange-rate margin may apply.</p>' +
        '<p class="provider-detail provider-feed-note">Not included in the SendRate automated live-quote feed; compare its final in-app quote before choosing.</p>' : "") +
      '<a class="btn btn-primary" href="' + esc(p.url) + '" target="_blank" rel="noopener noreferrer sponsored">' +
        (note ? "Check rate with " + esc(p.name) + " →" : "Check rate on " + esc(p.name) + " →") + "</a>" +
      (p.detailsUrl ? '<a class="provider-details-link" href="' + esc(p.detailsUrl) + '" target="_blank" rel="noopener noreferrer">Nepal payout methods and fees ↗</a>' : "") +
      "</article>";
  }

  var METHOD_CHOICES = [["bank", "Bank transfer"], ["wallet", "Mobile wallet"], ["cash", "Cash pickup"], ["upi", "UPI"]];
  function cardMethods(card) {
    return Array.prototype.map.call(card.querySelectorAll(".chip"), function (c) { return c.textContent; }).join(" ").toLowerCase();
  }
  function applyMethod() {
    var box = $("providers");
    Array.prototype.forEach.call(box.children, function (card) {
      card.hidden = !!methodFilter && cardMethods(card).indexOf(methodFilter) === -1;
    });
  }

  /* Builds #method-filter from the payout chips on the provider cards actually rendered for
     this corridor. An option appears only if it matches at least one card and not every card,
     so no choice can empty the list. UPI is never offered for Nepal. If the cards cannot be
     narrowed (0-1 cards, or every card lists the same methods), the control is hidden. */
  function syncMethodFilter() {
    var sel = $("method-filter"), box = $("providers");
    if (!sel || !box) return;
    var label = sel.closest("label") || sel;
    var section = box.closest("section");
    var cards = Array.prototype.slice.call(box.children).filter(function (c) { return c.classList.contains("provider"); });
    var sets = cards.map(cardMethods);
    var distinct = {};
    sets.forEach(function (m) { distinct[m] = 1; });
    var opts = [];
    if (!(section && section.hidden) && cards.length >= 2 && Object.keys(distinct).length >= 2) {
      opts = METHOD_CHOICES.filter(function (c) {
        if (c[0] === "upi" && state.dest === "NPR") return false;
        var n = sets.filter(function (m) { return m.indexOf(c[0]) !== -1; }).length;
        return n > 0 && n < cards.length;
      });
    }
    sel.innerHTML = '<option value="">All</option>' +
      opts.map(function (c) { return '<option value="' + c[0] + '">' + c[1] + "</option>"; }).join("");
    if (!opts.length || !opts.some(function (c) { return c[0] === methodFilter; })) methodFilter = "";
    sel.value = methodFilter;
    label.hidden = !opts.length;
    applyMethod();
  }

  function renderProviders() {
    var box = $("providers");
    if (!box) return;
    var section = box.closest("section");
    var configured = CFG.providers.filter(function (p) {
      return p.destinations.indexOf(state.dest) !== -1 && !excluded(p.alias);
    });
    var data = currentQuotes();
    var liveAliases = null;
    if (data && !data.error && !data.noFeed) {
      var live = normalizeProviders(data.providers, currentSendCountry(data)).filter(function (p) { return p.type === "moneyTransferProvider"; });
      if (live.length) liveAliases = live.map(function (p) { return p.alias; });
    }
    if (liveAliases) {
      var others = configured.filter(function (p) {
        if (liveAliases.indexOf(p.alias) !== -1) return false;
        if (p.alias === "taptap-send" && taptapInComparison()) return false;
        return true;
      });
      $("providers-title").textContent = "Other popular providers for this route";
      $("providers-note").textContent = "These providers are not in the live quote feed for " + state.source + " → " + state.dest + ". Check their rate directly on their website.";
      box.innerHTML = others.map(function (p) { return providerCard(p, "Live quote not in API feed — check rate directly"); }).join("");
      section.hidden = others.length === 0;
    } else {
      $("providers-title").textContent = "Provider directory — " + destInfo().country;
      $("providers-note").textContent = "Live provider quotes are not shown for this selection. Payout options and speeds are general notes and can change; the provider's checkout shows the exact rate, fee and amount received.";
      var directory = configured.filter(function (p) {
        return !(p.alias === "taptap-send" && taptapInComparison());
      });
      box.innerHTML = directory.map(function (p) { return providerCard(p, ""); }).join("");
      if (!directory.length) section.hidden = true;
      section.hidden = false;
    }
    syncMethodFilter();
  }

  /* ---------- Telegram ---------- */
  function renderTelegram() {
    var t = CFG.telegram || {};
    var box = $("tg-buttons");
    if (!box) return;
    var section = box.closest ? box.closest(".cta") : null;
    var items = [
      ["Open SendRate Alert Bot", t.bot, true],
      ["🇳🇵 Nepal daily alerts channel", t.nepalChannel, false],
      ["🇮🇳 India daily alerts channel", t.indiaChannel, false]
    ];
    var live = !!t.ready && items.some(function (it) { return !!it[1]; });
    if (section) section.classList.toggle("is-upcoming", !live);
    var badge = $("tg-upcoming");
    if (badge) badge.hidden = live;
    var copy = $("tg-copy");
    if (!live) {
      /* Upcoming state: no disabled-looking buttons; a clean "launching next" note instead. */
      if (copy) copy.textContent = "Free Nepal & India Telegram rate alerts are launching next: set a target like “alert me when 1 USD reaches Rs 150” and get a Telegram message when the indicative reference rate reaches it, or follow the daily morning summary.";
      box.innerHTML = '<div class="upcoming-note"><span class="upcoming-kicker">Launching next</span>' +
        "<p>Free for Nepal &amp; India. No sign-up needed yet — the live comparison above works today.</p></div>";
      return;
    }
    if (copy && copy.getAttribute("data-live-copy")) copy.textContent = copy.getAttribute("data-live-copy");
    box.innerHTML = items.map(function (it) {
      var cls = "btn " + (it[2] ? "btn-light" : "btn-outline-light");
      if (!it[1]) return "";
      return '<a class="' + cls + '" href="' + esc(it[1]) + '" target="_blank" rel="noopener noreferrer">' + it[0] + "</a>";
    }).join("");
  }

  /* ---------- Orchestration ---------- */
  function renderAll() {
    renderOriginControls();
    renderBest();
    renderContext();
    renderTable();
    renderNrb();
    renderCompare();
    renderProviders();
  }

  function refreshHistory(force) {
    var latest = latestFor(state.source, state.dest);
    if (!latest) { renderContext(); return Promise.resolve(); }
    if (latest.error) { renderContext(); return Promise.resolve(); }
    var key = histKey();
    if (state.history[key] && !force) { renderContext(); return Promise.resolve(); }
    if (force) delete state.history[key];
    renderContext();
    var seq = ++state.histSeq;
    return loadHistory(state.source, state.dest, state.range, latest.date).then(function () {
      if (seq !== state.histSeq) return;
      renderContext();
    });
  }

  /* Reference rates are loaded per destination: only the active destination's 21 corridors
     are requested on page load (21 requests instead of 42). The other destination is loaded
     the first time the user switches to it. Frankfurter v2 cannot batch several base
     currencies in one call, and inverting a base=NPR batch drifts from the direct rates
     (verified 26 Dec 2026), so each corridor keeps its own exact direct request. */
  function loadDestRates(dest) {
    state.ratesLoaded[dest] = true;
    var jobs = CFG.sources.map(function (src) { return loadLatestPair(src, dest); });
    return Promise.all(jobs).then(function () {
      if (state.dest !== dest) return null; // user switched away meanwhile
      renderBest();
      renderTable();
      // Quotes can arrive before the reference rate; fill in cost-vs-market lines now
      // without rebuilding the list (keeps filters, compare ticks and open details).
      fillCostLines();
      return refreshHistory();
    });
  }

  function refreshAll() {
    state.latest = {};
    state.history = {};
    state.quotes = {};
    state.ratesLoaded = {};
    renderAll();
    loadQuotes();
    return loadDestRates(state.dest);
  }

  function updateUrl() {
    try {
      var isHome = document.body.getAttribute("data-page") === "home";
      var params = new URLSearchParams();
      if (!isHome) {
        // corridor pages keep their own clean URL
        return;
      }
      if (state.dest === "INR") params.set("to", "INR");
      if (state.source !== "USD") params.set("from", state.source);
      if (amountOk()) params.set("amount", String(state.amount));
      var qs = params.toString();
      history.replaceState(null, "", qs ? "?" + qs : location.pathname);
    } catch (e) {}
  }

  function setDest(dest, skipRates) {
    if (!CFG.destinations[dest]) return;
    if (dest !== state.dest) { methodFilter = ""; speedMax = 0; } // stale filters must not hide results
    state.dest = dest;
    ["NPR", "INR"].forEach(function (d) {
      var b = $("tab-" + d);
      if (!b) return;
      b.classList.toggle("active", d === dest);
      b.setAttribute("aria-selected", d === dest ? "true" : "false");
    });
    updateUrl();
    renderAll();
    loadQuotes();
    if (skipRates) { /* initial call from init() */ }
    else if (!state.ratesLoaded[dest]) loadDestRates(dest); // lazy-load the other destination on first switch
    else refreshHistory();
  }

  function setSource(src) {
    if (CFG.sources.indexOf(src) === -1) return;
    if (src !== state.source) { methodFilter = ""; speedMax = 0; }
    // If the current amount is a quick preset of the previous currency, move to the same
    // preset slot of the new currency (e.g. 1,000 USD -> 100,000 JPY), so amounts stay realistic.
    if (src !== state.source && amountOk()) {
      var prev = presetsFor(state.source), next = presetsFor(src);
      if (prev !== next) {
        for (var i = 1; i < prev.length; i++) {
          if (Math.abs(prev[i] - state.amount) < 1e-9 && next[i] !== state.amount) {
            state.amount = next[i];
            var inp = $("amount");
            if (inp) inp.value = String(state.amount);
            break;
          }
        }
      }
    }
    state.source = src;
    updateUrl();
    renderAll();
    refreshHistory();
    loadQuotes();
  }

  /* Quick-amount presets sized to each currency's typical transfer value. */
  var DEFAULT_PRESETS = [1, 100, 500, 1000, 2500];
  var PRESETS = {
    KWD: [1, 50, 100, 300, 500],
    OMR: [1, 50, 100, 300, 500],
    BHD: [1, 50, 100, 300, 500],
    JPY: [1, 10000, 50000, 100000, 250000],
    KRW: [1, 100000, 500000, 1000000, 2500000]
  };
  function presetsFor(cur) { return PRESETS[cur] || DEFAULT_PRESETS; }

  function presetLabel(n) {
    var sym = originInfo(state.source).symbol;
    var num = n.toLocaleString("en-US");
    return sym ? sym + num : num + " " + state.source;
  }

  function syncPresets() {
    var pills = document.querySelectorAll("#amount-presets .amount-pill");
    var vals = presetsFor(state.source);
    for (var i = 0; i < pills.length; i++) {
      var b = pills[i];
      if (i > 0 && i < vals.length) b.setAttribute("data-amount", String(vals[i]));
      var n = Number(b.getAttribute("data-amount"));
      b.textContent = presetLabel(n);
      var on = amountOk() && Math.abs(state.amount - n) < 1e-9;
      b.classList.toggle("active", on);
      b.setAttribute("aria-pressed", on ? "true" : "false");
    }
  }

  function retry(kind) {
    if (kind === "quotes") {
      delete state.quotes[quoteKey()];
      delete state.quotes[state.source + "-" + state.dest + "-" + RATE_BASIS];
      loadQuotes();
    } else if (kind === "history") {
      refreshHistory(true);
    } else {
      // Retry reference rates for the active destination only (the other destination,
      // if it was loaded, is reloaded too so its cached/failed rows are refreshed).
      var other = ["NPR", "INR"].filter(function (d) { return d !== state.dest && state.ratesLoaded[d]; });
      state.history = {};
      loadDestRates(state.dest);
      other.forEach(function (d) {
        CFG.sources.forEach(function (src) { loadLatestPair(src, d); });
      });
    }
  }

  /* GitHub Pages cannot send frame-ancestors / X-Frame-Options, so refuse to run inside a frame.
     Best effort only: see "Remaining risks" in SECURITY.md. */
  function blockFraming() {
    if (window.top === window.self) return false;
    var a = document.createElement("a");
    a.href = window.location.href;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    a.textContent = "Open SendRate in its own tab";
    document.body.textContent = "";
    document.body.appendChild(a);
    return true;
  }

  function init() {
    if (blockFraming() || !CFG || !$("amount")) return;
    if ($("nrb-link") && CFG.nrbPage) $("nrb-link").href = CFG.nrbPage;

    var body = document.body;
    var defFrom = (body.getAttribute("data-default-from") || "").toUpperCase();
    var defTo = (body.getAttribute("data-default-to") || "").toUpperCase();
    if (defFrom && CFG.sources.indexOf(defFrom) !== -1) state.source = defFrom;
    if (defTo && CFG.destinations[defTo]) state.dest = defTo;
    var params = new URLSearchParams(location.search);
    var qTo = (params.get("to") || "").toUpperCase();
    var qFrom = (params.get("from") || "").toUpperCase();
    if (qTo && CFG.destinations[qTo]) state.dest = qTo;
    if (qFrom && CFG.sources.indexOf(qFrom) !== -1) state.source = qFrom;
    var qAmt = Number(params.get("amount"));
    if (qAmt > 0 && qAmt <= MAX_AMOUNT && $("amount")) {
      state.amount = qAmt;
      $("amount").value = String(qAmt);
    }
    // Deep link to a currency with its own preset scale (e.g. ?from=JPY): start from its standard preset.
    if (!qAmt && presetsFor(state.source) !== DEFAULT_PRESETS && state.amount === DEFAULT_PRESETS[3]) {
      state.amount = presetsFor(state.source)[3];
      if ($("amount")) $("amount").value = String(state.amount);
    }

    ["NPR", "INR"].forEach(function (d) {
      var b = $("tab-" + d);
      if (b) b.addEventListener("click", function () { setDest(d); });
    });
    $("origin-row").addEventListener("click", function (e) {
      var b = e.target.closest("[data-origin]");
      if (b) setSource(b.getAttribute("data-origin"));
    });
    $("origin-row").addEventListener("change", function (e) {
      if (e.target && e.target.id === "more-origins" && e.target.value) setSource(e.target.value);
    });

    var amountTimer = null;
    bindCompareTools();
    if ($("need")) {
      $("need").addEventListener("input", estimateNeeded);
      $("need-use").addEventListener("click", function () {
        $("amount").value = this.getAttribute("data-value");
        $("need").value = "";
        $("amount").dispatchEvent(new Event("input", { bubbles: true }));
      });
    }
    var method = $("method-filter");
    if (method) method.addEventListener("change", function () { methodFilter = method.value; applyMethod(); });
    $("amount").addEventListener("input", function (e) {
      var v = parseFloat(e.target.value);
      state.amount = isFinite(v) ? v : NaN;
      state.quoteSeq++;
      updateUrl();
      renderBest();
      if (amountOk() && !state.quotes[quoteKey()]) renderCompare(true);
      else renderCompare();
      renderProviders();
      clearTimeout(amountTimer);
      amountTimer = setTimeout(function () { loadQuotes(); }, 400);
    });
    $("amount-presets").addEventListener("click", function (e) {
      var b = e.target.closest("[data-amount]");
      if (!b) return;
      var n = Number(b.getAttribute("data-amount"));
      $("amount").value = String(n);
      state.amount = n;
      clearTimeout(amountTimer);
      syncPresets();
      loadQuotes();
      renderBest();
    });
    document.addEventListener("change", function (e) {
      if (!e.target || e.target.id !== "send-from-select") return;
      var cc = String(e.target.value || "").toUpperCase();
      if (!/^[A-Z]{2}$/.test(cc)) return;
      state.sendFrom[sendFromKey()] = cc;
      renderCompare();
      renderProviders();
      renderBest();
    });
    $("include-banks").addEventListener("change", function (e) {
      state.includeBanks = !!e.target.checked;
      renderCompare();
      renderBest();
    });
    $("range-tabs").addEventListener("click", function (e) {
      var b = e.target.closest("[data-range]");
      if (!b) return;
      state.range = Number(b.getAttribute("data-range"));
      refreshHistory();
    });
    $("rates-body").addEventListener("click", function (e) {
      var b = e.target.closest("[data-pick]");
      if (!b) return;
      setSource(b.getAttribute("data-pick"));
      $("calculator").scrollIntoView({ behavior: "smooth", block: "start" });
    });
    document.addEventListener("click", function (e) {
      var b = e.target.closest("[data-retry]");
      if (b) retry(b.getAttribute("data-retry"));
    });
    var cr = $("compare-retry");
    if (cr) cr.addEventListener("click", function () { retry("quotes"); });

    setDest(state.dest, true); // UI + quotes only; refreshAll below loads the reference rates once
    renderTelegram();
    refreshAll();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
