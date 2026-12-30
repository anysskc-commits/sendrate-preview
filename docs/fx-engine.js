/*
 * SendRate Global — Universal Currency Conversion Engine
 * Every supported currency to every supported currency.
 *
 * Resolution order (strict, transparent, never fabricated):
 *   1. Input validation (amount, currency codes)
 *   2. Same currency (1:1)
 *   3. Direct rate from Frankfurter API v2 (primary)
 *   4. Direct rate from ExchangeRate-API Open Access (secondary, free, no key)
 *   5. Calculated cross-rate via USD (both legs valid, dates within 1 calendar day)
 *   6. Cached rate fallback (explicitly marked stale, original date preserved)
 *   7. Honest error (UNSUPPORTED_PAIR / PROVIDER_UNAVAILABLE) — never an invented rate
 *
 * Works in the browser (window.SendRateFX) and in Node.js (module.exports).
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  if (root) root.SendRateFX = api;
})(typeof globalThis !== "undefined" ? globalThis : (typeof self !== "undefined" ? self : this), function () {
  "use strict";

  var FRANKFURTER_RATES = "https://api.frankfurter.dev/v2/rates";
  var FRANKFURTER_CURRENCIES = "https://api.frankfurter.dev/v2/currencies";
  var ERAPI_LATEST = "https://open.er-api.com/v6/latest/";
  var SOURCE_PRIMARY = "Frankfurter API v2";
  var SOURCE_SECONDARY = "ExchangeRate-API Open";
  var DEFAULT_TIMEOUT_MS = 8000;
  var CATALOG_TTL_MS = 12 * 60 * 60 * 1000;
  var LIVE_TTL_MS = 10 * 60 * 1000;
  var MAX_AMOUNT = 1e15;
  var CACHE_PREFIX = "sr_fx_cache_v1:";
  var CATALOG_KEY = "sr_fx_catalog_v1";

  /* Built-in metadata: code|country ISO2|currency name. Country is the primary issuing
     country/territory used for the flag and country name. */
  var META_RAW = [
    "AED|AE|UAE Dirham", "AFN|AF|Afghan Afghani", "ALL|AL|Albanian Lek", "AMD|AM|Armenian Dram", "ANG|CW|Netherlands Antillean Guilder",
    "AOA|AO|Angolan Kwanza", "ARS|AR|Argentine Peso", "AUD|AU|Australian Dollar", "AWG|AW|Aruban Florin", "AZN|AZ|Azerbaijani Manat",
    "BAM|BA|Bosnia-Herzegovina Convertible Mark", "BBD|BB|Barbadian Dollar", "BDT|BD|Bangladeshi Taka", "BGN|BG|Bulgarian Lev", "BHD|BH|Bahraini Dinar",
    "BIF|BI|Burundian Franc", "BMD|BM|Bermudan Dollar", "BND|BN|Brunei Dollar", "BOB|BO|Bolivian Boliviano", "BRL|BR|Brazilian Real",
    "BSD|BS|Bahamian Dollar", "BTN|BT|Bhutanese Ngultrum", "BWP|BW|Botswanan Pula", "BYN|BY|Belarusian Ruble", "BZD|BZ|Belize Dollar",
    "CAD|CA|Canadian Dollar", "CDF|CD|Congolese Franc", "CHF|CH|Swiss Franc", "CLF|CL|Chilean Unit of Account (UF)", "CLP|CL|Chilean Peso",
    "CNH|CN|Chinese Yuan (Offshore)", "CNY|CN|Chinese Yuan", "COP|CO|Colombian Peso", "CRC|CR|Costa Rican Colón", "CUP|CU|Cuban Peso",
    "CVE|CV|Cape Verdean Escudo", "CZK|CZ|Czech Koruna", "DJF|DJ|Djiboutian Franc", "DKK|DK|Danish Krone", "DOP|DO|Dominican Peso",
    "DZD|DZ|Algerian Dinar", "EGP|EG|Egyptian Pound", "ERN|ER|Eritrean Nakfa", "ETB|ET|Ethiopian Birr", "EUR|EU|Euro",
    "FJD|FJ|Fijian Dollar", "FKP|FK|Falkland Islands Pound", "FOK|FO|Faroese Króna", "GBP|GB|British Pound", "GEL|GE|Georgian Lari",
    "GGP|GG|Guernsey Pound", "GHS|GH|Ghanaian Cedi", "GIP|GI|Gibraltar Pound", "GMD|GM|Gambian Dalasi", "GNF|GN|Guinean Franc",
    "GTQ|GT|Guatemalan Quetzal", "GYD|GY|Guyanaese Dollar", "HKD|HK|Hong Kong Dollar", "HNL|HN|Honduran Lempira", "HRK|HR|Croatian Kuna",
    "HTG|HT|Haitian Gourde", "HUF|HU|Hungarian Forint", "IDR|ID|Indonesian Rupiah", "ILS|IL|Israeli New Shekel", "IMP|IM|Isle of Man Pound",
    "INR|IN|Indian Rupee", "IQD|IQ|Iraqi Dinar", "IRR|IR|Iranian Rial", "ISK|IS|Icelandic Króna", "JEP|JE|Jersey Pound",
    "JMD|JM|Jamaican Dollar", "JOD|JO|Jordanian Dinar", "JPY|JP|Japanese Yen", "KES|KE|Kenyan Shilling", "KGS|KG|Kyrgystani Som",
    "KHR|KH|Cambodian Riel", "KID|KI|Kiribati Dollar", "KMF|KM|Comorian Franc", "KPW|KP|North Korean Won", "KRW|KR|South Korean Won",
    "KWD|KW|Kuwaiti Dinar", "KYD|KY|Cayman Islands Dollar", "KZT|KZ|Kazakhstani Tenge", "LAK|LA|Laotian Kip", "LBP|LB|Lebanese Pound",
    "LKR|LK|Sri Lankan Rupee", "LRD|LR|Liberian Dollar", "LSL|LS|Lesotho Loti", "LYD|LY|Libyan Dinar", "MAD|MA|Moroccan Dirham",
    "MDL|MD|Moldovan Leu", "MGA|MG|Malagasy Ariary", "MKD|MK|Macedonian Denar", "MMK|MM|Myanmar Kyat", "MNT|MN|Mongolian Tugrik",
    "MOP|MO|Macanese Pataca", "MRU|MR|Mauritanian Ouguiya", "MUR|MU|Mauritian Rupee", "MVR|MV|Maldivian Rufiyaa", "MWK|MW|Malawian Kwacha",
    "MXN|MX|Mexican Peso", "MYR|MY|Malaysian Ringgit", "MZN|MZ|Mozambican Metical", "NAD|NA|Namibian Dollar", "NGN|NG|Nigerian Naira",
    "NIO|NI|Nicaraguan Córdoba", "NOK|NO|Norwegian Krone", "NPR|NP|Nepalese Rupee", "NZD|NZ|New Zealand Dollar", "OMR|OM|Omani Rial",
    "PAB|PA|Panamanian Balboa", "PEN|PE|Peruvian Sol", "PGK|PG|Papua New Guinean Kina", "PHP|PH|Philippine Peso", "PKR|PK|Pakistani Rupee",
    "PLN|PL|Polish Zloty", "PYG|PY|Paraguayan Guarani", "QAR|QA|Qatari Riyal", "RON|RO|Romanian Leu", "RSD|RS|Serbian Dinar",
    "RUB|RU|Russian Ruble", "RWF|RW|Rwandan Franc", "SAR|SA|Saudi Riyal", "SBD|SB|Solomon Islands Dollar", "SCR|SC|Seychellois Rupee",
    "SDG|SD|Sudanese Pound", "SEK|SE|Swedish Krona", "SGD|SG|Singapore Dollar", "SHP|SH|St. Helena Pound", "SLE|SL|Sierra Leonean Leone",
    "SLL|SL|Sierra Leonean Leone (old)", "SOS|SO|Somali Shilling", "SRD|SR|Surinamese Dollar", "SSP|SS|South Sudanese Pound", "STN|ST|São Tomé & Príncipe Dobra",
    "SVC|SV|Salvadoran Colón", "SYP|SY|Syrian Pound", "SZL|SZ|Swazi Lilangeni", "THB|TH|Thai Baht", "TJS|TJ|Tajikistani Somoni",
    "TMT|TM|Turkmenistani Manat", "TND|TN|Tunisian Dinar", "TOP|TO|Tongan Paʻanga", "TRY|TR|Turkish Lira", "TTD|TT|Trinidad & Tobago Dollar",
    "TVD|TV|Tuvaluan Dollar", "TWD|TW|New Taiwan Dollar", "TZS|TZ|Tanzanian Shilling", "UAH|UA|Ukrainian Hryvnia", "UGX|UG|Ugandan Shilling",
    "USD|US|US Dollar", "UYU|UY|Uruguayan Peso", "UZS|UZ|Uzbekistani Som", "VES|VE|Venezuelan Bolívar", "VND|VN|Vietnamese Dong",
    "VUV|VU|Vanuatu Vatu", "WST|WS|Samoan Tala", "XAF|CM|Central African CFA Franc", "XCD|AG|East Caribbean Dollar", "XCG|CW|Caribbean Guilder",
    "XDR||Special Drawing Rights", "XOF|SN|West African CFA Franc", "XPF|PF|CFP Franc", "YER|YE|Yemeni Rial", "ZAR|ZA|South African Rand",
    "ZMW|ZM|Zambian Kwacha", "ZWG|ZW|Zimbabwean Gold", "ZWL|ZW|Zimbabwean Dollar"
  ];
  var BUILTIN = {};
  META_RAW.forEach(function (row) {
    var p = row.split("|");
    BUILTIN[p[0]] = { code: p[0], country: p[1] || "", name: p[2] };
  });

  function memoryStorage() {
    var m = {};
    return {
      getItem: function (k) { return Object.prototype.hasOwnProperty.call(m, k) ? m[k] : null; },
      setItem: function (k, v) { m[k] = String(v); },
      removeItem: function (k) { delete m[k]; }
    };
  }

  function defaultStorage() {
    try {
      if (typeof localStorage !== "undefined" && localStorage) {
        localStorage.getItem("__sr_probe");
        return localStorage;
      }
    } catch (e) { /* storage blocked */ }
    return memoryStorage();
  }

  function isPositive(n) { return typeof n === "number" && isFinite(n) && n > 0; }

  function isoDate(d) {
    return d.getUTCFullYear() + "-" + String(d.getUTCMonth() + 1).padStart(2, "0") + "-" + String(d.getUTCDate()).padStart(2, "0");
  }

  function toIsoDate(v) {
    if (!v) return null;
    if (typeof v === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v)) return v;
    var d = new Date(v);
    return isNaN(d.getTime()) ? null : isoDate(d);
  }

  function dayNumber(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || "");
    if (!m) return null;
    return Math.round(Date.UTC(+m[1], +m[2] - 1, +m[3]) / 86400000);
  }

  function daysApart(a, b) {
    var x = dayNumber(a), y = dayNumber(b);
    if (x === null || y === null) return Infinity;
    return Math.abs(x - y);
  }

  function olderDate(a, b) {
    var x = dayNumber(a), y = dayNumber(b);
    if (x === null) return b;
    if (y === null) return a;
    return x <= y ? a : b;
  }

  /** Parse a user amount. Accepts decimals, thousands separators and Nepali digits. */
  function parseAmount(v) {
    if (typeof v === "number") return v;
    if (v === null || v === undefined) return NaN;
    var s = String(v).trim();
    if (!s) return NaN;
    s = s.replace(/[\u0966-\u096F]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); }).replace(/[,\s_]/g, "");
    if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(s)) return NaN;
    return Number(s);
  }

  function normalizeCode(c) {
    if (c === null || c === undefined) return "";
    return String(c).trim().toUpperCase();
  }

  function createEngine(options) {
    options = options || {};
    var fetchImpl = options.fetch || (typeof fetch === "function" ? fetch.bind(typeof globalThis !== "undefined" ? globalThis : null) : null);
    var storage = options.storage || defaultStorage();
    var timeoutMs = options.timeoutMs || DEFAULT_TIMEOUT_MS;
    var now = options.now || function () { return new Date(); };
    var endpoints = {
      frankfurterRates: options.frankfurterRates || FRANKFURTER_RATES,
      frankfurterCurrencies: options.frankfurterCurrencies || FRANKFURTER_CURRENCIES,
      erApiLatest: options.erApiLatest || ERAPI_LATEST
    };
    var memo = {}; // in-memory memo of provider payloads (per page load)
    var catalog = null;
    var catalogPromise = null;

    function readJson(key) {
      try {
        var raw = storage.getItem(key);
        return raw ? JSON.parse(raw) : null;
      } catch (e) { return null; }
    }
    function writeJson(key, value) {
      try { storage.setItem(key, JSON.stringify(value)); } catch (e) { /* quota / blocked */ }
    }

    function fetchJson(url) {
      if (!fetchImpl) return Promise.reject(new Error("fetch unavailable"));
      var ctrl = typeof AbortController === "function" ? new AbortController() : null;
      var timer = null;
      var timeout = new Promise(function (_, reject) {
        timer = setTimeout(function () {
          if (ctrl) ctrl.abort();
          var err = new Error("timeout");
          err.name = "AbortError";
          reject(err);
        }, timeoutMs);
      });
      var req;
      try {
        req = Promise.resolve(fetchImpl(url, ctrl ? { signal: ctrl.signal } : undefined));
      } catch (e) {
        req = Promise.reject(e);
      }
      var work = req.then(function (r) {
        if (!r || !r.ok) {
          var err = new Error("HTTP " + (r ? r.status : "?"));
          err.status = r ? r.status : 0;
          throw err;
        }
        return r.json();
      });
      return Promise.race([work, timeout]).then(function (v) {
        clearTimeout(timer);
        return v;
      }, function (e) {
        clearTimeout(timer);
        throw e;
      });
    }

    function memoized(key, loader, ttl) {
      var hit = memo[key];
      var t = now().getTime();
      if (hit && t - hit.at < (ttl || LIVE_TTL_MS)) return hit.promise;
      var p = loader().catch(function (e) {
        if (memo[key] && memo[key].promise === p) delete memo[key];
        throw e;
      });
      memo[key] = { at: t, promise: p };
      return p;
    }

    /* ---------- Provider payloads ---------- */

    // Frankfurter v2: /v2/rates?base=X&quotes=A,B -> [{date, base, quote, rate}]
    function frankfurterRates(base, quotes) {
      var q = quotes.slice().sort().join(",");
      return memoized("fk:" + base + ":" + q, function () {
        var url = endpoints.frankfurterRates + "?base=" + encodeURIComponent(base) + "&quotes=" + encodeURIComponent(q);
        return fetchJson(url).then(function (data) {
          var rows = Array.isArray(data) ? data : (data && Array.isArray(data.rates) ? data.rates : (data && data.rate ? [data] : []));
          var out = { ok: true, rates: {} };
          rows.forEach(function (row) {
            if (!row || typeof row !== "object") return;
            var quote = normalizeCode(row.quote);
            var rate = Number(row.rate);
            if (quote && isPositive(rate)) out.rates[quote] = { rate: rate, date: toIsoDate(row.date) };
          });
          return out;
        });
      }).catch(function (e) {
        // 404/422 = provider says the currency is invalid/unsupported
        var unsupported = e && (e.status === 404 || e.status === 422 || e.status === 400);
        return { ok: false, unsupported: !!unsupported, error: e };
      });
    }

    // ExchangeRate-API Open: /v6/latest/BASE -> {result, time_last_update_utc, base_code, rates:{...}}
    function erApiLatest(base) {
      return memoized("er:" + base, function () {
        return fetchJson(endpoints.erApiLatest + encodeURIComponent(base)).then(function (data) {
          if (!data || data.result !== "success" || !data.rates || typeof data.rates !== "object") {
            var unsupported = data && data.result === "error" && /unsupported/i.test(String(data["error-type"] || ""));
            return { ok: false, unsupported: !!unsupported };
          }
          var date = null;
          if (data.time_last_update_unix) date = toIsoDate(Number(data.time_last_update_unix) * 1000);
          if (!date) date = toIsoDate(data.time_last_update_utc);
          return { ok: true, rates: data.rates, date: date, updatedUtc: data.time_last_update_utc || null };
        });
      }).catch(function (e) {
        return { ok: false, unsupported: false, error: e };
      });
    }

    /* ---------- Currency catalog ---------- */

    function builtinCatalog() {
      var list = Object.keys(BUILTIN).map(function (c) {
        var m = BUILTIN[c];
        return { code: c, name: m.name, country: m.country, sources: ["builtin"] };
      });
      return { currencies: list, fetchedAt: null, dynamic: false };
    }

    function currencyName(code, fallback) {
      if (BUILTIN[code]) return BUILTIN[code].name;
      if (fallback) return fallback;
      try {
        var dn = new Intl.DisplayNames(["en"], { type: "currency" });
        var n = dn.of(code);
        if (n && n !== code) return n;
      } catch (e) { /* ignore */ }
      return code;
    }

    function mergeCatalog(fkList, erRates) {
      var map = {};
      Object.keys(BUILTIN).forEach(function (c) {
        map[c] = { code: c, name: BUILTIN[c].name, country: BUILTIN[c].country, sources: [] };
      });
      var dynamic = false;
      if (Array.isArray(fkList)) {
        fkList.forEach(function (row) {
          if (!row || !row.iso_code) return;
          if (row.type && row.type !== "currency") return; // skip crypto & metals
          var code = normalizeCode(row.iso_code);
          if (!/^[A-Z]{3}$/.test(code)) return;
          dynamic = true;
          if (!map[code]) map[code] = { code: code, name: currencyName(code, row.name), country: "", sources: [] };
          if (map[code].sources.indexOf("frankfurter") === -1) map[code].sources.push("frankfurter");
        });
      }
      if (erRates && typeof erRates === "object") {
        Object.keys(erRates).forEach(function (k) {
          var code = normalizeCode(k);
          if (!/^[A-Z]{3}$/.test(code)) return;
          dynamic = true;
          if (!map[code]) map[code] = { code: code, name: currencyName(code), country: "", sources: [] };
          if (map[code].sources.indexOf("exchangerate-api") === -1) map[code].sources.push("exchangerate-api");
        });
      }
      // Built-in entries that neither live source lists stay available only if no live list arrived.
      var codes = Object.keys(map).filter(function (c) { return !dynamic || map[c].sources.length > 0; });
      codes.sort();
      return {
        dynamic: dynamic,
        fetchedAt: now().toISOString(),
        currencies: codes.map(function (c) {
          var m = map[c];
          if (!m.sources.length) m.sources.push("builtin");
          return m;
        })
      };
    }

    function loadSupportedCurrencies(opts) {
      opts = opts || {};
      if (catalog && !opts.refresh) return Promise.resolve(catalog);
      if (catalogPromise && !opts.refresh) return catalogPromise;
      var cached = readJson(CATALOG_KEY);
      if (!opts.refresh && cached && cached.fetchedAt && Array.isArray(cached.currencies) && cached.currencies.length
          && now().getTime() - Date.parse(cached.fetchedAt) < CATALOG_TTL_MS) {
        catalog = cached;
        return Promise.resolve(catalog);
      }
      catalogPromise = Promise.all([
        memoized("fk:currencies", function () { return fetchJson(endpoints.frankfurterCurrencies); }).catch(function () { return null; }),
        erApiLatest("USD")
      ]).then(function (res) {
        var merged = mergeCatalog(res[0], res[1] && res[1].ok ? res[1].rates : null);
        if (!merged.dynamic && cached && Array.isArray(cached.currencies) && cached.currencies.length) {
          catalog = cached; // keep last known dynamic catalog when both sources are unreachable
        } else {
          catalog = merged;
          if (merged.dynamic) writeJson(CATALOG_KEY, merged);
        }
        catalogPromise = null;
        return catalog;
      });
      return catalogPromise;
    }

    function knownCodes() {
      var set = {};
      Object.keys(BUILTIN).forEach(function (c) { set[c] = true; });
      if (catalog && catalog.currencies) catalog.currencies.forEach(function (c) { set[c.code] = true; });
      return set;
    }

    /* ---------- Cache of successful pair rates ---------- */

    function cacheKey(from, to) { return CACHE_PREFIX + from + ":" + to; }

    function savePair(res) {
      if (!res || !res.ok || res.method === "same-currency" || res.isStale) return;
      writeJson(cacheKey(res.from, res.to), {
        rate: res.rate,
        date: res.date,
        source: res.source,
        method: res.method,
        isCrossRate: !!res.isCrossRate,
        pivot: res.pivot || null,
        fetchedAt: res.fetchedAt
      });
    }

    function readPair(from, to) {
      var c = readJson(cacheKey(from, to));
      if (c && isPositive(Number(c.rate))) return c;
      return null;
    }

    /* ---------- Rate legs ---------- */

    // Returns {rate, date, source} or {missing:true} or {failed:true}
    function primaryLeg(base, quote) {
      return frankfurterRates(base, [quote]).then(function (r) {
        if (r.ok && r.rates[quote]) return { rate: r.rates[quote].rate, date: r.rates[quote].date, source: SOURCE_PRIMARY };
        if (r.ok || r.unsupported) return { missing: true };
        return { failed: true };
      });
    }

    function secondaryLeg(base, quote) {
      return erApiLatest(base).then(function (r) {
        if (r.ok) {
          var v = Number(r.rates[quote]);
          if (isPositive(v)) return { rate: v, date: r.date, source: SOURCE_SECONDARY, updatedUtc: r.updatedUtc };
          return { missing: true };
        }
        if (r.unsupported) return { missing: true };
        return { failed: true };
      });
    }

    function usdLegs(from, to) {
      // USD -> from and USD -> to, primary first then secondary, legs kept from the same source when possible.
      return Promise.all([frankfurterRates("USD", [from, to])]).then(function (r) {
        var fk = r[0];
        var legs = {};
        if (fk.ok) {
          if (from === "USD") legs.from = { rate: 1, date: null, source: SOURCE_PRIMARY, identity: true };
          else if (fk.rates[from]) legs.from = { rate: fk.rates[from].rate, date: fk.rates[from].date, source: SOURCE_PRIMARY };
          if (to === "USD") legs.to = { rate: 1, date: null, source: SOURCE_PRIMARY, identity: true };
          else if (fk.rates[to]) legs.to = { rate: fk.rates[to].rate, date: fk.rates[to].date, source: SOURCE_PRIMARY };
        }
        var fkFailed = !fk.ok && !fk.unsupported;
        if (legs.from && legs.to) return { legs: legs, failed: false };
        return erApiLatest("USD").then(function (er) {
          var erFailed = !er.ok && !er.unsupported;
          function erLeg(code) {
            if (code === "USD") return { rate: 1, date: null, source: SOURCE_SECONDARY, identity: true };
            if (er.ok && isPositive(Number(er.rates[code]))) return { rate: Number(er.rates[code]), date: er.date, source: SOURCE_SECONDARY };
            return null;
          }
          // Prefer both legs from the secondary source for consistency; otherwise mix sources only if dates align.
          var sFrom = erLeg(from), sTo = erLeg(to);
          if (sFrom && sTo) return { legs: { from: sFrom, to: sTo }, failed: false };
          var mFrom = legs.from || sFrom, mTo = legs.to || sTo;
          return { legs: { from: mFrom, to: mTo }, failed: (fkFailed || erFailed) && !(mFrom && mTo) };
        });
      });
    }

    /* ---------- Main conversion ---------- */

    function fail(code, message, extra) {
      var out = { ok: false, errorCode: code, message: message };
      if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
      return out;
    }

    function success(amount, from, to, leg, method, extra) {
      var out = {
        ok: true,
        from: from,
        to: to,
        amount: amount,
        rate: leg.rate,
        convertedAmount: amount * leg.rate,
        method: method,
        source: leg.source,
        isCrossRate: false,
        isStale: false,
        date: leg.date,
        fetchedAt: now().toISOString()
      };
      if (leg.updatedUtc) out.sourceUpdatedAt = leg.updatedUtc;
      var observed = dayNumber(leg.date);
      var age = observed === null ? null : dayNumber(isoDate(now())) - observed;
      if (age === null || age > 14) {
        out.isStale = true;
        out.staleReason = "old-observation";
        out.staleLabel = "Stale — original rate date " + (leg.date || "unknown");
      }
      if (extra) Object.keys(extra).forEach(function (k) { out[k] = extra[k]; });
      return out;
    }

    function convert(amountInput, fromInput, toInput, opts) {
      opts = opts || {};
      var amount = parseAmount(amountInput);
      var from = normalizeCode(fromInput);
      var to = normalizeCode(toInput);

      if (!isFinite(amount) || amount <= 0) {
        return Promise.resolve(fail("INVALID_AMOUNT", "Enter an amount greater than zero.", { from: from, to: to }));
      }
      if (amount > MAX_AMOUNT) {
        return Promise.resolve(fail("INVALID_AMOUNT", "Amount is too large. Enter an amount up to 1,000,000,000,000,000.", { from: from, to: to }));
      }
      if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) {
        return Promise.resolve(fail("INVALID_CURRENCY", "Choose a valid three-letter currency code for both sides.", { from: from, to: to }));
      }

      if (from === to) {
        return Promise.resolve({
          ok: true, from: from, to: to, amount: amount, rate: 1, convertedAmount: amount,
          method: "same-currency", source: "Same currency (1:1)", isCrossRate: false, isStale: false,
          date: isoDate(now()), fetchedAt: now().toISOString()
        });
      }

      var state = { primaryFailed: false, secondaryFailed: false, crossFailed: false, sawMissing: false };

      function staleOrError() {
        var cached = readPair(from, to);
        if (cached) {
          return {
            ok: true, from: from, to: to, amount: amount, rate: Number(cached.rate),
            convertedAmount: amount * Number(cached.rate),
            method: cached.method, source: cached.source, isCrossRate: !!cached.isCrossRate,
            pivot: cached.pivot || undefined, isStale: true, date: cached.date, fetchedAt: cached.fetchedAt,
            cachedAt: cached.fetchedAt,
            staleLabel: "Cached (Stale) — original rate date " + cached.date
          };
        }
        var anyFailure = state.primaryFailed || state.secondaryFailed || state.crossFailed;
        if (anyFailure && !opts.catalogChecked) {
          return fail("PROVIDER_UNAVAILABLE", "Exchange-rate providers could not be reached and no cached rate is stored for " + from + " → " + to + ". No rate is shown rather than an estimate.", { from: from, to: to });
        }
        if (anyFailure && state.sawMissing === false && !state.knownUnsupported) {
          return fail("PROVIDER_UNAVAILABLE", "Exchange-rate providers could not be reached and no cached rate is stored for " + from + " → " + to + ". No rate is shown rather than an estimate.", { from: from, to: to });
        }
        return fail("UNSUPPORTED_PAIR", "No exchange rate is available for " + from + " → " + to + " from the supported sources. No rate is shown rather than an estimate.", { from: from, to: to });
      }

      return loadSupportedCurrencies().catch(function () { return builtinCatalog(); }).then(function () {
        var known = knownCodes();
        if (!known[from] || !known[to]) {
          state.knownUnsupported = true;
          // Unknown to every catalog: still check the cache, but do not query providers for junk codes.
          return staleOrError();
        }
        return primaryLeg(from, to).then(function (p) {
          if (p.rate) {
            var res = success(amount, from, to, p, "direct");
            savePair(res);
            return res;
          }
          if (p.failed) state.primaryFailed = true; else state.sawMissing = true;
          return secondaryLeg(from, to).then(function (s) {
            if (s.rate) {
              var res2 = success(amount, from, to, s, "direct-secondary");
              savePair(res2);
              return res2;
            }
            if (s.failed) state.secondaryFailed = true; else state.sawMissing = true;
            return usdLegs(from, to).then(function (x) {
              var lf = x.legs.from, lt = x.legs.to;
              if (lf && lt && isPositive(lf.rate) && isPositive(lt.rate)) {
                var dFrom = lf.identity ? lt.date : lf.date;
                var dTo = lt.identity ? lf.date : lt.date;
                if (daysApart(dFrom, dTo) <= 1) {
                  var rate = lt.rate / lf.rate;
                  if (isPositive(rate)) {
                    var srcNames = lf.source === lt.source ? lf.source : lf.source + " + " + lt.source;
                    var viaIdentity = lf.identity || lt.identity;
                    var res3 = success(amount, from, to, {
                      rate: rate,
                      date: olderDate(dFrom, dTo),
                      source: viaIdentity ? srcNames : "Calculated cross-rate via USD (" + srcNames + ")"
                    }, viaIdentity ? (lf.source === SOURCE_PRIMARY && lt.source === SOURCE_PRIMARY ? "direct" : "direct-secondary") : "cross-rate",
                    viaIdentity ? {} : { isCrossRate: true, pivot: "USD", legs: { usdToBase: lf.identity ? 1 : lf.rate, usdToQuote: lt.identity ? 1 : lt.rate, baseDate: dFrom, quoteDate: dTo } });
                    savePair(res3);
                    return res3;
                  }
                } else {
                  state.misaligned = true;
                }
              } else if (x.failed) {
                state.crossFailed = true;
              } else {
                state.sawMissing = true;
              }
              return staleOrError();
            });
          });
        });
      }).catch(function () {
        state.primaryFailed = true;
        return staleOrError();
      });
    }

    function getCachedRate(from, to) {
      return readPair(normalizeCode(from), normalizeCode(to));
    }

    function clearMemo() { memo = {}; catalogPromise = null; }

    return {
      convert: convert,
      loadSupportedCurrencies: loadSupportedCurrencies,
      getCachedRate: getCachedRate,
      getBuiltinCurrencies: function () { return builtinCatalog().currencies; },
      getCurrencyMeta: function (code) {
        var c = normalizeCode(code);
        return BUILTIN[c] ? { code: c, name: BUILTIN[c].name, country: BUILTIN[c].country } : { code: c, name: currencyName(c), country: "" };
      },
      parseAmount: parseAmount,
      clearMemo: clearMemo,
      sources: { primary: SOURCE_PRIMARY, secondary: SOURCE_SECONDARY }
    };
  }

  var defaultEngine = createEngine();
  defaultEngine.createEngine = createEngine;
  defaultEngine.BUILTIN_META = BUILTIN;
  return defaultEngine;
});
