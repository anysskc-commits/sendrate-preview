/*
 * SendRate Global — Modular Multi-Provider Quote Engine & Adapter Registry.
 *
 * Architecture:
 *   - Adapter Registry: modular per-provider / aggregator adapters, each declaring
 *     id, name, kind, supports(corridor), fetchQuotes(corridor, amount, opts).
 *   - Parallel execution via Promise.allSettled — one failing provider never breaks comparison.
 *   - Per-request AbortController timeout (8s), bounded retry (max 1 retry with backoff on
 *     network/5xx only), strict currency-code & numeric payload validation, TTL caching with
 *     explicit stale labeling, and lightweight in-memory monitoring log.
 *   - Strict separation: actual provider quotes (kind: "live-quote") are never mixed with
 *     indicative market reference rates (referenceRates).
 *   - Honest status taxonomy per provider:
 *       "ok" | "unsupported-corridor" | "temporarily-unavailable" | "api-error" | "requires-partnership"
 */
(function (root) {
  "use strict";

  var CFG = (root && root.SENDRATE_CONFIG) || {};
  function getProviderDb() {
    if (root && root.SENDRATE_PROVIDERS_DB) return root.SENDRATE_PROVIDERS_DB;
    if (typeof require === "function") {
      try { return require("./providers-db.js"); } catch (e) {}
    }
    return { schemaVersion: 1, providers: [] };
  }
  function getCapableProviders(corridor) {
    var db = getProviderDb();
    var list = (db && Array.isArray(db.providers)) ? db.providers : [];
    if (!corridor || !corridor.sendCountry || !corridor.receiveCountry) return [];
    var key = normCountry(corridor.sendCountry) + "->" + normCountry(corridor.receiveCountry)
      + ":" + normCur(corridor.sourceCurrency) + "->" + normCur(corridor.targetCurrency);
    return list.filter(function (p) {
      return p && p.verificationStatus === "verified-live"
        && Array.isArray(p.verifiedCorridors)
        && p.verifiedCorridors.indexOf(key) !== -1;
    });
  }
  var CACHE_PREFIX = "sr:qe:v3:";
  var DEFAULT_TIMEOUT_MS = 8000;
  var MAX_RETRIES = 1;
  var MAX_LOG_ENTRIES = 50;
  var memCache = {};
  var runLog = [];

  var BOC_SUPPORTED = {
    AUD: 1, BRL: 1, CAD: 1, CHF: 1, CNY: 1, EUR: 1, GBP: 1, HKD: 1,
    IDR: 1, INR: 1, JPY: 1, KRW: 1, MXN: 1, NOK: 1, NZD: 1, PEN: 1,
    SAR: 1, SEK: 1, SGD: 1, TRY: 1, TWD: 1, USD: 1, ZAR: 1
  };

  // Providers tracked via Wise Comparison API v4 (live quotes returned wherever Wise tracks the corridor).
  var WISE_TRACKED_PROVIDERS = [
    { id: "wise", name: "Wise" },
    { id: "remitly", name: "Remitly" },
    { id: "western-union", name: "Western Union" },
    { id: "world-remit", name: "WorldRemit" },
    { id: "xoom", name: "Xoom" },
    { id: "skrill", name: "Skrill" },
    { id: "ofx", name: "OFX" },
    { id: "paypal", name: "PayPal" }
  ];

  // Providers that require commercial partnerships / API credentials (no open keyless CORS API).
  var PARTNER_ONLY_PROVIDERS = [
    {
      id: "taptap-send",
      name: "Taptap Send",
      reason: "Partner-only — public endpoint requires app credentials (no open quote API).",
      userMessage: "Partner-only — not yet integrated"
    },
    {
      id: "moneygram",
      name: "MoneyGram",
      reason: "Partner-only — requires MoneyGram commercial Partner API credentials.",
      userMessage: "Partner-only — not yet integrated"
    },
    {
      id: "ria",
      name: "Ria Money Transfer",
      reason: "Partner-only — requires Ria commercial Partner API credentials.",
      userMessage: "Partner-only — not yet integrated"
    },
    {
      id: "xe",
      name: "Xe",
      reason: "Partner-only — Xe API requires commercial Authorization credentials.",
      userMessage: "Partner-only — not yet integrated"
    }
  ];

  function nowIso() {
    return new Date().toISOString();
  }

  function validateCurrencyCode(code) {
    return typeof code === "string" && /^[A-Z]{3}$/.test(code.trim().toUpperCase());
  }

  function normCur(code) {
    return typeof code === "string" ? code.trim().toUpperCase() : "";
  }

  function normCountry(code) {
    return typeof code === "string" && /^[A-Za-z]{2}$/.test(code.trim()) ? code.trim().toUpperCase() : "";
  }

  function numericValue(n) {
    return typeof n === "number" || (typeof n === "string" && /^\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(n.trim()));
  }

  function isFinitePositive(n) {
    if (!numericValue(n)) return false;
    var v = Number(n);
    return typeof v === "number" && isFinite(v) && v > 0;
  }

  function isFiniteNonNeg(n) {
    if (!numericValue(n)) return false;
    var v = Number(n);
    return typeof v === "number" && isFinite(v) && v >= 0;
  }

  function safeUrl(u) {
    if (!u || typeof u !== "string") return "";
    try {
      var p = new URL(u);
      return p.protocol === "https:" ? p.href : "";
    } catch (e) {
      return "";
    }
  }

  function providerUrl(alias) {
    var links = ((root && root.SENDRATE_CONFIG) || CFG).providerLinks || {};
    return safeUrl(links[String(alias || "").toLowerCase()] || "");
  }

  function parseIsoDurationMinutes(v) {
    var m = /^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:([\d.]+)S)?)?$/.exec(v || "");
    if (!m) return null;
    var d = +(m[1] || 0), h = +(m[2] || 0), min = +(m[3] || 0), sec = +(m[4] || 0);
    if (!d && !h && !min && !sec && String(v).indexOf("0") === -1) return null;
    return Math.round((d * 1440 + h * 60 + min + sec / 60) * 100) / 100;
  }

  function formatDelivery(mins) {
    if (mins === null || mins === undefined) return "Not disclosed";
    if (mins < 1) return "Under 1 min";
    if (mins < 60) return Math.round(mins) + " min";
    if (mins < 2880) return Math.round(mins / 60) + " h";
    return Math.round(mins / 1440) + " days";
  }

  function recalculatePayout(sendAmount, fee, rate) {
    var net = Math.max(0, Number(sendAmount) - Math.max(0, Number(fee)));
    return Math.round(net * Number(rate) * 100) / 100;
  }

  function recordLog(entry) {
    runLog.push(entry);
    if (runLog.length > MAX_LOG_ENTRIES) runLog.shift();
    if (typeof console !== "undefined" && typeof console.debug === "function") {
      try {
        console.debug("[SendRateEngine]", entry.corridor, entry.adapterId, entry.status, "quotes=" + entry.quoteCount, entry.latencyMs + "ms");
      } catch (e) {}
    }
  }

  function getLog() {
    return runLog.slice();
  }

  function hasLocalStorage() {
    try {
      return typeof localStorage !== "undefined" && localStorage !== null;
    } catch (e) {
      return false;
    }
  }

  function cacheGet(key, allowStale) {
    var entry = memCache[key];
    if (!entry && hasLocalStorage()) {
      try {
        var raw = localStorage.getItem(CACHE_PREFIX + key);
        if (raw) entry = JSON.parse(raw);
      } catch (e) {}
    }
    if (!entry || !entry.at) return null;
    var age = Date.now() - entry.at;
    if (age <= entry.ttl) return { value: entry.value, at: entry.at, stale: false };
    if (allowStale) return { value: entry.value, at: entry.at, stale: true };
    return null;
  }

  function cacheSet(key, value, ttlMs) {
    var rec = { value: value, at: Date.now(), ttl: ttlMs };
    memCache[key] = rec;
    if (hasLocalStorage()) {
      try {
        localStorage.setItem(CACHE_PREFIX + key, JSON.stringify(rec));
      } catch (e) {}
    }
  }

  function clearCache() {
    memCache = {};
    if (hasLocalStorage()) {
      try {
        Object.keys(localStorage).forEach(function (k) {
          if (k.indexOf(CACHE_PREFIX) === 0) localStorage.removeItem(k);
        });
      } catch (e) {}
    }
  }

  function getFetchFn(opts) {
    if (opts && typeof opts.fetchFn === "function") return opts.fetchFn;
    if (typeof fetch === "function") return fetch;
    return null;
  }

  function fetchJsonWithRetry(url, opts) {
    var o = opts || {};
    var maxRetries = typeof o.retries === "number" ? o.retries : MAX_RETRIES;
    var timeout = typeof o.timeoutMs === "number" ? o.timeoutMs : DEFAULT_TIMEOUT_MS;
    var backoffMs = typeof o.backoffMs === "number" ? o.backoffMs : 350;
    var f = getFetchFn(o);
    if (!f) return Promise.reject(new Error("Fetch API unavailable"));

    function attempt(n) {
      var ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
      var abortedByTimeout = false;
      var timer = ctrl ? setTimeout(function () {
        abortedByTimeout = true;
        ctrl.abort();
      }, timeout) : null;

      var p;
      try {
        p = f(url, ctrl ? { signal: ctrl.signal } : undefined);
      } catch (syncErr) {
        if (timer) clearTimeout(timer);
        return Promise.reject(syncErr);
      }

      return Promise.resolve(p).then(function (r) {
        if (timer) clearTimeout(timer);
        if (!r || !r.ok) {
          var status = r && typeof r.status === "number" ? r.status : 0;
          var err = new Error("HTTP " + (status || "error"));
          err.status = status;
          throw err;
        }
        return r.json();
      }).catch(function (err) {
        if (timer) clearTimeout(timer);
        if (abortedByTimeout || (err && err.name === "AbortError")) {
          var tErr = new Error("Request timed out after " + timeout + "ms");
          tErr.code = "TIMEOUT";
          err = tErr;
        }
        var st = err && err.status;
        // Retry only on network errors, timeouts, or 5xx — never on 4xx or 429.
        var retryable = !st || st >= 500;
        if (n < maxRetries && retryable) {
          return new Promise(function (resolve) {
            setTimeout(resolve, backoffMs * Math.pow(2, n));
          }).then(function () { return attempt(n + 1); });
        }
        throw err;
      });
    }
    return attempt(0);
  }

  function classifyErrorStatus(err) {
    if (!err) return "temporarily-unavailable";
    if (err.code === "TIMEOUT" || err.status === 429 || (err.status >= 500 && err.status < 600) || !err.status) {
      return "temporarily-unavailable";
    }
    return "api-error";
  }

  function markCached(items, cachedAtIso, ttlSec, isStale) {
    return (items || []).map(function (item) {
      var copy = Object.assign({}, item);
      copy.freshness = isStale ? "stale" : "cached";
      copy.isStale = !!isStale;
      copy.cachedAt = cachedAtIso;
      copy.cacheTtlSeconds = ttlSec;
      return copy;
    });
  }

  var PAYOUT_LABELS = {
    bank_deposit: "Bank deposit",
    cash_pickup: "Cash pickup",
    mobile_wallet: "Mobile wallet",
    home_delivery: "Home delivery",
    card: "Card",
    other: "Other disclosed method"
  };
  var PAYOUT_ALIASES = {
    bank_deposit: "bank_deposit", bank_transfer: "bank_deposit", bank_account: "bank_deposit",
    bank_wire: "bank_deposit", wire_transfer: "bank_deposit", account_deposit: "bank_deposit",
    cash_pickup: "cash_pickup", cash_collection: "cash_pickup", will_call: "cash_pickup",
    mobile_wallet: "mobile_wallet", mobile_money: "mobile_wallet", e_wallet: "mobile_wallet",
    ewallet: "mobile_wallet", digital_wallet: "mobile_wallet", wallet: "mobile_wallet",
    home_delivery: "home_delivery", door_delivery: "home_delivery", cash_delivery: "home_delivery",
    card: "card", debit_card: "card", credit_card: "card", card_deposit: "card", card_payout: "card", other: "other"
  };
  var PAYMENT_LABELS = {
    bank: "Bank transfer", bank_transfer: "Bank transfer", bank_account: "Bank transfer",
    debit_card: "Debit card", credit_card: "Credit card", card: "Card",
    balance: "Account balance", cash: "Cash", mobile_wallet: "Mobile wallet", apple_pay: "Apple Pay", google_pay: "Google Pay"
  };

  function methodKey(v) {
    if (typeof v !== "string") return "";
    return v.trim().replace(/([a-z])([A-Z])/g, "$1_$2").toLowerCase().replace(/[\s-]+/g, "_");
  }
  function hasOwn(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function normalizePayoutMethod(v) {
    var k = methodKey(v);
    return k && hasOwn(PAYOUT_ALIASES, k) ? PAYOUT_ALIASES[k] : null;
  }
  function payoutList(v) {
    var out = [];
    (Array.isArray(v) ? v : [v]).forEach(function (x) {
      var n = normalizePayoutMethod(x);
      if (n && out.indexOf(n) === -1) out.push(n);
    });
    return out;
  }
  function payoutLabel(v) {
    var list = payoutList(v);
    return list.length ? list.map(function (x) { return PAYOUT_LABELS[x]; }).join(", ") : "Not disclosed";
  }
  function normalizePaymentMethod(v) {
    var k = methodKey(v);
    if (!k || !hasOwn(PAYMENT_LABELS, k)) return null;
    return k === "bank_transfer" || k === "bank_account" ? "bank" : k;
  }
  function paymentLabel(v) {
    var k = normalizePaymentMethod(v);
    return k ? PAYMENT_LABELS[k] : "Not disclosed";
  }
  var UPSTREAM_PAYOUT_FIELDS = ["payOutMethod", "payoutMethod", "payOutMethods", "payoutMethods", "deliveryMethod", "deliveryMethods"];
  var UPSTREAM_PAYMENT_FIELDS = ["payInMethod", "paymentMethod"];

  function copyMethodValue(v) {
    if (typeof v === "string") return v.length <= 80 ? v : null;
    if (Array.isArray(v)) return v.filter(function (x) { return typeof x === "string" && x.length <= 80; }).slice(0, 10);
    return null;
  }
  // Only quote-level metadata describes this particular quote. Never infer from provider or bank type.
  function extractQuoteMethods(x) {
    var upstream = {}, payouts = [], payment = null;
    UPSTREAM_PAYOUT_FIELDS.forEach(function (f) {
      if (x && hasOwn(x, f)) {
        var v = copyMethodValue(x[f]);
        upstream[f] = v;
        payoutList(v).forEach(function (m) { if (payouts.indexOf(m) === -1) payouts.push(m); });
      }
    });
    UPSTREAM_PAYMENT_FIELDS.forEach(function (f) {
      if (x && hasOwn(x, f)) {
        var v = copyMethodValue(x[f]);
        upstream[f] = v;
        if (!payment) payment = normalizePaymentMethod(v);
      }
    });
    return { payoutMethods: payouts, paymentMethod: payment, upstreamMethodFields: upstream };
  }

  function verifiedProviderUrl(alias, candidate) {
    var links = ((root && root.SENDRATE_CONFIG) || CFG).providerLinks || {};
    var key = String(alias || "").toLowerCase();
    var base = hasOwn(links, key) ? safeUrl(links[key]) : "";
    if (!base) return "";
    try {
      var trusted = new URL(base);
      var p = new URL(candidate || base);
      if (trusted.username || trusted.password || p.username || p.password) return "";
      if (p.protocol !== "https:" || p.port !== trusted.port) return "";
      var strip = function (h) { return h.toLowerCase().replace(/^www\./, ""); };
      if (strip(p.hostname) !== strip(trusted.hostname)) return "";
      return p.href;
    } catch (e) { return ""; }
  }

  function quotePayouts(q) {
    if (!q) return [];
    var list = payoutList(q.payoutMethods);
    if (!list.length) list = payoutList(q.payoutMethod);
    return list;
  }
  function filterPayouts(list, method) {
    if (!method || method === "all") return (list || []).slice();
    var m = normalizePayoutMethod(method);
    if (!m) return [];
    return (list || []).filter(function (q) { return quotePayouts(q).indexOf(m) !== -1; });
  }
  function availablePayouts(list) {
    var present = {};
    (list || []).forEach(function (q) { quotePayouts(q).forEach(function (m) { present[m] = 1; }); });
    return Object.keys(PAYOUT_LABELS).filter(function (k) { return present[k]; });
  }

  // Final gate shared by live, cached and optional server responses.
  function isVerifiedQuote(q, req) {
    if (!q || typeof q !== "object" || !req) return false;
    var alias = String(q.providerId || q.alias || "").toLowerCase();
    if (!alias || !(q.provider || q.name)) return false;
    if (q.kind && q.kind !== "live-quote") return false;
    if (["indicative_market_reference", "official_bank_published_rate"].indexOf(q.dataType) !== -1) return false;
    if (q.institutionType === "central_bank") return false;
    if (["requires-partnership", "unavailable", "api-error"].indexOf(q.status) !== -1) return false;
    if (q.freshness && ["live", "cached", "stale"].indexOf(q.freshness) === -1) return false;
    // TapTap Send has no authorized feed connected to SendRate.
    if (alias === "taptap-send" || alias === "taptapsend") return false;
    var c = q.corridor;
    if (!c || normCountry(c.sendCountry) !== normCountry(req.sendCountry)
      || normCountry(c.receiveCountry) !== normCountry(req.receiveCountry)
      || normCur(c.sourceCurrency) !== normCur(req.sourceCurrency)
      || normCur(c.targetCurrency) !== normCur(req.targetCurrency)) return false;
    if (!isFinitePositive(q.rate != null ? q.rate : q.exchangeRate)
      || !isFiniteNonNeg(q.fee != null ? q.fee : q.transferFee)
      || !isFinitePositive(q.recipientGets)) return false;
    if (q.feeCurrency && normCur(q.feeCurrency) !== normCur(req.sourceCurrency)) return false;
    if (q.sendAmount != null && Number(q.sendAmount) !== Number(req.sendAmount)) return false;
    var rate = Number(q.rate != null ? q.rate : q.exchangeRate);
    var fee = Number(q.fee != null ? q.fee : q.transferFee);
    var amount = Number(req.sendAmount);
    if (!(amount > 0) || fee >= amount) return false;
    var expected = (amount - fee) * rate;
    // Allow provider rounding, but reject payouts inconsistent with the stated fee and rate.
    var tolerance = Math.max(1, rate, expected * 0.01);
    return Math.abs(Number(q.recipientGets) - expected) <= tolerance;
  }

  function rankQuotes(list) {
    return (list || []).slice().sort(function (a, b) {
      var as = a.freshness === "stale" || a.isStale ? 1 : 0;
      var bs = b.freshness === "stale" || b.isStale ? 1 : 0;
      return as - bs || b.recipientGets - a.recipientGets;
    });
  }

  function normalizeQuote(raw) {
    if (!raw || typeof raw !== "object") return null;
    if (!isFinitePositive(raw.rate) || !isFinitePositive(raw.recipientGets) || !isFiniteNonNeg(raw.fee)) {
      return null;
    }
    if (!validateCurrencyCode(raw.sourceCurrency) || !validateCurrencyCode(raw.targetCurrency)) {
      return null;
    }
    var sendAmt = Number(raw.totalPaid);
    if (!isFinitePositive(sendAmt)) return null;
    var rate = Number(raw.rate);
    var fee = Number(raw.fee);
    var recv = Math.round(Number(raw.recipientGets) * 100) / 100;
    var recalc = recalculatePayout(sendAmt, fee, rate);
    var isBank = raw.institutionType === "bank";
    var alias = String(raw.providerId || "").toLowerCase();
    var name = String(raw.provider || alias).trim() || alias;
    var delEst = raw.deliveryEstimate || { label: "Not disclosed", minMinutes: null, maxMinutes: null, isoDuration: null };
    var quoteTime = raw.quotedAt || raw.quoteTimestamp;
    var quotedAt = typeof quoteTime === "string" && !isNaN(Date.parse(quoteTime)) ? quoteTime : null;
    var methods = payoutList(raw.payoutMethods);
    if (!methods.length) methods = payoutList(raw.payoutMethod);
    if (!alias) return null;
    var retrievedAt = raw.retrievedAt || nowIso();

    return {
      // Canonical normalized fields
      provider: name,
      providerId: alias,
      rate: rate,
      fee: fee,
      feeCurrency: normCur(raw.feeCurrency || raw.sourceCurrency),
      totalPaid: sendAmt,
      recipientGets: recv,
      deliveryMethod: payoutLabel(methods),
      payoutMethods: methods,
      upstreamMethodFields: raw.upstreamMethodFields && typeof raw.upstreamMethodFields === "object" ? raw.upstreamMethodFields : {},
      deliveryEstimate: delEst,
      quotedAt: quotedAt,
      source: raw.source || "Live provider feed",
      kind: "live-quote",

      // Legacy-compatible fields for existing SendRate UI & tests
      id: raw.id || ((raw.adapterId || "live") + ":" + alias),
      alias: alias,
      name: name,
      institutionType: isBank ? "bank" : "money_transfer",
      corridor: {
        sendCountry: normCountry(raw.sendCountry),
        receiveCountry: normCountry(raw.receiveCountry),
        sourceCurrency: normCur(raw.sourceCurrency),
        targetCurrency: normCur(raw.targetCurrency)
      },
      sendAmount: sendAmt,
      exchangeRate: rate,
      transferFee: fee,
      totalCost: sendAmt,
      amountConverted: Math.max(0, Math.round((sendAmt - fee) * 100) / 100),
      feeMode: "included_in_send",
      recalculatedRecipientGets: recalc,
      payoutMethod: methods.length ? methods[0] : null,
      paymentMethod: normalizePaymentMethod(raw.paymentMethod),
      dataType: isBank ? "bank_transfer_quote" : "live_provider_quote",
      freshness: raw.freshness || "live",
      isStale: !!raw.isStale,
      sourceUrl: raw.sourceUrl || "",
      officialUrl: verifiedProviderUrl(alias, raw.officialUrl || ""),
      retrievedAt: retrievedAt,
      quoteTimestamp: quotedAt,
      notes: raw.notes || "",
      logos: raw.logos || null
    };
  }

  /* ===================== Adapter Registry ===================== */
  var adapters = [];

  function registerAdapter(adapter) {
    if (!adapter || !adapter.id) throw new Error("Adapter requires an id");
    adapters = adapters.filter(function (a) { return a.id !== adapter.id; });
    adapters.push(adapter);
  }

  function getAdapters() {
    return adapters.slice();
  }

  // Adapter 1: Wise Comparison API v4 (live multi-provider & bank transfer quotes)
  var wiseAdapter = {
    id: "wise_comparison_v4",
    name: "Wise Comparison API v4",
    label: "Wise Comparison API v4",
    kind: "live-aggregator",
    category: "provider_aggregator",
    cacheTtlSeconds: 300,
    sourceUrl: function () {
      var c = (root && root.SENDRATE_CONFIG) || CFG;
      return c.comparisonApi || "https://api.wise.com/v4/comparisons";
    },
    cacheKey: function (corridor, amount) {
      return "wise:" + corridor.sendCountry + ":" + corridor.receiveCountry + ":" + corridor.sourceCurrency + ":" + corridor.targetCurrency + ":" + amount;
    },
    supports: function (corridor) {
      return !!(corridor
        && validateCurrencyCode(corridor.sourceCurrency)
        && validateCurrencyCode(corridor.targetCurrency)
        && corridor.sourceCurrency !== corridor.targetCurrency);
    },
    fetchQuotes: function (corridor, amount, opts) {
      var baseUrl = this.sourceUrl();
      var url = baseUrl + "?sourceCurrency=" + encodeURIComponent(corridor.sourceCurrency)
        + "&targetCurrency=" + encodeURIComponent(corridor.targetCurrency)
        + "&sendAmount=" + encodeURIComponent(amount)
        + (corridor.sendCountry ? "&sourceCountry=" + encodeURIComponent(corridor.sendCountry) : "")
        + (corridor.receiveCountry ? "&targetCountry=" + encodeURIComponent(corridor.receiveCountry) : "");
      var c = (root && root.SENDRATE_CONFIG) || CFG;
      var excluded = (c.excludedAliases || ["instarem"]).map(function (x) { return String(x).toLowerCase(); });

      return fetchJsonWithRetry(url, opts).then(function (data) {
        if (!data || typeof data !== "object") {
          var bad = new Error("Invalid Wise Comparison API response");
          bad.status = 502;
          throw bad;
        }
        // Validate currency alignment if present in payload
        if (data.sourceCurrency && normCur(data.sourceCurrency) !== corridor.sourceCurrency) {
          var scErr = new Error("Source currency mismatch in response");
          scErr.status = 422;
          throw scErr;
        }
        if (data.targetCurrency && normCur(data.targetCurrency) !== corridor.targetCurrency) {
          var tcErr = new Error("Target currency mismatch in response");
          tcErr.status = 422;
          throw tcErr;
        }

        function mismatch(message) {
          var e = new Error(message);
          e.status = 422;
          throw e;
        }
        ["sourceCountry", "targetCountry"].forEach(function (field, i) {
          var wanted = i === 0 ? corridor.sendCountry : corridor.receiveCountry;
          if (data[field] != null && (typeof data[field] !== "string" || normCountry(data[field]) !== wanted)) mismatch("Country mismatch in response");
        });
        if (data.amount != null && (!isFinitePositive(data.amount) || Math.abs(Number(data.amount) - amount) > 0.000001)) mismatch("Amount mismatch in response");
        if (data.amountType != null && data.amountType !== "SEND") mismatch("Unexpected amount type in response");
        if (!Array.isArray(data.providers)) mismatch("Invalid provider list in response");

        var quotes = [];
        var retrieved = nowIso();
        var providers = Array.isArray(data.providers) ? data.providers : [];
        var XOOM_SEND = ["US", "CA", "GB", "DE", "FR", "ES", "IT", "NL", "IE", "BE", "AT", "PT"];
        var OFX_SEND = ["US", "GB", "CA", "AU", "NZ", "SG", "HK", "DE", "FR", "ES", "IT", "NL", "IE"];

        providers.forEach(function (p) {
          if (!p || typeof p !== "object") return;
          var alias = typeof p.alias === "string" ? p.alias.toLowerCase() : "";
          if (!alias || excluded.indexOf(alias) !== -1) return;
          var name = typeof p.name === "string" && p.name.trim() ? p.name.trim() : alias;
          var rawQuotes = Array.isArray(p.quotes) ? p.quotes : [];
          var isBankProv = String(p.type || "").toLowerCase() === "bank";

          var ok = rawQuotes.filter(function (x) {
            if (!x || typeof x !== "object"
              || !isFinitePositive(x.receivedAmount)
              || !isFinitePositive(x.rate)
              || !isFiniteNonNeg(x.fee)) {
              return false;
            }
            if (Number(x.fee) >= amount) return false;
            if (x.sendAmount != null && (!isFinitePositive(x.sendAmount) || Math.abs(Number(x.sendAmount) - amount) > 0.000001)) return false;
            if (x.sourceCurrency != null && normCur(x.sourceCurrency) !== corridor.sourceCurrency) return false;
            if (x.targetCurrency != null && normCur(x.targetCurrency) !== corridor.targetCurrency) return false;
            var expectedPayout = (amount - Number(x.fee)) * Number(x.rate);
            if (Math.abs(Number(x.receivedAmount) - expectedPayout) > Math.max(1, Number(x.rate), expectedPayout * 0.01)) return false;
            if (x.sourceCountry != null && typeof x.sourceCountry !== "string") return false;
            if (x.targetCountry != null && typeof x.targetCountry !== "string") return false;
            var scVal = typeof x.sourceCountry === "string" && x.sourceCountry.trim() ? x.sourceCountry.trim().toUpperCase() : null;
            var tcVal = typeof x.targetCountry === "string" && x.targetCountry.trim() ? x.targetCountry.trim().toUpperCase() : null;
            if (scVal === corridor.sendCountry && tcVal === corridor.receiveCountry) return true;
            if (isBankProv && scVal === corridor.sendCountry && tcVal === null) return true;
            if (alias === "xoom" && scVal === null && tcVal === corridor.receiveCountry && XOOM_SEND.indexOf(corridor.sendCountry) !== -1) return true;
            if (alias === "ofx" && scVal === null && tcVal === null && OFX_SEND.indexOf(corridor.sendCountry) !== -1) return true;
            if (!isBankProv && scVal === null && tcVal === null && ["monese", "revolut", "paypal", "skrill"].indexOf(alias) !== -1) return true;
            return false;
          }).sort(function (a, b) { return Number(b.receivedAmount) - Number(a.receivedAmount); });

          if (!ok.length) return;
          // Keep the best quote for each distinctly disclosed payout method.
          var selected = [];
          var seenMethods = {};
          ok.forEach(function (x) {
            var key = extractQuoteMethods(x).payoutMethods.join(",");
            if (!hasOwn(seenMethods, key)) { seenMethods[key] = 1; selected.push(x); }
          });
          selected.forEach(function (best, index) {
          var upstreamMethods = extractQuoteMethods(best);
          var delivery = best.deliveryEstimation && typeof best.deliveryEstimation === "object" ? best.deliveryEstimation : null;
          var dur = delivery && delivery.providerGivesEstimate !== false ? delivery.duration : null;
          var isoMin = dur && typeof dur.min === "string" ? dur.min : null;
          var minM = parseIsoDurationMinutes(isoMin);
          var maxM = parseIsoDurationMinutes(dur && typeof dur.max === "string" ? dur.max : null);
          var collected = (typeof best.dateCollected === "string" && !isNaN(Date.parse(best.dateCollected))) ? best.dateCollected : null;

          var normalized = normalizeQuote({
            adapterId: "wise_v4",
            id: "wise_v4:" + alias + (index ? ":" + (upstreamMethods.payoutMethods.join("-") || "undisclosed") : ""),
            providerId: alias,
            provider: name,
            institutionType: isBankProv ? "bank" : "money_transfer",
            sendCountry: corridor.sendCountry,
            receiveCountry: corridor.receiveCountry,
            sourceCurrency: corridor.sourceCurrency,
            targetCurrency: corridor.targetCurrency,
            totalPaid: amount,
            rate: Number(best.rate),
            fee: Number(best.fee),
            feeCurrency: corridor.sourceCurrency,
            recipientGets: Number(best.receivedAmount),
            payoutMethod: upstreamMethods.payoutMethods[0] || null,
            payoutMethods: upstreamMethods.payoutMethods,
            upstreamMethodFields: upstreamMethods.upstreamMethodFields,
            deliveryEstimate: {
              label: formatDelivery(minM != null ? minM : maxM),
              minMinutes: minM,
              maxMinutes: maxM,
              isoDuration: isoMin
            },
            paymentMethod: upstreamMethods.paymentMethod,
            quotedAt: collected,
            retrievedAt: retrieved,
            source: "Wise Comparison API v4",
            sourceUrl: baseUrl,
            officialUrl: providerUrl(alias),
            notes: isBankProv
              ? "Bank quote collected via Wise Comparison API v4. Intermediary fees may vary by account tier."
              : "Country-verified transfer quote collected via Wise Comparison API v4.",
            logos: (p.logos && typeof p.logos === "object") ? p.logos : null
          });
          if (normalized) {
            normalized.providerMarkup = typeof best.markup === "number" && isFinite(best.markup) ? best.markup : null;
            normalized.isConsideredMidMarketRate = typeof best.isConsideredMidMarketRate === "boolean" ? best.isConsideredMidMarketRate : null;
            quotes.push(normalized);
          }
          });
        });

        var liveAliases = {};
        quotes.forEach(function (q) { liveAliases[q.providerId] = q; });
        var providerOutcomes = WISE_TRACKED_PROVIDERS.map(function (tp) {
          var q = liveAliases[tp.id];
          return {
            providerId: tp.id,
            provider: tp.name,
            status: q ? "ok" : "unsupported-corridor",
            quoteCount: q ? 1 : 0,
            source: "Wise Comparison API v4",
            officialUrl: providerUrl(tp.id),
            userMessage: q ? "Live quote loaded" : "Doesn't serve this route"
          };
        });
        // Include any extra live providers/banks returned by Wise v4 not in WISE_TRACKED_PROVIDERS
        quotes.forEach(function (q) {
          if (!providerOutcomes.some(function (o) { return o.providerId === q.providerId; })) {
            providerOutcomes.push({
              providerId: q.providerId,
              provider: q.provider,
              status: "ok",
              quoteCount: 1,
              source: "Wise Comparison API v4",
              officialUrl: q.officialUrl,
              userMessage: q.institutionType === "bank" ? "Live bank quote" : "Live quote loaded"
            });
          }
        });

        var bankN = quotes.filter(function (q) { return q.institutionType === "bank"; }).length;
        var trN = quotes.length - bankN;
        return {
          quotes: quotes,
          referenceRates: [],
          providerOutcomes: providerOutcomes,
          adapterStatus: quotes.length ? "ok" : "unsupported-corridor",
          detail: quotes.length
            ? "Returned " + quotes.length + " verified quote(s) (" + trN + " transfer, " + bankN + " bank)."
            : "No country-verified quotes for " + corridor.sendCountry + " → " + corridor.receiveCountry + " (" + corridor.sourceCurrency + " → " + corridor.targetCurrency + ")."
        };
      });
    }
  };

  // Partner-only provider adapters (honest status, zero fabricated quotes)
  function makePartnerOnlyAdapter(def) {
    return {
      id: "partner_" + def.id,
      providerId: def.id,
      name: def.name,
      label: def.name,
      kind: "partner-only",
      category: "partner_only",
      cacheTtlSeconds: 0,
      sourceUrl: function () { return providerUrl(def.id); },
      cacheKey: function () { return ""; },
      supports: function () { return false; },
      fetchQuotes: function () {
        return Promise.resolve({
          quotes: [],
          referenceRates: [],
          adapterStatus: "requires-partnership",
          providerOutcomes: [{
            providerId: def.id,
            provider: def.name,
            status: "requires-partnership",
            quoteCount: 0,
            source: "Partner API required",
            officialUrl: providerUrl(def.id),
            userMessage: def.userMessage,
            detail: def.reason
          }],
          detail: def.reason
        });
      }
    };
  }

  // Adapter: Bank of Canada Valet API (Official Central Bank Published Daily FX — reference only)
  var bocAdapter = {
    id: "bank_of_canada_valet",
    name: "Bank of Canada (Official Daily FX)",
    label: "Bank of Canada (Official Daily FX)",
    kind: "official-central-bank",
    category: "official_central_bank",
    cacheTtlSeconds: 3600,
    sourceUrl: function () {
      var c = (root && root.SENDRATE_CONFIG) || CFG;
      return c.bankOfCanadaApi || "https://www.bankofcanada.ca/valet/observations";
    },
    cacheKey: function (corridor) {
      return "boc:" + corridor.sourceCurrency + ":" + corridor.targetCurrency;
    },
    supports: function (corridor) {
      return !!(corridor
        && corridor.sourceCurrency !== corridor.targetCurrency
        && BOC_SUPPORTED[corridor.sourceCurrency]
        && BOC_SUPPORTED[corridor.targetCurrency]);
    },
    fetchQuotes: function (corridor, amount, opts) {
      var sc = corridor.sourceCurrency, tc = corridor.targetCurrency;
      var series = [];
      if (sc !== "CAD") series.push("FX" + sc + "CAD");
      if (tc !== "CAD") series.push("FX" + tc + "CAD");
      var url = this.sourceUrl() + "/" + series.join(",") + "/json?recent=1";
      return fetchJsonWithRetry(url, Object.assign({ timeoutMs: 7000 }, opts)).then(function (data) {
        var obsList = (data && Array.isArray(data.observations)) ? data.observations : [];
        var obs = obsList.length ? obsList[obsList.length - 1] : null;
        if (!obs || typeof obs !== "object") {
          return { quotes: [], referenceRates: [], providerOutcomes: [], adapterStatus: "unsupported-corridor", detail: "No Bank of Canada observation returned." };
        }
        var pubDate = typeof obs.d === "string" ? obs.d : "";
        var srcCad = sc === "CAD" ? 1 : Number(obs["FX" + sc + "CAD"] && obs["FX" + sc + "CAD"].v);
        var dstCad = tc === "CAD" ? 1 : Number(obs["FX" + tc + "CAD"] && obs["FX" + tc + "CAD"].v);
        if (!(isFinitePositive(srcCad) && isFinitePositive(dstCad))) {
          return { quotes: [], referenceRates: [], providerOutcomes: [], adapterStatus: "unsupported-corridor", detail: "Missing Bank of Canada observation for " + sc + "/" + tc + "." };
        }
        var rate = Math.round((srcCad / dstCad) * 1000000) / 1000000;
        var payout = recalculatePayout(amount, 0, rate);
        var retrieved = nowIso();
        var isCross = sc !== "CAD" && tc !== "CAD";
        return {
          quotes: [],
          providerOutcomes: [],
          adapterStatus: "ok",
          referenceRates: [{
            id: "boc:" + sc + "_" + tc,
            alias: "bank-of-canada",
            name: "Bank of Canada (Official Published Rate)",
            institutionType: "central_bank",
            corridor: {
              sendCountry: corridor.sendCountry,
              receiveCountry: corridor.receiveCountry,
              sourceCurrency: sc,
              targetCurrency: tc
            },
            sendAmount: amount,
            exchangeRate: rate,
            transferFee: 0,
            feeCurrency: sc,
            recipientGets: payout,
            recalculatedRecipientGets: payout,
            payoutMethod: "official_rate_reference",
            deliveryEstimate: { label: "Official benchmark", minMinutes: null, maxMinutes: null, isoDuration: null },
            paymentMethod: "benchmark",
            dataType: "official_bank_published_rate",
            freshness: "official_published",
            source: "Bank of Canada (Official Daily FX)",
            sourceUrl: url,
            officialUrl: "https://www.bankofcanada.ca/rates/exchange/daily-exchange-rates/",
            retrievedAt: retrieved,
            quoteTimestamp: pubDate || retrieved,
            notes: "Official Bank of Canada business-day rate (" + pubDate + "), "
              + (isCross ? "computed via CAD cross-rate. " : "published directly. ")
              + "Benchmark only — commercial banks add spread and wire fees."
          }],
          detail: "Official Bank of Canada daily rate (" + pubDate + ")."
        };
      });
    }
  };

  // Adapter: Frankfurter API v2 (Indicative Market Reference — reference only)
  var frankfurterAdapter = {
    id: "frankfurter_v2",
    name: "Frankfurter API v2 (Indicative Reference)",
    label: "Frankfurter API v2 (Indicative Reference)",
    kind: "market-reference",
    category: "market_reference",
    cacheTtlSeconds: 3600,
    sourceUrl: function () {
      var c = (root && root.SENDRATE_CONFIG) || CFG;
      return c.ratesApi || "https://api.frankfurter.dev/v2/rates";
    },
    cacheKey: function (corridor) {
      return "frankfurter:" + corridor.sourceCurrency + ":" + corridor.targetCurrency;
    },
    supports: function (corridor) {
      return !!(corridor
        && validateCurrencyCode(corridor.sourceCurrency)
        && validateCurrencyCode(corridor.targetCurrency)
        && corridor.sourceCurrency !== corridor.targetCurrency);
    },
    fetchQuotes: function (corridor, amount, opts) {
      var url = this.sourceUrl() + "?base=" + encodeURIComponent(corridor.sourceCurrency)
        + "&quotes=" + encodeURIComponent(corridor.targetCurrency);
      return fetchJsonWithRetry(url, opts).then(function (data) {
        var row = Array.isArray(data) && data[0];
        var rate = row ? Number(row.rate) : 0;
        if (!isFinitePositive(rate)) {
          return { quotes: [], referenceRates: [], providerOutcomes: [], adapterStatus: "unsupported-corridor", detail: "No reference rate returned." };
        }
        var pubDate = typeof row.date === "string" ? row.date : "";
        var payout = recalculatePayout(amount, 0, rate);
        var retrieved = nowIso();
        return {
          quotes: [],
          providerOutcomes: [],
          adapterStatus: "ok",
          referenceRates: [{
            id: "frankfurter:" + corridor.sourceCurrency + "_" + corridor.targetCurrency,
            alias: "frankfurter",
            name: "Frankfurter Central-Bank Blend",
            institutionType: "central_bank",
            corridor: {
              sendCountry: corridor.sendCountry,
              receiveCountry: corridor.receiveCountry,
              sourceCurrency: corridor.sourceCurrency,
              targetCurrency: corridor.targetCurrency
            },
            sendAmount: amount,
            exchangeRate: rate,
            transferFee: 0,
            feeCurrency: corridor.sourceCurrency,
            recipientGets: payout,
            recalculatedRecipientGets: payout,
            payoutMethod: "official_rate_reference",
            deliveryEstimate: { label: "Indicative reference", minMinutes: null, maxMinutes: null, isoDuration: null },
            paymentMethod: "benchmark",
            dataType: "indicative_market_reference",
            freshness: "indicative",
            source: "Frankfurter API v2",
            sourceUrl: frankfurterAdapter.sourceUrl(),
            officialUrl: "https://frankfurter.dev/",
            retrievedAt: retrieved,
            quoteTimestamp: pubDate || retrieved,
            notes: "Indicative market reference rate (" + pubDate + ") — not a guaranteed remittance provider quote."
          }],
          detail: "Indicative market reference (" + pubDate + ")."
        };
      });
    }
  };

  // Register built-in adapters
  registerAdapter(wiseAdapter);
  PARTNER_ONLY_PROVIDERS.forEach(function (p) { registerAdapter(makePartnerOnlyAdapter(p)); });
  registerAdapter(bocAdapter);
  registerAdapter(frankfurterAdapter);

  /* ===================== Parallel Adapter Execution ===================== */
  function runSingleAdapter(adapter, corridor, amount, opts) {
    var started = Date.now();
    var corridorLabel = (corridor.sendCountry || "?") + "→" + (corridor.receiveCountry || "?") + " (" + corridor.sourceCurrency + "→" + corridor.targetCurrency + ")";
    var srcUrl = typeof adapter.sourceUrl === "function" ? adapter.sourceUrl() : (adapter.sourceUrl || "");

    // Partner-only adapters return honest status immediately without network calls
    if (adapter.kind === "partner-only") {
      return adapter.fetchQuotes(corridor, amount, opts).then(function (res) {
        return {
          quotes: [],
          referenceRates: [],
          providerOutcomes: res.providerOutcomes || [],
          status: {
            adapterId: adapter.id,
            label: adapter.label || adapter.name,
            category: adapter.category || "partner_only",
            status: "requires-partnership",
            quoteCount: 0,
            retrievedAt: nowIso(),
            cacheTtlSeconds: 0,
            latencyMs: 0,
            detail: res.detail || "Partner API required.",
            sourceUrl: srcUrl
          }
        };
      });
    }

    // Check adapter corridor support before hitting network
    if (typeof adapter.supports === "function" && !adapter.supports(corridor)) {
      var outcomes = [];
      if (adapter.id === "wise_comparison_v4") {
        outcomes = WISE_TRACKED_PROVIDERS.map(function (tp) {
          return {
            providerId: tp.id,
            provider: tp.name,
            status: "unsupported-corridor",
            quoteCount: 0,
            source: adapter.name,
            officialUrl: providerUrl(tp.id),
            userMessage: corridor.sourceCurrency === corridor.targetCurrency
              ? "Same currency — no transfer quote needed"
              : "Doesn't serve this route"
          };
        });
      }
      return Promise.resolve({
        quotes: [],
        referenceRates: [],
        providerOutcomes: outcomes,
        status: {
          adapterId: adapter.id,
          label: adapter.label || adapter.name,
          category: adapter.category || "provider_aggregator",
          status: "unsupported-corridor",
          quoteCount: 0,
          retrievedAt: nowIso(),
          cacheTtlSeconds: adapter.cacheTtlSeconds || 0,
          latencyMs: 0,
          detail: corridor.sourceCurrency === corridor.targetCurrency
            ? "Same currency — no transfer quote needed."
            : "Pair " + corridor.sourceCurrency + "/" + corridor.targetCurrency + " not supported by " + adapter.name + ".",
          sourceUrl: srcUrl
        }
      });
    }

    var bypass = !!(opts && opts.bypassCache);
    var key = typeof adapter.cacheKey === "function" ? adapter.cacheKey(corridor, amount) : "";
    if (!bypass && key && adapter.cacheTtlSeconds > 0) {
      var hit = cacheGet(key, false);
      if (hit) {
        var atIso = new Date(hit.at).toISOString();
        var cachedQuotes = markCached(hit.value.quotes, atIso, adapter.cacheTtlSeconds, false);
        var cachedRefs = markCached(hit.value.referenceRates, atIso, adapter.cacheTtlSeconds, false);
        var latency = Date.now() - started;
        recordLog({ corridor: corridorLabel, adapterId: adapter.id, status: "cached", quoteCount: cachedQuotes.length, latencyMs: latency, at: nowIso() });
        return Promise.resolve({
          quotes: cachedQuotes,
          referenceRates: cachedRefs,
          providerOutcomes: hit.value.providerOutcomes || [],
          status: {
            adapterId: adapter.id,
            label: adapter.label || adapter.name,
            category: adapter.category || "provider_aggregator",
            status: "cached",
            quoteCount: cachedQuotes.length + cachedRefs.length,
            retrievedAt: atIso,
            cacheTtlSeconds: adapter.cacheTtlSeconds,
            latencyMs: latency,
            detail: "Served from cache (" + cachedQuotes.length + " quotes).",
            sourceUrl: srcUrl
          }
        });
      }
    }

    return Promise.resolve().then(function () {
      return adapter.fetchQuotes(corridor, amount, opts);
    }).then(function (res) {
      var latency = Date.now() - started;
      var quotes = Array.isArray(res && res.quotes) ? res.quotes : [];
      var refs = Array.isArray(res && res.referenceRates) ? res.referenceRates : [];
      var outcomes = Array.isArray(res && res.providerOutcomes) ? res.providerOutcomes : [];
      if (key && adapter.cacheTtlSeconds > 0 && (quotes.length || refs.length)) {
        cacheSet(key, { quotes: quotes, referenceRates: refs, providerOutcomes: outcomes }, adapter.cacheTtlSeconds * 1000);
      }
      var st = (res && res.adapterStatus) || ((quotes.length || refs.length) ? "ok" : "unsupported-corridor");
      recordLog({ corridor: corridorLabel, adapterId: adapter.id, status: st, quoteCount: quotes.length, latencyMs: latency, at: nowIso() });
      return {
        quotes: quotes,
        referenceRates: refs,
        providerOutcomes: outcomes,
        status: {
          adapterId: adapter.id,
          label: adapter.label || adapter.name,
          category: adapter.category || "provider_aggregator",
          status: st === "ok" ? "live" : st,
          quoteCount: quotes.length + refs.length,
          retrievedAt: nowIso(),
          cacheTtlSeconds: adapter.cacheTtlSeconds || 0,
          latencyMs: latency,
          detail: (res && res.detail) || "Completed.",
          sourceUrl: srcUrl
        }
      };
    }).catch(function (err) {
      var latency = Date.now() - started;
      var errStatus = classifyErrorStatus(err);
      // Stale cache fallback — always labeled stale, never presented as live
      if (key) {
        var staleHit = cacheGet(key, true);
        if (staleHit && staleHit.value && (staleHit.value.quotes.length || staleHit.value.referenceRates.length)) {
          var staleIso = new Date(staleHit.at).toISOString();
          var staleQuotes = markCached(staleHit.value.quotes, staleIso, adapter.cacheTtlSeconds, true);
          var staleRefs = markCached(staleHit.value.referenceRates, staleIso, adapter.cacheTtlSeconds, true);
          var staleOutcomes = (staleHit.value.providerOutcomes || []).map(function (o) {
            return Object.assign({}, o, o.status === "ok" ? { userMessage: "Cached quote (live feed unreachable)" } : {});
          });
          recordLog({ corridor: corridorLabel, adapterId: adapter.id, status: "stale-cache", quoteCount: staleQuotes.length, latencyMs: latency, at: nowIso() });
          return {
            quotes: staleQuotes,
            referenceRates: staleRefs,
            providerOutcomes: staleOutcomes,
            status: {
              adapterId: adapter.id,
              label: adapter.label || adapter.name,
              category: adapter.category || "provider_aggregator",
              status: "stale",
              quoteCount: staleQuotes.length + staleRefs.length,
              retrievedAt: staleIso,
              cacheTtlSeconds: adapter.cacheTtlSeconds,
              latencyMs: latency,
              detail: "Live feed temporarily unreachable; showing cached quotes from " + staleIso + ".",
              sourceUrl: srcUrl
            }
          };
        }
      }

      var failOutcomes = [];
      if (adapter.id === "wise_comparison_v4") {
        failOutcomes = WISE_TRACKED_PROVIDERS.map(function (tp) {
          return {
            providerId: tp.id,
            provider: tp.name,
            status: errStatus,
            quoteCount: 0,
            source: adapter.name,
            officialUrl: providerUrl(tp.id),
            userMessage: errStatus === "temporarily-unavailable" ? "Couldn't reach right now" : "Quote check failed"
          };
        });
      }
      recordLog({ corridor: corridorLabel, adapterId: adapter.id, status: errStatus, quoteCount: 0, latencyMs: latency, at: nowIso(), error: err && err.message });
      return {
        quotes: [],
        referenceRates: [],
        providerOutcomes: failOutcomes,
        status: {
          adapterId: adapter.id,
          label: adapter.label || adapter.name,
          category: adapter.category || "provider_aggregator",
          status: err && err.status === 429 ? "rate_limited" : errStatus,
          quoteCount: 0,
          retrievedAt: nowIso(),
          cacheTtlSeconds: adapter.cacheTtlSeconds || 0,
          latencyMs: latency,
            detail: "The quote source is temporarily unavailable or returned an invalid response.",
          sourceUrl: srcUrl
        }
      };
    });
  }

  function runBrowserAdapters(req, opts, extraStatus) {
    var corridor = {
      sendCountry: normCountry(req.sendCountry),
      receiveCountry: normCountry(req.receiveCountry),
      sourceCurrency: normCur(req.sourceCurrency),
      targetCurrency: normCur(req.targetCurrency),
      paymentMethod: normalizePaymentMethod(req.paymentMethod)
    };
    var amount = Number(req.sendAmount);

    // Strict input validation
    if (!validateCurrencyCode(corridor.sourceCurrency) || !validateCurrencyCode(corridor.targetCurrency)
      || !isFinitePositive(req.sendAmount)
      || (req.sendCountry && !corridor.sendCountry) || (req.receiveCountry && !corridor.receiveCountry)) {
      return Promise.resolve({
        corridor: corridor,
        generatedAt: nowIso(),
        mode: "browser_direct",
        quotes: [],
        referenceRates: [],
        sourceStatuses: [],
        providerStatuses: [],
        availabilityReason: "invalid-currency-combination",
        error: "Invalid currency code or transfer amount."
      });
    }

    var activeAdapters = (opts && Array.isArray(opts.adapters)) ? opts.adapters : adapters;
    var tasks = activeAdapters.map(function (a) {
      return runSingleAdapter(a, corridor, amount, opts);
    });

    return Promise.allSettled(tasks).then(function (settled) {
      var allQuotes = [];
      var allRefs = [];
      var statuses = extraStatus ? [extraStatus] : [];
      var outcomeMap = {};
      var outcomeOrder = [];

      settled.forEach(function (item) {
        if (item.status !== "fulfilled" || !item.value) return;
        var r = item.value;
        allQuotes = allQuotes.concat(r.quotes || []);
        allRefs = allRefs.concat(r.referenceRates || []);
        if (r.status) statuses.push(r.status);
        (r.providerOutcomes || []).forEach(function (o) {
          if (!o || !o.providerId) return;
          if (!outcomeMap[o.providerId]) {
            outcomeOrder.push(o.providerId);
            outcomeMap[o.providerId] = o;
          } else if (o.status === "ok" && outcomeMap[o.providerId].status !== "ok") {
            outcomeMap[o.providerId] = o;
          }
        });
      });

      // Keep one quote per provider and disclosed payout method; fresh quotes take precedence over stale ones.
      var quotes = sanitizeQuotes(allQuotes, Object.assign({ sendAmount: amount }, corridor));

      var providerStatuses = outcomeOrder.map(function (id) { return outcomeMap[id]; });

      var availabilityReason = "ok";
      if (!quotes.length) {
        if (corridor.sourceCurrency === corridor.targetCurrency) {
          availabilityReason = "invalid-currency-combination";
        } else {
          var liveFeedStatuses = statuses.filter(function (st) {
            return st.category === "provider_aggregator" || st.category === "direct_provider";
          });
          var anyRateLimited = liveFeedStatuses.some(function (st) { return st.status === "rate_limited"; });
          var anyApiUnavailable = liveFeedStatuses.some(function (st) {
            return st.status === "temporarily-unavailable" || st.status === "api-error" || st.status === "error";
          });
          if (anyRateLimited) availabilityReason = "quote-temporarily-unavailable";
          else if (anyApiUnavailable) availabilityReason = "provider-api-unavailable";
          else availabilityReason = "route-not-supported";
        }
      }

      return {
        corridor: Object.assign({ sendAmount: amount }, corridor),
        generatedAt: nowIso(),
        mode: "browser_direct",
        quotes: quotes,
        referenceRates: allRefs,
        sourceStatuses: statuses,
        providerStatuses: providerStatuses,
        availabilityReason: availabilityReason
      };
    });
  }

  function sanitizeQuotes(list, req) {
    var byProvider = Object.create(null);
    (Array.isArray(list) ? list : []).forEach(function (q) {
      if (!isVerifiedQuote(q, req)) return;
      var copy = Object.assign({}, q);
      var id = String(q.providerId || q.alias).toLowerCase();
      var cfg = (root && root.SENDRATE_CONFIG) || CFG;
      var excluded = (cfg.excludedAliases || ["instarem"]).map(function (x) { return String(x).toLowerCase(); });
      if (excluded.indexOf(id) !== -1) return;
      var methods = quotePayouts(q);
      copy.providerId = id;
      copy.payoutMethods = methods;
      copy.payoutMethod = methods.length ? methods[0] : null;
      copy.deliveryMethod = payoutLabel(methods);
      copy.paymentMethod = normalizePaymentMethod(q.paymentMethod);
      copy.officialUrl = verifiedProviderUrl(id, q.officialUrl || "");
      copy.fee = Number(q.fee != null ? q.fee : q.transferFee);
      copy.rate = Number(q.rate != null ? q.rate : q.exchangeRate);
      copy.recipientGets = Number(q.recipientGets);
      if (q.isStale || q.freshness === "stale") {
        copy.freshness = "stale";
        copy.isStale = true;
      } else if (q.freshness !== "cached" && q.freshness !== "live") {
        copy.freshness = "unavailable";
        return;
      }
      var k = id + "|" + methods.join(",");
      var prev = byProvider[k];
      if (!prev || rankQuotes([prev, copy])[0] !== prev) byProvider[k] = copy;
    });
    return rankQuotes(Object.keys(byProvider).map(function (k) { return byProvider[k]; }));
  }

  function compare(req, options) {
    var opts = options || {};
    var bypass = !!opts.bypassCache;
    var c = (root && root.SENDRATE_CONFIG) || CFG;
    var apiBase = safeUrl(c.quoteApi || "");
    if (apiBase && !opts.forceBrowser) {
      var url = apiBase.replace(/\/+$/, "") + "/api/v1/quotes"
        + "?sendCountry=" + encodeURIComponent(req.sendCountry)
        + "&receiveCountry=" + encodeURIComponent(req.receiveCountry)
        + "&sourceCurrency=" + encodeURIComponent(req.sourceCurrency)
        + "&targetCurrency=" + encodeURIComponent(req.targetCurrency)
        + "&sendAmount=" + encodeURIComponent(req.sendAmount)
        + "&paymentMethod=" + encodeURIComponent(req.paymentMethod || "bank")
        + (bypass ? "&refresh=1" : "");
      return fetchJsonWithRetry(url, Object.assign({ retries: 0, timeoutMs: 9000 }, opts)).then(function (data) {
        if (data && Array.isArray(data.quotes) && Array.isArray(data.sourceStatuses)) {
          data.mode = "server_api";
          data.quotes = sanitizeQuotes(data.quotes, req);
          return data;
        }
        throw new Error("Unexpected server API response");
      }).catch(function (err) {
        return runBrowserAdapters(req, opts, {
          adapterId: "server_api",
          label: "SendRate Server API",
          category: "backend",
          status: "temporarily-unavailable",
          quoteCount: 0,
          retrievedAt: nowIso(),
          cacheTtlSeconds: 0,
          latencyMs: 0,
          detail: "Server API unreachable; fell back to direct browser adapters.",
          sourceUrl: apiBase
        });
      });
    }
    return runBrowserAdapters(req, opts, null);
  }

  function getCached(req) {
    var corridor = {
      sendCountry: normCountry(req.sendCountry),
      receiveCountry: normCountry(req.receiveCountry),
      sourceCurrency: normCur(req.sourceCurrency),
      targetCurrency: normCur(req.targetCurrency)
    };
    var w = cacheGet(wiseAdapter.cacheKey(corridor, req.sendAmount), false);
    if (!w || !w.value || !Array.isArray(w.value.quotes) || !w.value.quotes.length) return null;
    var atIso = new Date(w.at).toISOString();
    var quotes = sanitizeQuotes(markCached(w.value.quotes, atIso, wiseAdapter.cacheTtlSeconds, false), req);
    if (!quotes.length) return null;
    var refs = [];
    var boc = cacheGet(bocAdapter.cacheKey(corridor), false);
    if (boc && boc.value && boc.value.referenceRates) refs = refs.concat(boc.value.referenceRates);
    var fr = cacheGet(frankfurterAdapter.cacheKey(corridor), false);
    if (fr && fr.value && fr.value.referenceRates) refs = refs.concat(fr.value.referenceRates);
    return {
      corridor: req,
      generatedAt: atIso,
      mode: "cached_instant",
      quotes: quotes,
      referenceRates: refs,
      sourceStatuses: [],
      providerStatuses: w.value.providerOutcomes || []
    };
  }

  var api = {
    compare: compare,
    getCached: getCached,
    normalizePayoutMethod: normalizePayoutMethod,
    normalizePaymentMethod: normalizePaymentMethod,
    extractQuoteMethods: extractQuoteMethods,
    payoutLabel: payoutLabel,
    paymentLabel: paymentLabel,
    quotePayouts: quotePayouts,
    filterPayouts: filterPayouts,
    availablePayouts: availablePayouts,
    isVerifiedQuote: isVerifiedQuote,
    sanitizeQuotes: sanitizeQuotes,
    rankQuotes: rankQuotes,
    verifiedProviderUrl: verifiedProviderUrl,
    recalculatePayout: recalculatePayout,
    validateCurrencyCode: validateCurrencyCode,
    normalizeQuote: normalizeQuote,
    registerAdapter: registerAdapter,
    getAdapters: getAdapters,
    getLog: getLog,
    clearCache: clearCache,
    getProviderDb: getProviderDb,
    getCapableProviders: getCapableProviders,
    WISE_TRACKED_PROVIDERS: WISE_TRACKED_PROVIDERS,
    PARTNER_ONLY_PROVIDERS: PARTNER_ONLY_PROVIDERS
  };

  if (root) root.SENDRATE_ENGINE = api;
  if (typeof module !== "undefined" && module.exports) module.exports = api;
})(typeof window !== "undefined" ? window : globalThis);
