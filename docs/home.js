(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  var CFG = window.SENDRATE_CONFIG || {};
  var ENGINE = window.SENDRATE_ENGINE;
  var FX = window.SendRateFX || null;
  var seq = 0;
  var ALLOWED_LOGO_HOSTS = ["dq8dwmysp7hk1.cloudfront.net", "wise.com"];
  var C = {
    US:"USD", GB:"GBP", CA:"CAD", AU:"AUD", NZ:"NZD",
    DE:"EUR", FR:"EUR", ES:"EUR", IT:"EUR", NL:"EUR", IE:"EUR", PT:"EUR", AT:"EUR", BE:"EUR",
    CH:"CHF", SE:"SEK", NO:"NOK", DK:"DKK", PL:"PLN",
    AE:"AED", SA:"SAR", QA:"QAR", KW:"KWD", OM:"OMR", BH:"BHD",
    JP:"JPY", KR:"KRW", CN:"CNY", HK:"HKD", SG:"SGD", MY:"MYR", TH:"THB", ID:"IDR", PH:"PHP", VN:"VND",
    IN:"INR", NP:"NPR", PK:"PKR", BD:"BDT", LK:"LKR",
    TR:"TRY", EG:"EGP", MA:"MAD", NG:"NGN", GH:"GHS", KE:"KES", ZA:"ZAR",
    BR:"BRL", MX:"MXN", CO:"COP", PE:"PEN", AR:"ARS", CL:"CLP",
    FI:"EUR", GR:"EUR", LU:"EUR", SK:"EUR", SI:"EUR", EE:"EUR", LV:"EUR", LT:"EUR", CY:"EUR", MT:"EUR", HR:"EUR",
    CZ:"CZK", HU:"HUF", RO:"RON", BG:"BGN", IS:"ISK", UA:"UAH", IL:"ILS", JO:"JOD",
    TW:"TWD", MM:"MMK", KH:"KHR", LA:"LAK", MN:"MNT", UZ:"UZS", KZ:"KZT", GE:"GEL",
    TZ:"TZS", UG:"UGX", RW:"RWF", ET:"ETB", SN:"XOF", CI:"XOF", CM:"XAF", TN:"TND", DZ:"DZD",
    // Countries and territories that share a currency already listed above (ISO 4217).
    AD:"EUR", MC:"EUR", SM:"EUR", VA:"EUR", ME:"EUR", AX:"EUR", GF:"EUR", GP:"EUR", MQ:"EUR",
    RE:"EUR", YT:"EUR", BL:"EUR", MF:"EUR", PM:"EUR",
    LI:"CHF",
    BF:"XOF", BJ:"XOF", GW:"XOF", ML:"XOF", NE:"XOF", TG:"XOF",
    CF:"XAF", CG:"XAF", GA:"XAF", GQ:"XAF", TD:"XAF",
    AI:"XCD", DM:"XCD", GD:"XCD", KN:"XCD", LC:"XCD", MS:"XCD", VC:"XCD",
    AS:"USD", GU:"USD", MP:"USD", PR:"USD", VI:"USD", VG:"USD", TC:"USD", FM:"USD", MH:"USD",
    PW:"USD", TL:"USD", BQ:"USD",
    CK:"NZD", NU:"NZD", TK:"NZD", NR:"AUD",
    GL:"DKK", NC:"XPF", WF:"XPF", FK:"FKP", SX:"XCG", PS:"ILS",
    UY:"UYU", PY:"PYG", BO:"BOB", EC:"USD", PA:"USD", SV:"USD", CR:"CRC", GT:"GTQ", DO:"DOP", JM:"JMD", TT:"TTD"
  };
  var POPULAR_CORRIDORS = [
    { sc: "US", tc: "IN", from: "USD", to: "INR", amount: 1000, label: "USA → India" },
    { sc: "GB", tc: "NP", from: "GBP", to: "NPR", amount: 1000, label: "UK → Nepal" },
    { sc: "US", tc: "MX", from: "USD", to: "MXN", amount: 1000, label: "USA → Mexico" },
    { sc: "US", tc: "PH", from: "USD", to: "PHP", amount: 1000, label: "USA → Philippines" },
    { sc: "GB", tc: "NG", from: "GBP", to: "NGN", amount: 1000, label: "UK → Nigeria" },
    { sc: "US", tc: "NP", from: "USD", to: "NPR", amount: 1000, label: "USA → Nepal" },
    { sc: "DE", tc: "IN", from: "EUR", to: "INR", amount: 1000, label: "Germany → India" },
    { sc: "AU", tc: "IN", from: "AUD", to: "INR", amount: 1000, label: "Australia → India" }
  ];
  var CUR_SYMBOLS = {
    USD: "$", GBP: "£", EUR: "€", CAD: "CA$", AUD: "A$", NZD: "NZ$",
    INR: "₹", NPR: "Rs ", PKR: "PKR ", BDT: "৳", LKR: "LKR ",
    JPY: "¥", CNY: "¥", KRW: "₩", HKD: "HK$", SGD: "S$", MYR: "RM ", THB: "฿", IDR: "Rp ", PHP: "₱", VND: "₫",
    AED: "AED ", QAR: "QAR ", SAR: "SAR ", KWD: "KWD ", OMR: "OMR ", BHD: "BHD ",
    CHF: "CHF ", SEK: "SEK ", NOK: "NOK ", DKK: "DKK ", PLN: "zł", TRY: "₺",
    ZAR: "R ", NGN: "₦", KES: "KSh ", GHS: "GH₵", EGP: "E£", MAD: "MAD ",
    BRL: "R$", MXN: "MX$", COP: "COP ", PEN: "S/ ", ARS: "ARS ", CLP: "CLP "
  };
  var CUR_TO_COUNTRY = {};
  Object.keys(C).forEach(function (cc) {
    var code = C[cc];
    if (!CUR_TO_COUNTRY[code]) CUR_TO_COUNTRY[code] = cc;
  });
  // Universal catalog: every currency known to the FX engine gets a country, so any
  // supported currency can be chosen on either side (not only the 53 remittance countries).
  var CUR_META = {};
  var fxCatalog = [];
  if (FX && typeof FX.getBuiltinCurrencies === "function") {
    FX.getBuiltinCurrencies().forEach(function (m) {
      CUR_META[m.code] = m;
      if (m.country && !C[m.country]) C[m.country] = m.code;
      if (m.country && !CUR_TO_COUNTRY[m.code]) CUR_TO_COUNTRY[m.code] = m.country;
    });
  }
  var names = new Intl.DisplayNames(["en"], { type: "region" });
  var cur = new Intl.DisplayNames(["en"], { type: "currency" });

  var currentList = [];
  var currentMeta = null;
  var currentSort = "payout";
  var currentRefRate = null;
  var currentRefSource = "";
  var currentFilter = "all";
  var currentPayout = "all";
  var lastRouteKey = "";
  var autoRefreshEnabled = true;
  var autoRefreshTimer = null;
  var MAX_AMOUNT = 1000000000;

  function flag(c) {
    if (!c || !/^[A-Z]{2}$/.test(c)) return "🌐";
    return String.fromCodePoint(127397 + c.charCodeAt(0), 127397 + c.charCodeAt(1));
  }
  function regionName(c) {
    if (!c) return "";
    try { var n = names.of(c); return n && n !== c ? n : c; } catch (e) { return c; }
  }
  function currencyName(code) {
    if (CUR_META[code] && CUR_META[code].name) return CUR_META[code].name;
    try { var n = cur.of(code); return n && n !== code ? n : code; } catch (e) { return code; }
  }
  function countryForCurrency(code) {
    if (CUR_TO_COUNTRY[code]) return CUR_TO_COUNTRY[code];
    if (CUR_META[code] && CUR_META[code].country) return CUR_META[code].country;
    return "";
  }
  function ensureOption(sel, value, text) {
    if (!sel || !value) return;
    for (var i = 0; i < sel.options.length; i++) if (sel.options[i].value === value) return;
    opt(sel, value, text);
  }
  function ensureCountry(cc) {
    if (!cc) return;
    if (!C[cc]) {
      var found = Object.keys(CUR_META).filter(function (k) { return CUR_META[k].country === cc; })[0];
      if (found) C[cc] = found;
    }
    var label = flag(cc) + " " + regionName(cc);
    ensureOption($("fromCountry"), cc, label);
    ensureOption($("toCountry"), cc, label);
  }
  function ensureCurrency(code) {
    if (!code) return;
    ensureOption($("fromCur"), code, code);
    ensureOption($("toCur"), code, code);
    if (!CUR_TO_COUNTRY[code]) {
      var cc = countryForCurrency(code);
      if (cc) CUR_TO_COUNTRY[code] = cc;
    }
  }
  function fmtRate(n) {
    var v = Number(n);
    if (!isFinite(v)) return "—";
    if (v !== 0 && Math.abs(v) < 0.0001) {
      return v.toLocaleString("en-US", { maximumSignificantDigits: 6 });
    }
    var digits = v >= 1000 ? 2 : v >= 1 ? 4 : 6;
    return v.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: digits });
  }
  /* ISO 4217 minor units. Currencies not listed here use two decimal places.
     Some locale conventions display fewer decimals, but ISO precision avoids
     dropping fractional amounts from currencies such as PKR and IDR. */
  var MINOR_UNITS = {};
  [["BIF CLP DJF GNF ISK JPY KMF KRW PYG RWF UGX UYI VND VUV XAF XOF XPF", 0],
   ["BHD IQD JOD KWD LYD OMR TND", 3],
   ["CLF UYW", 4]].forEach(function (group) {
    group[0].split(" ").forEach(function (c) { MINOR_UNITS[c] = group[1]; });
  });
  function currencyDigits(code) {
    return Object.prototype.hasOwnProperty.call(MINOR_UNITS, code) ? MINOR_UNITS[code] : 2;
  }
  function fmtConverted(n, code) {
    var v = Number(n);
    if (!isFinite(v)) return "—";
    var digits = currencyDigits(code);
    if (v !== 0 && Math.abs(v) < 1) {
      if (Math.abs(v) < 0.000001) {
        return v.toLocaleString("en-US", { maximumSignificantDigits: 6 }) + " " + code;
      }
      return v.toLocaleString("en-US", { minimumFractionDigits: Math.min(2, digits), maximumFractionDigits: 6 }) + " " + code;
    }
    return v.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }) + " " + code;
  }
  function num(n) {
    var v = Number(n);
    if (v !== 0 && Math.abs(v) < 0.000001) return v.toLocaleString("en-US", { maximumSignificantDigits: 6 });
    return v.toLocaleString("en-US", { maximumFractionDigits: v < 1 ? 6 : 2 });
  }
  function money(n, code) {
    var v = Number(n);
    var digits = currencyDigits(code);
    if (digits === 2 || (v !== 0 && Math.abs(v) < 1 && digits === 0)) return num(n);
    return v.toLocaleString("en-US", { maximumFractionDigits: digits });
  }
  function parseAmt(v) {
    var clean = String(v == null ? "" : v).trim().replace(/[\u0966-\u096F]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); });
    if (clean.indexOf(",") !== -1) {
      if (!/^-?(?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3})(?:\.\d*)?$/.test(clean)) return NaN;
      clean = clean.replace(/,/g, "");
    }
    if (!/^-?(?:\d+(?:\.\d*)?|\.\d+)$/.test(clean)) return NaN;
    return Number(clean);
  }
  function opt(sel, value, text) {
    var o = document.createElement("option");
    o.value = value;
    o.textContent = text;
    sel.appendChild(o);
  }
  function el(tag, text, parent, cls) {
    var e = document.createElement(tag);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }
  function safeLogoUrl(u) {
    if (!u || typeof u !== "string") return "";
    try {
      var parsed = new URL(u);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
      if (ALLOWED_LOGO_HOSTS.indexOf(parsed.hostname) === -1) return "";
      return parsed.href;
    } catch (e) {
      return "";
    }
  }
  function formatTimestamp(isoStr) {
    if (!isoStr) return "—";
    if (/^\d{4}-\d{2}-\d{2}$/.test(isoStr)) return isoStr;
    var d = new Date(isoStr);
    return isNaN(d.getTime()) ? "Not disclosed" : d.toLocaleString(undefined, { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" });
  }
  function formatFullTimestamp(isoStr) {
    if (!isoStr) return "—";
    var d = new Date(isoStr);
    return isNaN(d.getTime()) ? "Not disclosed" : d.toLocaleString();
  }
  function isBankItem(item) {
    return item && item.institutionType === "bank";
  }
  function makeAvatar(name, logos, alias) {
    var box = el("span", "", null, "provider-avatar");
    var brands = CFG.providerBrands || {};
    var key = String(alias || "").toLowerCase();
    var brand = brands[key] || null;
    var initials = brand ? brand.initials : String(name || "?").replace(/[^A-Za-z0-9]/g, "").slice(0, 2).toUpperCase();
    if (brand) {
      box.style.background = brand.bg;
      box.style.color = brand.fg;
      box.style.borderColor = "transparent";
    }
    var circleLogo = logos && logos.circle;
    var normalLogo = logos && logos.normal;
    var src = safeLogoUrl((circleLogo && (circleLogo.svgUrl || circleLogo.pngUrl)) || (normalLogo && (normalLogo.svgUrl || normalLogo.pngUrl)));
    if (src) {
      var img = document.createElement("img");
      img.src = src;
      img.alt = "";
      img.width = 24;
      img.height = 24;
      img.loading = "eager";
      box.classList.add("provider-avatar-logo");
      box.style.background = "#ffffff";
      box.style.color = "#0f3d3e";
      img.onerror = function () {
        box.classList.remove("provider-avatar-logo");
        if (brand) { box.style.background = brand.bg; box.style.color = brand.fg; }
        box.textContent = initials;
      };
      box.appendChild(img);
    } else {
      box.textContent = initials;
    }
    return box;
  }

  function formatCurAmount(amount, currencyCode) {
    var sym = CUR_SYMBOLS[currencyCode];
    if (sym) return sym + money(amount, currencyCode);
    return money(amount, currencyCode) + " " + currencyCode;
  }

  function updatePresetChips(currencyCode, activeAmt) {
    var sym = CUR_SYMBOLS[currencyCode] || (currencyCode + " ");
    if ($("from-symbol")) {
      $("from-symbol").textContent = sym.trim();
    }
    var wrap = $("amount-presets");
    if (!wrap) return;
    Array.prototype.forEach.call(wrap.querySelectorAll(".preset-chip"), function (btn) {
      var val = Number(btn.getAttribute("data-amount"));
      btn.textContent = sym + val.toLocaleString("en-US");
      var isAct = Math.abs(Number(activeAmt) - val) < 0.001;
      btn.classList.toggle("active", isAct);
      btn.setAttribute("aria-pressed", isAct ? "true" : "false");
    });
  }

  function own(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function knownCountry(code) { return !!code && own(C, code) && !!C[code]; }
  function knownCurrency(code) {
    return !!code && (own(CUR_META, code) || Object.keys(C).some(function (cc) { return C[cc] === code; }));
  }
  function quoteTime(item) { return item.quoteTimestamp || item.quotedAt || null; }
  function timeText(item) {
    var t = quoteTime(item);
    return t ? formatTimestamp(t) : "Not disclosed";
  }
  function makeTime(item, parent, prefix) {
    var t = quoteTime(item);
    var node = el("time", (prefix || "") + timeText(item), parent, "updated-time");
    if (t && !isNaN(Date.parse(t))) {
      node.setAttribute("datetime", new Date(t).toISOString());
      node.title = formatFullTimestamp(t);
    }
    return node;
  }
  function methodText(item) { return ENGINE.payoutLabel(ENGINE.quotePayouts(item)); }
  function officialLink(item) { return ENGINE.verifiedProviderUrl(item.providerId || item.alias, item.officialUrl || "") && item.officialUrl
    ? ENGINE.verifiedProviderUrl(item.providerId || item.alias, item.officialUrl) : ""; }
  function formatMinutes(mins) {
    if (mins < 1) return "1 min";
    if (mins < 60) return Math.round(mins) + " min";
    if (mins < 2880) return Math.round(mins / 60) + " h";
    return Math.round(mins / 1440) + " days";
  }
  function deliveryText(item) {
    return (item.deliveryEstimate && item.deliveryEstimate.label) || "Not disclosed";
  }

  /* A quote is labelled "Live" only when the provider's own quote time (Wise dateCollected)
     is recent. Cut-off: 6 hours. Wise describes its comparison quotes as collected roughly hourly,
     so 6 hours allows normal collection delays but excludes quotes many hours old. A quote with no
     valid quote time, or a quote time more than 1 hour in the future, is never labelled Live. */
  var LIVE_QUOTE_MAX_AGE_MS = 6 * 60 * 60 * 1000;
  var QUOTE_TIME_FUTURE_TOLERANCE_MS = 60 * 60 * 1000;
  function quoteTimeState(item) {
    var t = quoteTime(item);
    var ms = typeof t === "string" && t ? Date.parse(t) : NaN;
    if (!isFinite(ms)) return "unknown";
    var age = Date.now() - ms;
    if (age < -QUOTE_TIME_FUTURE_TOLERANCE_MS) return "unknown";
    return age <= LIVE_QUOTE_MAX_AGE_MS ? "recent" : "older";
  }
  function isLiveQuote(item) {
    return !!item && item.freshness === "live" && !item.isStale && quoteTimeState(item) === "recent";
  }

  function dataStatusMeta(item) {
    if (item.dataType === "official_bank_published_rate") {
      return { label: "Official bank-published rate", cls: "qbadge qbadge-official" };
    }
    if (item.dataType === "indicative_market_reference") {
      return { label: "Indicative market reference", cls: "qbadge qbadge-ref" };
    }
    if (item.freshness === "stale" || item.isStale) {
      return {
        label: item.institutionType === "bank" ? "Stale cached bank quote" : "Stale cached quote",
        cls: "qbadge qbadge-cached qbadge-stale"
      };
    }
    if (item.freshness === "cached") {
      return {
        label: item.institutionType === "bank" ? "Cached bank quote" : "Cached quote",
        cls: "qbadge qbadge-cached"
      };
    }
    if (item.freshness !== "live") {
      return { label: "Quote status unavailable", cls: "qbadge qbadge-ref" };
    }
    var bank = item.dataType === "bank_transfer_quote" || item.institutionType === "bank";
    var timeState = quoteTimeState(item);
    if (timeState === "unknown") {
      return { label: (bank ? "Bank quote" : "Provider quote") + " · quote time not disclosed", cls: "qbadge qbadge-cached" };
    }
    if (timeState === "older") {
      return { label: (bank ? "Earlier bank quote" : "Earlier provider quote") + " · over 6 hours old", cls: "qbadge qbadge-cached" };
    }
    if (bank) {
      return { label: "Live bank quote", cls: "qbadge qbadge-bank" };
    }
    return { label: "Live provider quote", cls: "qbadge qbadge-live" };
  }

  // Populate country and currency selectors
  var countryCodes = Object.keys(C).sort(function (a, b) {
    return names.of(a).localeCompare(names.of(b));
  });
  countryCodes.forEach(function (code) {
    var label = flag(code) + " " + names.of(code);
    opt($("fromCountry"), code, label);
    opt($("toCountry"), code, label);
  });

  var curCodes = Array.from(new Set(Object.values(C).concat(Object.keys(CUR_META)))).sort();
  curCodes.forEach(function (code) {
    opt($("fromCur"), code, code);
    opt($("toCur"), code, code);
  });

  var defaultSend = "US", defaultReceive = "NP";
  function setUrlNotice(msg) {
    var box = $("url-notice");
    if (!box) return;
    if (!msg) { box.hidden = true; box.textContent = ""; return; }
    box.hidden = false;
    box.textContent = msg;
  }

  function applyRouteFromUrl(searchStr) {
    var q = new URLSearchParams(searchStr || "");
    var invalidNotes = [];
    function parseCode(key, re, label) {
      var raw = q.get(key);
      if (raw === null || String(raw).trim() === "") return null;
      var v = String(raw).trim().toUpperCase();
      if (re.test(v)) return v;
      invalidNotes.push(label + " (" + String(raw).slice(0, 30) + ")");
      return "";
    }
    // Accept currency-pair links used by the converter pages when canonical parameters are absent.
    [["from", "sc"], ["to", "tc"]].forEach(function (pair) {
      if (!q.has(pair[1]) && q.has(pair[0]) && /^[A-Za-z]{3}$/.test(q.get(pair[0]) || "")) q.set(pair[1], q.get(pair[0]));
    });
    var sendParam = parseCode("send", /^[A-Z]{2}$/, "sending country");
    var recvParam = parseCode("receive", /^[A-Z]{2}$/, "receiving country");
    var scParam = parseCode("sc", /^[A-Z]{3}$/, "sending currency");
    var tcParam = parseCode("tc", /^[A-Z]{3}$/, "receiving currency");

    function resolveSide(countryParam, curParam, defCountry) {
      var country = countryParam && /^[A-Z]{2}$/.test(countryParam) ? countryParam : "";
      var currency = curParam && /^[A-Z]{3}$/.test(curParam) ? curParam : "";
      if (country && !knownCountry(country)) {
        var matchCur = Object.keys(CUR_META).filter(function (k) { return CUR_META[k].country === country; })[0];
        if (matchCur) C[country] = matchCur;
      }
      if (currency && !knownCurrency(currency)) {
        invalidNotes.push("currency " + currency);
        currency = "";
      }
      if (country && !knownCountry(country) && currency) {
        invalidNotes.push("country " + country);
        country = "";
      }
      if (!currency) {
        if (country && C[country]) {
          currency = C[country];
        } else {
          if (country && !C[country]) invalidNotes.push("country " + country);
          country = defCountry;
          currency = C[defCountry];
        }
      }
      if (!country) country = countryForCurrency(currency) || defCountry;
      if (!countryParam && C[country] && C[country] !== currency && countryForCurrency(currency)) {
        country = countryForCurrency(currency);
      }
      return { country: country, currency: currency };
    }

    var fromSide = resolveSide(sendParam, scParam, defaultSend);
    var toSide = resolveSide(recvParam, tcParam, defaultReceive);
    ensureCountry(fromSide.country);
    ensureCountry(toSide.country);
    ensureCurrency(fromSide.currency);
    ensureCurrency(toSide.currency);
    $("fromCountry").value = fromSide.country;
    $("toCountry").value = toSide.country;
    $("fromCur").value = fromSide.currency;
    $("toCur").value = toSide.currency;
    if (!$("fromCountry").value) { ensureCountry(defaultSend); $("fromCountry").value = defaultSend; }
    if (!$("toCountry").value) { ensureCountry(defaultReceive); $("toCountry").value = defaultReceive; }

    var amountParam = q.get("amount");
    if (amountParam === null || String(amountParam).trim() === "") {
      $("amount").value = "1000";
    } else {
      var aInit = parseAmt(amountParam);
      if (aInit > 0 && isFinite(aInit) && aInit <= MAX_AMOUNT) {
        $("amount").value = String(amountParam).trim().replace(/,/g, "");
      } else {
        $("amount").value = String(amountParam);
      }
    }
    setUrlNotice(invalidNotes.length ? "Some link parameters were invalid (" + invalidNotes.join(", ") + ") and fell back to supported defaults." : "");
  }

  // URL params ALWAYS take priority over any saved state or defaults.
  applyRouteFromUrl(location.search);

  // Popular corridor cards
  var popBox = $("popular-corridors");
  if (popBox) {
    POPULAR_CORRIDORS.forEach(function (p) {
      var btn = el("button", "", popBox, "corridor-chip");
      btn.type = "button";
      el("span", flag(p.sc) + " → " + flag(p.tc) + "  " + p.label, btn, "corridor-title");
      el("span", num(p.amount) + " " + p.from + " → " + p.to, btn, "corridor-sub");
      btn.addEventListener("click", function () {
        $("fromCountry").value = p.sc;
        $("toCountry").value = p.tc;
        $("fromCur").value = p.from;
        $("toCur").value = p.to;
        $("amount").value = String(p.amount);
        updatePresetChips(p.from, p.amount);
        compare(false, { historyMode: "push" });
        var target = $("compare");
        if (target && target.scrollIntoView) target.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });
  }

  // Swap button
  if ($("swap-route")) {
    $("swap-route").addEventListener("click", function () {
      var fc = $("fromCountry").value, tc = $("toCountry").value;
      var fcur = $("fromCur").value, tcur = $("toCur").value;
      $("fromCountry").value = tc;
      $("toCountry").value = fc;
      $("fromCur").value = tcur;
      $("toCur").value = fcur;
      updatePresetChips(tcur, parseAmt($("amount").value));
      compare(false, { historyMode: "push" });
    });
  }

  function reset() {
    seq++;
    $("results").textContent = "";
    $("ref").textContent = "";
    if ($("receive-preview") && !$("fx-strip")) {
      $("receive-preview").textContent = "…";
      $("receive-preview").title = "";
    }
    if ($("best-offer")) { $("best-offer").hidden = true; $("best-offer").textContent = ""; }
    if ($("calc-toolbar")) $("calc-toolbar").hidden = true;
    if ($("directory-providers")) { $("directory-providers").hidden = true; $("directory-providers").textContent = ""; }
    if ($("route-empty-disclosure")) { $("route-empty-disclosure").hidden = true; $("route-empty-disclosure").textContent = ""; }
    if ($("checked-sources")) { $("checked-sources").hidden = true; $("checked-sources").open = false; $("checked-sources-body").textContent = ""; }
    currentList = [];
    currentMeta = null;
    disablePayoutFilter("Payout options appear when verified quotes are available for this route.");
  }

  function disablePayoutFilter(message) {
    var payoutSelect = $("payout-filter");
    if (payoutSelect) {
      payoutSelect.textContent = "";
      opt(payoutSelect, "all", "Payout options unavailable");
      payoutSelect.value = "all";
      payoutSelect.disabled = true;
    }
    var payoutNote = $("payout-filter-note");
    if (payoutNote) {
      payoutNote.hidden = false;
      payoutNote.textContent = message;
    }
    setPayoutFilterVisible(false);
  }

  // The payout method selector is shown only when quotes disclose payout methods to choose from.
  function setPayoutFilterVisible(visible) {
    var wrap = $("payout-filter-wrap");
    var row = wrap && wrap.closest ? (wrap.closest(".mf-payout-row") || wrap) : wrap;
    if (row) row.hidden = !visible;
  }

  function sortItems(list, mode) {
    return list.slice().sort(function (a, b) {
      if (mode === "fee") return a.transferFee - b.transferFee || b.recipientGets - a.recipientGets;
      if (mode === "rate") return b.exchangeRate - a.exchangeRate || b.recipientGets - a.recipientGets;
      if (mode === "speed") {
        var am = (a.deliveryEstimate && a.deliveryEstimate.minMinutes != null) ? a.deliveryEstimate.minMinutes : 1e9;
        var bm = (b.deliveryEstimate && b.deliveryEstimate.minMinutes != null) ? b.deliveryEstimate.minMinutes : 1e9;
        return am - bm || b.recipientGets - a.recipientGets;
      }
      return b.recipientGets - a.recipientGets;
    });
  }

  function filterItems(list, filterMode) {
    return ENGINE.filterPayouts(filterProviderType(list, filterMode), currentPayout);
  }

  function filterProviderType(list, filterMode) {
    if (filterMode === "bank") return list.filter(isBankItem);
    if (filterMode === "transfer") return list.filter(function (x) { return !isBankItem(x); });
    if (filterMode === "fast") {
      return list.filter(function (x) {
        var m = x.deliveryEstimate ? x.deliveryEstimate.minMinutes : null;
        return m !== null && m <= 60;
      });
    }
    return list;
  }

  function renderSourceStatuses(statuses) {
    var box = $("source-pills");
    if (!box) return;
    box.textContent = "";
    (statuses || []).filter(function (st) {
      return st.category !== "partner_only";
    }).forEach(function (st) {
      var normCls = (st.status === "live" || st.status === "ok") ? "ok"
        : st.status === "cached" ? "cached"
        : (st.status === "unsupported-corridor" || st.status === "empty") ? "empty"
        : st.status === "rate_limited" ? "rate_limited"
        : "error";
      var pill = el("span", "", box, "source-pill source-pill-" + normCls);
      var tag = (st.status === "ok" || st.status === "live") ? "Live"
        : st.status === "cached" ? "Cached"
        : st.status === "stale" ? "Cached (Stale)"
        : (st.status === "empty" || st.status === "unsupported-corridor") ? "No pair data"
        : st.status === "rate_limited" ? "Unavailable"
        : "Unavailable";
      pill.textContent = st.label + " · " + tag + (st.quoteCount > 0 ? " (" + st.quoteCount + ")" : "");
      pill.title = (st.detail || "") + " · Checked " + formatFullTimestamp(st.retrievedAt);
    });
  }

  function renderRouteEmptyDisclosure(reason, sc, tc, s, t) {
    var box = $("route-empty-disclosure");
    if (!box) return;
    box.textContent = "";
    var details = el("details", "", box, "why-no-providers");
    el("summary", "Why no providers?", details, "why-no-providers-summary");
    var body = el("div", "", details, "why-no-providers-body");
    var msg = "";
    if (reason === "invalid-currency-combination") {
      msg = s === t
        ? "Sending and receiving currencies are the same (" + s + "), so no cross-currency transfer quote is required."
        : "This currency combination is not valid for international transfer quotes.";
    } else if (reason === "provider-api-unavailable") {
      msg = "Our connected live quote feed could not be reached right now. Your indicative market reference conversion is still shown above — please try refreshing in a moment.";
    } else if (reason === "quote-temporarily-unavailable") {
      msg = "Live transfer quotes are temporarily rate-limited or unavailable for this route. Please try again shortly.";
    } else {
      msg = "SendRate only shows providers that return a verified live quote for " + regionName(sc) + " (" + s + ") → " + regionName(tc) + " (" + t + "). None of our currently connected live quote feeds support this corridor, and we never display unverified or estimated provider quotes.";
    }
    el("p", msg, body);
    box.hidden = false;
  }

  function renderCheckedSources(payload, list, sc, tc, s, t) {
    var target = $("checked-sources");
    var body = $("checked-sources-body");
    if (!target || !body) return;
    body.textContent = "";
    var ul = el("ul", "", body, "checked-sources-list");
    var live = Object.create(null);
    list.forEach(function (q) { live[String(q.providerId || q.alias).toLowerCase()] = q; });
    var statuses = payload.providerStatuses || [];
    var byId = Object.create(null);
    statuses.forEach(function (o) { if (o && o.providerId) byId[String(o.providerId).toLowerCase()] = o; });
    var db = ENGINE.getProviderDb();
    var entries = [];
    var seen = Object.create(null);
    var partners = Object.create(null);
    (ENGINE.PARTNER_ONLY_PROVIDERS || []).forEach(function (p) { partners[p.id] = p; });

    function add(id, name) {
      id = String(id || "").toLowerCase();
      if (!id || seen[id]) return;
      seen[id] = true;
      var q = live[id], o = byId[id];
      var label, state;
      if (q) {
        state = q.freshness;
        label = dataStatusMeta(q).label;
      } else if (partners[id] || (o && o.status === "requires-partnership")) {
        state = "partner-only";
        label = "Partner-only — no authorized quote feed";
      } else if (o && ["temporarily-unavailable", "api-error", "error", "rate_limited"].indexOf(o.status) !== -1) {
        state = "unavailable";
        label = "Unavailable — quote service could not be checked";
      } else {
        state = "unavailable";
        label = "Unavailable — no verified quote for this route";
      }
      if (q && partners[id]) label += " (via " + (q.source || "connected quote feed") + ")";
      entries.push({ name: name || id, label: label, state: state, id: id });
    }
    list.forEach(function (q) { add(q.providerId || q.alias, q.name || q.provider); });
    ((db && db.providers) || []).forEach(function (p) {
      var source = String(p.apiIntegrationStatus || "");
      if (source === "requires-partnership" && !partners[p.id]) partners[p.id] = p;
      if (partners[p.id] || byId[p.id] || live[p.id]) add(p.id, p.name);
    });
    statuses.forEach(function (o) { if (o) add(o.providerId, o.provider); });
    Object.keys(partners).forEach(function (id) { add(id, partners[id].name); });

    // In the empty state, keep the explanation together inside "Why no providers?".
    var destination = !list.length ? document.querySelector("#route-empty-disclosure .why-no-providers-body") : null;
    el("p", "Sources checked for " + regionName(sc) + " (" + s + ") → " + regionName(tc) + " (" + t + "). Market reference rates are indicative and are never ranked as transfer offers.", body);
    entries.forEach(function (e) {
      var li = el("li", "", ul);
      li.setAttribute("data-state", e.state);
      el("strong", e.name, li);
      el("span", " — " + e.label, li);
    });
    if (destination) {
      while (body.firstChild) destination.appendChild(body.firstChild);
      target.hidden = true;
    } else {
      target.hidden = !list.length;
    }
  }

  function renderReferenceRates(refs, amt, s, t) {
    var box = $("ref");
    currentRefRate = null;
    currentRefSource = "";
    if (!box) return;
    box.textContent = "";
    if (!refs || !refs.length) return;
    var bench = refs.filter(function (x) { return x.alias === "frankfurter" && x.exchangeRate > 0; })[0] || refs[0];
    if (bench && bench.exchangeRate > 0) { currentRefRate = bench.exchangeRate; currentRefSource = bench.source || "indicative mid-market"; }
    refs.forEach(function (r) {
      var chip = el("div", "", box, "ref-chip");
      var badge = dataStatusMeta(r);
      el("span", badge.label, chip, badge.cls);
      el("span", "1 " + s + " = " + num(r.exchangeRate) + " " + t, chip, "ref-rate");
      el("span", "≈ " + money(r.recipientGets, t) + " " + t + " · " + r.source, chip, "ref-meta");
      chip.title = "Source: " + r.source + " (" + r.quoteTimestamp + "). Reference benchmark — not a customer transfer quote.";
    });
  }

  function renderStatusChips(list, sc, tc, s, t, generatedAt, cachedCount) {
    var box = $("status");
    if (!box) return;
    box.textContent = "";
    box.classList.remove("status-dup-empty");
    var bankCount = list.filter(isBankItem).length;
    var trCount = list.length - bankCount;
    var lead = el("span", "", box, "status-chip status-chip-live");
    el("span", "", lead, "status-dot");
    var staleCount = list.filter(function (x) { return x.freshness === "stale" || x.isStale; }).length;
    if (staleCount) lead.className = "status-chip status-chip-stale";
    el("span", list.length + " verified quote" + (list.length === 1 ? "" : "s"), lead);
    el("span", trCount + " transfer service" + (trCount === 1 ? "" : "s") + " · " + bankCount + " bank" + (bankCount === 1 ? "" : "s"), box, "status-chip");
    el("span", "Checked " + formatTimestamp(generatedAt), box, "status-chip status-chip-muted");
    if (staleCount) {
      el("span", "Stale quotes: these quotes were retrieved more than 30 minutes ago or are fallback data and may have changed.", box, "status-chip status-chip-stale");
    } else if (cachedCount) {
      el("span", "Cached quotes — saved less than 5 minutes ago", box, "status-chip status-chip-muted");
    }
  }

  function renderLoadingSkeleton() {
    var box = $("results");
    if (!box) return;
    box.textContent = "";
    var wrap = el("div", "", box, "skeleton-wrap");
    wrap.setAttribute("aria-hidden", "true");
    for (var i = 0; i < 4; i++) {
      var row = el("div", "", wrap, "skeleton-row");
      el("div", "", row, "sk-bar sk-prov");
      el("div", "", row, "sk-bar sk-num");
      el("div", "", row, "sk-bar sk-pay");
      el("div", "", row, "sk-bar sk-btn");
    }
  }

  function renderBestOffer(sortedByPayout, meta) {
    var box = $("best-offer");
    if (!box) return;
    box.textContent = "";
    if (!sortedByPayout.length) { box.hidden = true; return; }
    box.hidden = false;

    var ranked = sortedByPayout.slice().sort(function (a, b) { return b.recipientGets - a.recipientGets; });
    var top = ranked[0];
    var topStale = top.freshness === "stale" || top.isStale;
    var nextBest = ranked.slice(1).filter(function (q) {
      return !!(q.freshness === "stale" || q.isStale) === !!topStale;
    })[0] || null;
    var diff = nextBest ? Math.round((top.recipientGets - nextBest.recipientGets) * 100) / 100 : 0;
    var totalCost = typeof top.totalCost === "number" ? top.totalCost : meta.amt;
    var topBadge = dataStatusMeta(top);
    var fee = typeof top.transferFee === "number" ? top.transferFee : 0;
    var feeCur = top.feeCurrency || meta.s;

    // Four summary cells, all describing the same best verified quote.
    var bar = el("div", "", box, "qs-bar");
    bar.setAttribute("data-provider", top.providerId || top.alias || "");
    function cell(label, value, sub, cls) {
      var c = el("div", "", bar, "qs-cell " + cls);
      el("span", label, c, "qs-label");
      el("strong", value, c, "qs-value");
      if (sub) el("span", sub, c, "qs-sub");
      return c;
    }
    cell("You send", num(meta.amt) + " " + meta.s, names.of(meta.sc) + " → " + names.of(meta.tc), "qs-send");
    var gets = cell("Recipient gets", money(top.recipientGets, meta.t) + " " + meta.t, "", "qs-gets");
    if (nextBest && diff > 0.01) {
      el("span", "Saves " + money(diff, meta.t) + " " + meta.t + " vs next-best offer (" + nextBest.name + ")", gets, "summary-diff qs-sub");
    }
    cell("Exchange rate", "1 " + meta.s + " = " + num(top.exchangeRate) + " " + meta.t, top.name + " rate", "qs-rate");
    var feeText = num(fee) + " " + feeCur;
    var feePct = feeCur === meta.s && meta.amt > 0 ? " (" + (Math.round(fee / meta.amt * 10000) / 100) + "%)" : "";
    cell("Total fees", feeText + feePct, fee <= 0 ? "Transfer fee: none upfront" : "Transfer fee", "qs-fees");

    // Best-deal details for that same quote: provider, delivery, payout method, source, time and CTA.
    var deal = el("div", "", box, "qs-deal");
    var prov = el("div", "", deal, "qs-deal-provider");
    prov.appendChild(makeAvatar(top.name, top.logos, top.alias));
    var pt = el("div", "", prov, "qs-deal-titles");
    el("span", topStale ? "★ Best saved quote" : "★ Best payout", pt, "qs-deal-eyebrow");
    el("h2", top.name, pt, "summary-title");
    el("span", topStale ? "Saved quote — confirm with provider" : "Verified quote · highest payout", pt, "qs-deal-sub");

    var facts = el("dl", "", deal, "qs-deal-facts");
    function fact(label, value) {
      var d = el("div", "", facts, "qs-fact");
      el("dt", label, d);
      el("dd", value, d);
    }
    fact("Estimated delivery", deliveryText(top));
    fact("Payout method", methodText(top));
    fact("Total cost", num(totalCost) + " " + meta.s);
    var st = el("div", "", facts, "qs-fact qs-fact-status");
    el("dt", "Quote status", st);
    var dd = el("dd", "", st);
    el("span", topBadge.label, dd, topBadge.cls);
    var src = el("div", "", dd, "qs-source");
    el("span", (top.source || "Quote source") + " · ", src);
    makeTime(top, src, "Quote: ");

    var cta = el("div", "", deal, "qs-deal-cta");
    var bestUrl = officialLink(top);
    if (bestUrl) {
      var link = el("a", "", cta, "btn-gold-cta");
      el("span", "Continue to provider", link);
      el("span", "→", link, "cta-arrow");
      link.href = bestUrl;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.setAttribute("aria-label", "Continue to provider: " + top.name);
    } else {
      el("span", "Official link unavailable", cta, "summary-sub");
    }
  }
  function syncPayoutFilter() {
    var select = $("payout-filter");
    if (!select) return;
    var available = ENGINE.availablePayouts(currentList);
    if (!available.length) {
      currentPayout = "all";
      disablePayoutFilter(currentList.length
        ? "Payout methods were not disclosed by the current quotes. Check with the provider before sending."
        : "Payout options appear when verified quotes are available for this route.");
      return;
    }
    if (currentPayout !== "all" && available.indexOf(currentPayout) === -1) currentPayout = "all";
    select.textContent = "";
    opt(select, "all", "All payout methods");
    available.forEach(function (m) {
      var count = ENGINE.filterPayouts(currentList, m).length;
      opt(select, m, ENGINE.payoutLabel([m]) + " (" + count + ")");
    });
    select.value = currentPayout;
    select.disabled = available.length === 0;
    setPayoutFilterVisible(available.length > 0);
    var note = $("payout-filter-note");
    if (note) {
      note.hidden = available.length > 0;
      note.textContent = available.length ? "" : "Payout methods were not disclosed by the current quotes. Check with the provider before sending.";
    }
  }

  function renderTable() {
    var box = $("results");
    box.textContent = "";
    if (!currentList.length || !currentMeta) return;

    var meta = currentMeta;
    syncPayoutFilter();
    var filtered = filterItems(currentList, currentFilter);
    var sorted = sortItems(filtered, currentSort);
    var payoutScope = currentPayout === "all" ? currentList : ENGINE.filterPayouts(currentList, currentPayout);
    var payoutRanked = sortItems(payoutScope, "payout");
    var bestOverall = payoutRanked[0];
    if (currentPayout !== "all" || box.getAttribute("data-payout-filtered") === "1") {
      renderBestOffer(payoutRanked, meta);
    }
    box.setAttribute("data-payout-filtered", currentPayout !== "all" ? "1" : "0");

    // Sync filter button active state
    Array.prototype.forEach.call(document.querySelectorAll("#filter-bar .filter-btn"), function (btn) {
      var active = btn.getAttribute("data-filter") === currentFilter;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
    });

    if (!sorted.length) {
      var empty = el("p", "No live quotes match this filter for " + names.of(meta.sc) + " → " + names.of(meta.tc) + ". Switch back to All to see every available option.", box, "fine");
      empty.style.padding = "12px 0";
      return;
    }

    var table = el("table", "", box, "cmp-table");
    table.setAttribute("role", "table");
    var caption = el("caption", "Verified quotes for " + regionName(meta.sc) + " to " + regionName(meta.tc), table, "sr-only");
    caption.id = "comparison-caption";
    var thead = el("thead", "", table);
    var hr = el("tr", "", thead);
    ["Provider", "Recipient gets", "Fees", "Exchange rate", "Delivery time", "Action"].forEach(function (label) {
      var th = el("th", label, hr);
      th.scope = "col";
    });

    var tbody = el("tbody", "", table);
    sorted.forEach(function (item, idx) {
      var isBest = bestOverall && item.id === bestOverall.id;
      var tr = el("tr", "", tbody, "cmp-row cmp-row-interactive" + (isBest ? " cmp-row-best" : ""));
      tr.setAttribute("data-provider", item.providerId || item.alias);
      tr.setAttribute("data-freshness", item.freshness || "");
      var payoutRank = 1 + payoutRanked.filter(function (q) { return q.recipientGets > item.recipientGets; }).length;

      // 1. Provider / Bank + Rank badge
      var tdProv = el("td", "", tr, "cmp-cell-provider");
      tdProv.setAttribute("data-label", "Provider");
      var pWrap = el("div", "", tdProv, "provider-cell");
      el("span", "#" + payoutRank, pWrap, "rank-pill" + (isBest ? " rank-pill-best" : ""));
      pWrap.appendChild(makeAvatar(item.name, item.logos, item.alias));
      var pInfo = el("div", "", pWrap, "provider-meta");
      el("span", item.name, pInfo, "provider-name");
      if (isBankItem(item)) {
        el("span", "Bank", pInfo, "type-pill type-bank");
      }

      // 2. Exchange Rate + effective all-in rate after fees
      var tdRate = el("td", "", tr, "cmp-num cmp-cell-rate");
      tdRate.setAttribute("data-label", "Exchange rate");
      el("span", "1 " + meta.s + " = " + num(item.exchangeRate) + " " + meta.t, tdRate, "rate-main");
      var effRate = meta.amt > 0 ? (item.recipientGets / meta.amt) : item.exchangeRate;
      if (item.transferFee > 0 && effRate > 0) {
        el("span", "All-in: 1 " + meta.s + " = " + num(effRate) + " " + meta.t, tdRate, "rate-sub");
      }

      // 3. Transfer Fee / Service charge
      var tdFee = el("td", "", tr, "cmp-num cmp-cell-fee");
      tdFee.setAttribute("data-label", "Fees");
      if (item.transferFee <= 0) {
        el("span", "0 " + item.feeCurrency, tdFee, "fee-main fee-free");
        el("span", "No upfront fee", tdFee, "fee-sub");
      } else {
        el("span", num(item.transferFee) + " " + item.feeCurrency, tdFee, "fee-main");
        el("span", "Service charge", tdFee, "fee-sub");
      }

      // 4. Recipient payout + savings delta vs best
      var tdGets = el("td", "", tr, "cmp-cell-payout");
      tdGets.setAttribute("data-label", "Recipient gets");
      el("strong", money(item.recipientGets, meta.t) + " " + meta.t, tdGets, "payout-amount");
      if (isBest) {
        el("span", "★ Highest payout", tdGets, "best-tag");
      } else if (bestOverall && bestOverall.recipientGets > item.recipientGets + 0.01) {
        var gap = bestOverall.recipientGets - item.recipientGets;
        el("span", "−" + money(gap, meta.t) + " " + meta.t + " vs best", tdGets, "payout-delta-diff");
      }

      // 5. Delivery Time
      var speedText = deliveryText(item);
      var tdSpeed = el("td", speedText, tr, "cmp-speed");
      tdSpeed.setAttribute("data-label", "Delivery estimate");
      var de = item.deliveryEstimate || {};
      if (typeof de.minMinutes === "number" && typeof de.maxMinutes === "number" && de.maxMinutes > de.minMinutes) {
        el("span", "Up to " + formatMinutes(de.maxMinutes), tdSpeed, "cmp-sub");
      }

      var tdMethod = el("span", "", tdSpeed, "cmp-method");
      el("span", "Payout: ", tdMethod, "cmp-method-label");
      el("span", methodText(item), tdMethod);
      tdSpeed.setAttribute("data-label", "Delivery time");

      // 6. Data Status
      var tdStatus = el("span", "", pInfo, "cmp-status");
      tdStatus.setAttribute("data-label", "Quote status");
      var stMeta = dataStatusMeta(item);
      el("span", stMeta.label, tdStatus, stMeta.cls);
      makeTime(item, tdStatus, "").classList.add("cmp-quote-time");

      // 7. Action + subtle Details toggle
      var tdUpd = el("td", "", tr, "cmp-updated");
      tdUpd.setAttribute("data-label", "Action");
      var updWrap = el("div", "", tdUpd, "updated-cell");
      var rowActs = el("div", "", updWrap, "row-actions");
      var itemUrl = officialLink(item);
      if (itemUrl) {
        var sendPill = el("a", "Send Money", rowActs, "btn-row-send");
        sendPill.href = itemUrl;
        sendPill.target = "_blank";
        sendPill.rel = "noopener noreferrer";
        sendPill.setAttribute("aria-label", "Send money with " + item.name);
      }
      if (!itemUrl) el("span", "Official link unavailable", rowActs, "cmp-sub");
      var toggle = el("button", "Details", rowActs, "btn-expand");
      toggle.type = "button";
      toggle.setAttribute("aria-expanded", "false");
      toggle.setAttribute("aria-controls", "quote-detail-" + idx);
      toggle.setAttribute("aria-label", "Details for " + item.name);

      // Mockup column order: Provider, Recipient gets, Fees, Exchange rate, Delivery time, Action.
      [tdProv, tdGets, tdFee, tdRate, tdSpeed, tdUpd].forEach(function (cell) { tr.appendChild(cell); });

      // Expandable detail row
      var detailTr = el("tr", "", tbody, "cmp-detail-row");
      detailTr.hidden = true;
      detailTr.id = "quote-detail-" + idx;
      var detailTd = el("td", "", detailTr);
      detailTd.colSpan = 6;

      var dCard = el("div", "", detailTd, "detail-card");
      var dGrid = el("div", "", dCard, "detail-grid");
      var rowTotal = typeof item.totalCost === "number" ? item.totalCost : meta.amt;

      function addTile(label, val, sub, extraCls) {
        var tile = el("div", "", dGrid, "detail-tile" + (extraCls ? " " + extraCls : ""));
        el("span", label, tile, "detail-tile-label");
        el("strong", val, tile, "detail-tile-val");
        if (sub) el("span", sub, tile, "detail-tile-sub");
      }

      addTile(
        "Transfer fee / charge",
        item.transferFee <= 0 ? "0 " + item.feeCurrency + " (Free)" : num(item.transferFee) + " " + item.feeCurrency,
        "Total cost: " + num(rowTotal) + " " + meta.s,
        item.transferFee <= 0 ? "detail-tile-good" : ""
      );

      addTile(
        "Effective all-in rate",
        "1 " + meta.s + " = " + num(effRate) + " " + meta.t,
        "Quoted rate: 1 " + meta.s + " = " + num(item.exchangeRate) + " " + meta.t
      );

      if (currentRefRate && currentRefRate > 0) {
        var markupPct = ((currentRefRate - item.exchangeRate) / currentRefRate) * 100;
        if (markupPct <= 0.01) {
          addTile("Est. FX markup", "At or better than mid-market", "vs indicative mid-market (" + num(currentRefRate) + ")", "detail-tile-good");
        } else {
          var estMarkupCost = (markupPct / 100) * Math.max(0, meta.amt - item.transferFee);
          addTile("Est. FX markup", markupPct.toFixed(2) + "% (~" + num(estMarkupCost) + " " + meta.s + ")", "vs indicative mid-market (" + num(currentRefRate) + ")");
        }
      } else {
        addTile("Est. FX markup", "Not available", "Indicative mid-market reference unavailable");
      }

      addTile(
        "Recalculated net payout",
        num(item.recalculatedRecipientGets) + " " + meta.t,
        "(" + num(meta.amt) + " − " + num(item.transferFee) + ") × " + num(item.exchangeRate)
      );

      addTile(
        "Delivery & source",
        speedText,
        "Source: " + item.source
      );

      addTile("Recipient payout method", methodText(item), "Reported with this quote");
      addTile("Your payment method", ENGINE.paymentLabel(item.paymentMethod), "Method used to pay for the transfer");
      addTile(
        "Quote timestamp",
        formatFullTimestamp(quoteTime(item)) === "—" ? "Not disclosed" : formatFullTimestamp(quoteTime(item)),
        "Retrieved: " + formatFullTimestamp(item.retrievedAt)
      );

      if (item.notes) {
        el("div", item.notes, dCard, "detail-note");
      }

      var actionRow = el("div", "", dCard, "detail-actions");
      if (itemUrl) {
        var visit = el("a", "Visit " + item.name + " ↗", actionRow, "btn-primary");
        visit.href = itemUrl;
        visit.target = "_blank";
        visit.rel = "noopener noreferrer";
      }

      function toggleDetail() {
        var open = detailTr.hidden;
        detailTr.hidden = !open;
        tr.classList.toggle("cmp-row-open", open);
        toggle.setAttribute("aria-expanded", open ? "true" : "false");
        toggle.textContent = open ? "Hide ▴" : "Details ▾";
      }
      toggle.textContent = "Details ▾";
      toggle.addEventListener("click", function (ev) {
        ev.stopPropagation();
        toggleDetail();
      });
      tr.addEventListener("click", function (ev) {
        if (ev.target && ev.target.closest && ev.target.closest("a, button")) return;
        toggleDetail();
      });
    });
  }

  function renderDirectoryFallback(liveAliases, sc, tc, t, hasLiveQuotes) {
    var box = $("directory-providers");
    if (!box) return;
    box.textContent = "";

    var liveSet = {};
    (liveAliases || []).forEach(function (a) { liveSet[String(a).toLowerCase()] = true; });
    var excluded = (CFG.excludedAliases || ["instarem"]).map(function (x) { return x.toLowerCase(); });

    // Corridor-eligible transfer services without a live quote in this feed
    var dirProviders = (CFG.providers || []).filter(function (p) {
      var alias = String(p.alias || "").toLowerCase();
      if (!alias || excluded.indexOf(alias) !== -1 || liveSet[alias]) return false;
      var sList = p.supportedSendCountries || p.sendCountries;
      var rList = p.supportedReceiveCountries || p.receiveCountries;
      if (sList && rList) {
        return sList.indexOf(sc) !== -1 && rList.indexOf(tc) !== -1;
      }
      if (p.destinations && p.destinations.indexOf(t) === -1) return false;
      if (sList && sList.indexOf(sc) === -1) return false;
      if (rList && rList.indexOf(tc) === -1) return false;
      return true;
    }).sort(function (a, b) {
      if (a.alias === "taptap-send") return -1;
      if (b.alias === "taptap-send") return 1;
      return 0;
    }).map(function (p) {
      var payoutList = (p.payouts && p.payouts[t]) ? p.payouts[t].join(", ") : "Bank deposit / local payout (confirm on provider site)";
      return {
        alias: p.alias,
        name: p.name,
        type: "moneyTransferProvider",
        url: p.url,
        detailsUrl: p.detailsUrl || "",
        summary: "Payout methods: " + payoutList,
        note: p.note || "Direct API not connected — check live exchange rate and fee directly on the official website."
      };
    });

    // Corridor-eligible banks without a live quote in this feed
    var dirBanks = (CFG.banks || []).filter(function (b) {
      var alias = String(b.alias || "").toLowerCase();
      if (!alias || liveSet[alias]) return false;
      if (b.countries && b.countries.length) {
        var inCorridor = b.countries.indexOf(sc) !== -1 || b.countries.indexOf(tc) !== -1;
        var destOk = !b.destinations || !b.destinations.length || b.destinations.indexOf(t) !== -1;
        return inCorridor && destOk;
      }
      var sendMatch = b.sendCountries && b.sendCountries.indexOf(sc) !== -1;
      var recvMatch = b.receiveCountries && b.receiveCountries.indexOf(tc) !== -1;
      var sendToTarget = sendMatch && (!b.receiveCountries || recvMatch);
      var localReceiveBank = b.receiveOnlyCountries && b.receiveOnlyCountries.indexOf(tc) !== -1;
      return sendToTarget || localReceiveBank;
    }).map(function (b) {
      var ch = b.channels || b.payouts;
      return {
        alias: b.alias,
        name: b.name,
        type: "bank",
        url: b.url,
        detailsUrl: "",
        summary: (ch ? ch.join(", ") : "International wire") + (b.speed ? " · " + b.speed : ""),
        note: b.note || "Bank transfer rates are account-specific and not published via a public quote API."
      };
    });

    var combined = dirProviders.concat(dirBanks);
    if (!combined.length) { box.hidden = true; return; }
    box.hidden = false;

    // Prominent TapTap Send callout whenever it genuinely supports this corridor without a public API
    var taptapItem = dirProviders.filter(function (x) { return String(x.alias || "").toLowerCase() === "taptap-send"; })[0];
    if (taptapItem && hasLiveQuotes) {
      var ttCard = el("div", "", box, "taptap-featured-card");
      var ttLeft = el("div", "", ttCard, "taptap-left");
      ttLeft.appendChild(makeAvatar(taptapItem.name, null, taptapItem.alias));
      var ttInfo = el("div", "", ttLeft, "taptap-info");
      var ttHead = el("div", "", ttInfo, "taptap-head");
      el("strong", taptapItem.name, ttHead, "taptap-name");
      el("span", "Corridor supported · Official site rate", ttHead, "qbadge qbadge-dir");
      el("p", taptapItem.summary + " — Live rate is shown directly on TapTap Send (no public API).", ttInfo, "taptap-desc");
      if (taptapItem.url) {
        var ttBtn = el("a", "Check TapTap Send Rate ↗", ttCard, "btn-taptap-cta");
        ttBtn.href = taptapItem.url;
        ttBtn.target = "_blank";
        ttBtn.rel = "noopener noreferrer";
      }
    }

    var container = box;
    if (hasLiveQuotes) {
      // Compact collapsible drawer when live quotes ARE already populated — no scary "Live quotes unavailable" banner.
      var details = el("details", "", box, "dir-details");
      var highlighted = combined.slice(0, 3).map(function (x) { return x.name; }).join(", ");
      el(
        "summary",
        "Also serving this corridor: " + highlighted + (combined.length > 3 ? " + " + (combined.length - 3) + " more" : "") + " (direct API not connected — check official sites)",
        details,
        "dir-summary"
      );
      el("p", "These institutions serve this corridor but require partner API credentials or customer login for live transfer quotes. No rates or fees are estimated.", details, "fine");
      container = details;
    } else {
      el("h3", "Eligible providers & banks on this corridor (direct API not connected)", box);
      el("p", "No configured live feed returned a country-verified quote for this corridor. Check official rates directly below instead of relying on estimates.", box, "fine");
    }

    var grid = el("div", "", container, "dir-grid");
    combined.forEach(function (item) {
      var card = el("article", "", grid, "dir-card");
      var head = el("div", "", card, "quote-head");
      var hLeft = el("div", "", head, "dir-title-wrap");
      hLeft.appendChild(makeAvatar(item.name, null, item.alias));
      el("h4", item.name, hLeft);
      el("span", item.type === "bank" ? "Bank · Official site" : "Transfer service · Official site", head, "qbadge qbadge-dir");
      el("p", item.summary, card);
      el("p", item.note, card, "fine");
      if (item.url) {
        var a = el("a", "Check " + item.name + " directly ↗", card);
        a.href = item.url;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      }
      if (item.detailsUrl) {
        var sp = el("p", "", card);
        var dLink = el("a", "Official corridor guide ↗", sp);
        dLink.href = item.detailsUrl;
        dLink.target = "_blank";
        dLink.rel = "noopener noreferrer";
      }
    });
  }

  function scheduleAutoRefresh() {
    if (autoRefreshTimer) {
      clearInterval(autoRefreshTimer);
      autoRefreshTimer = null;
    }
    var ms = Number(CFG.autoRefreshMs) || 1800000;
    if (!autoRefreshEnabled || ms < 60000) return;
    autoRefreshTimer = setInterval(function () {
      if (!document.hidden) compare(true);
    }, ms);
  }

  function updateHeroMap(sc, tc) {
    var box = $("hero-world-map");
    if (!box || !window.SENDRATE_MAP || typeof window.SENDRATE_MAP.render !== "function") return;
    window.SENDRATE_MAP.render(box, sc, tc, names.of(sc), names.of(tc));
  }

  function noteNoProviderQuotes(s, t) {
    var box = $("results");
    if (!box || box.querySelector(".fx-no-providers")) return;
    var skel = box.querySelector(".skeleton-wrap");
    if (skel) box.textContent = "";
    var p = el("p", "No live transfer-provider quotes available for this pair (" + s + " → " + t + ") — universal FX rate shown above.", box, "fine fx-no-providers");
    p.setAttribute("role", "note");
  }

  /* ===================== Universal conversion strip ===================== */
  var fxSeq = 0;
  var lastFx = null;

  function methodBadge(res) {
    if (res.isStale && res.staleReason === "old-observation") return { text: "Stale · " + (res.source || "Market rate") + " · " + (res.date || "unknown date"), cls: "fx-badge fx-badge-stale" };
    if (res.isStale) return { text: "Cached (Stale) · Rate from " + (res.date || "unknown date"), cls: "fx-badge fx-badge-stale" };
    if (res.method === "same-currency") return { text: "Same currency (1:1)", cls: "fx-badge fx-badge-same" };
    if (res.isCrossRate || res.method === "cross-rate") return { text: "Calculated cross-rate via USD", cls: "fx-badge fx-badge-cross" };
    if (res.method === "direct-secondary") return { text: "ExchangeRate-API Open · Secondary", cls: "fx-badge fx-badge-secondary" };
    return { text: (res.source || "Frankfurter API v2") + " · Direct", cls: "fx-badge fx-badge-direct" };
  }

  function setFxNote(text, kind) {
    var note = $("fx-note");
    if (!note) return;
    if (!text) { note.hidden = true; note.textContent = ""; note.className = "fx-note"; return; }
    note.hidden = false;
    note.textContent = text;
    note.className = "fx-note" + (kind ? " fx-note-" + kind : "");
  }

  function renderFxResult(res, s, t, amt) {
    var strip = $("fx-strip");
    if (!strip) return;
    lastFx = res;
    if ($("fx-pair")) $("fx-pair").textContent = s + " → " + t;
    strip.classList.toggle("fx-strip-error", !res.ok);
    strip.classList.toggle("fx-strip-stale", !!(res.ok && res.isStale));
    if (!res.ok) {
      if ($("fx-rate")) $("fx-rate").textContent = res.errorCode === "INVALID_AMOUNT" ? "—" : "Rate unavailable";
      if ($("fx-converted")) $("fx-converted").textContent = "—";
      if ($("fx-source")) { $("fx-source").textContent = res.errorCode === "INVALID_AMOUNT" ? "Invalid amount" : (res.errorCode === "PROVIDER_UNAVAILABLE" ? "Providers unavailable" : "Unsupported pair"); $("fx-source").className = "fx-badge fx-badge-error"; }
      if ($("fx-date")) $("fx-date").textContent = "—";
      setFxNote(res.message, "error");
      if ($("receive-preview") && (!currentList || !currentList.length)) $("receive-preview").textContent = "—";
      return;
    }
    if ($("fx-rate")) $("fx-rate").textContent = "1 " + s + " = " + fmtRate(res.rate) + " " + t;
    if ($("fx-converted")) $("fx-converted").textContent = fmtConverted(res.convertedAmount, t);
    var badge = methodBadge(res);
    if ($("fx-source")) { $("fx-source").textContent = badge.text; $("fx-source").className = badge.cls; }
    if ($("fx-date")) {
      var dateText = res.date ? res.date : "—";
      if (res.isStale) dateText = "Original rate date " + (res.date || "unknown");
      $("fx-date").textContent = dateText;
      $("fx-date").title = res.fetchedAt ? "Retrieved " + formatFullTimestamp(res.fetchedAt) : "";
    }
    if (res.isStale && res.staleReason === "old-observation") {
      setFxNote(res.date
        ? "Stale — original rate date " + res.date + ". " + res.source + " returned a rate more than 14 days old. This rate is not current."
        : "Stale — " + res.source + " did not provide a valid rate date. The freshness of this rate is unknown.", "stale");
    } else if (res.isStale) {
      setFxNote("Cached (Stale) — original rate date " + res.date + ". Live providers could not be reached, so the last saved rate is shown and is not live.", "stale");
    } else if (res.isCrossRate) {
      setFxNote("Calculated cross-rate via USD (not a direct provider quote): USD → " + t + " ÷ USD → " + s + ", using rates dated within one day of each other.", "cross");
    } else {
      setFxNote("", "");
    }
    if ($("receive-preview") && (!currentList || !currentList.length)) {
      $("receive-preview").textContent = fmtConverted(res.convertedAmount, t);
      $("receive-preview").title = "Indicative market reference at " + (res.source || "market") + " rate" + (res.isStale ? (res.staleReason === "old-observation" ? " (stale)" : " (cached, stale)") : "") + " — not a guaranteed remittance quote";
      if ($("receive-kind")) {
        $("receive-kind").textContent = res.isStale
          ? (res.staleReason === "old-observation" ? "Indicative reference (stale)" : "Indicative reference (cached, stale)")
          : "Indicative market reference";
        $("receive-kind").className = "calc-recv-kind calc-recv-kind-ref";
      }
    }
  }

  function runUniversalConversion(bypass) {
    if (!FX || typeof FX.convert !== "function" || !$("fx-strip")) return Promise.resolve(null);
    var s = $("fromCur").value, t = $("toCur").value;
    var amt = parseAmt($("amount").value);
    var id = ++fxSeq;
    if (bypass && typeof FX.clearMemo === "function") FX.clearMemo();
    if ($("fx-pair")) $("fx-pair").textContent = s + " → " + t;
    if (amt > MAX_AMOUNT) {
      var invalid = { ok: false, errorCode: "INVALID_AMOUNT", message: "Enter an amount above zero and no more than 1,000,000,000." };
      renderFxResult(invalid, s, t, amt);
      return Promise.resolve(invalid);
    }
    return FX.convert(isFinite(amt) ? amt : $("amount").value, s, t).then(function (res) {
      if (id !== fxSeq) return res;
      renderFxResult(res, s, t, amt);
      return res;
    }).catch(function () {
      if (id !== fxSeq) return null;
      renderFxResult({ ok: false, errorCode: "PROVIDER_UNAVAILABLE", message: "Exchange-rate providers could not be reached. No rate is shown rather than an estimate." }, s, t, amt);
      return null;
    });
  }

  /* ===================== Searchable currency picker ===================== */
  var pickerState = { side: null, active: -1, items: [] };

  function catalogList() {
    var map = {};
    Object.keys(CUR_META).forEach(function (c) { map[c] = { code: c, name: CUR_META[c].name, country: CUR_META[c].country }; });
    fxCatalog.forEach(function (c) {
      if (!map[c.code]) map[c.code] = { code: c.code, name: c.name || currencyName(c.code), country: c.country || countryForCurrency(c.code) };
      else if (c.name && !CUR_META[c.code]) map[c.code].name = c.name;
    });
    Array.prototype.forEach.call($("fromCur").options, function (o) {
      if (!map[o.value]) map[o.value] = { code: o.value, name: currencyName(o.value), country: countryForCurrency(o.value) };
    });
    return Object.keys(map).sort().map(function (k) { return map[k]; });
  }

  function pickerButtonLabel(side) {
    var code = $(side === "from" ? "fromCur" : "toCur").value;
    var cc = countryForCurrency(code);
    return { flag: flag(cc), code: code || "—", name: currencyName(code) };
  }

  function refreshPickerButtons() {
    ["from", "to"].forEach(function (side) {
      var btn = $("fx-pick-" + side);
      if (!btn) return;
      var info = pickerButtonLabel(side);
      btn.textContent = "";
      el("span", info.flag, btn, "fx-pick-flag");
      var txt = el("span", "", btn, "fx-pick-text");
      el("span", info.code, txt, "fx-pick-code");
      el("span", info.name, txt, "fx-pick-name");
      el("span", "▾", btn, "fx-pick-caret");
      btn.setAttribute("aria-label", (side === "from" ? "Sending" : "Receiving") + " currency: " + info.code + " " + info.name + ". Open searchable currency list");
    });
  }

  function closePicker(focusBack) {
    var pop = $("fx-picker");
    if (!pop || pop.hidden) return;
    pop.hidden = true;
    var side = pickerState.side;
    pickerState.side = null;
    ["from", "to"].forEach(function (sd) { var b = $("fx-pick-" + sd); if (b) b.setAttribute("aria-expanded", "false"); });
    if (focusBack && side && $("fx-pick-" + side)) $("fx-pick-" + side).focus();
  }

  function renderPickerList(query) {
    var list = $("fx-picker-list");
    if (!list) return;
    var qn = String(query || "").trim().toLowerCase();
    var current = pickerState.side === "from" ? $("fromCur").value : $("toCur").value;
    var items = catalogList().filter(function (c) {
      if (!qn) return true;
      var hay = (c.code + " " + (c.name || "") + " " + regionName(c.country) + " " + (c.country || "")).toLowerCase();
      return hay.indexOf(qn) !== -1;
    });
    if (qn) {
      items.sort(function (a, b) {
        var ax = a.code.toLowerCase() === qn ? 0 : a.code.toLowerCase().indexOf(qn) === 0 ? 1 : 2;
        var bx = b.code.toLowerCase() === qn ? 0 : b.code.toLowerCase().indexOf(qn) === 0 ? 1 : 2;
        return ax - bx || a.code.localeCompare(b.code);
      });
    }
    pickerState.items = items;
    pickerState.active = items.length ? Math.max(0, items.findIndex(function (c) { return c.code === current; })) : -1;
    if (qn && items.length) pickerState.active = 0;
    list.textContent = "";
    if (!items.length) {
      el("li", "No currency matches “" + query + "”.", list, "fx-picker-empty");
      return;
    }
    items.forEach(function (c, i) {
      var li = el("li", "", list, "fx-picker-item" + (c.code === current ? " selected" : "") + (i === pickerState.active ? " active" : ""));
      li.setAttribute("role", "option");
      li.setAttribute("data-code", c.code);
      li.setAttribute("aria-selected", c.code === current ? "true" : "false");
      li.id = "fx-opt-" + c.code;
      el("span", flag(c.country), li, "fx-picker-flag");
      el("span", c.code, li, "fx-picker-code");
      var nm = el("span", "", li, "fx-picker-names");
      el("span", c.name || c.code, nm, "fx-picker-name");
      if (c.country) el("span", regionName(c.country), nm, "fx-picker-country");
      li.addEventListener("mousedown", function (e) { e.preventDefault(); });
      li.addEventListener("click", function () { chooseCurrency(c.code); });
    });
    highlightActive();
  }

  function highlightActive() {
    var list = $("fx-picker-list");
    if (!list) return;
    var lis = list.querySelectorAll(".fx-picker-item");
    Array.prototype.forEach.call(lis, function (li, i) { li.classList.toggle("active", i === pickerState.active); });
    var act = lis[pickerState.active];
    if (act && act.scrollIntoView) act.scrollIntoView({ block: "nearest" });
    var input = $("fx-picker-search");
    if (input) input.setAttribute("aria-activedescendant", act ? act.id : "");
  }

  function positionPicker(btn) {
    var pop = $("fx-picker");
    if (!pop || !btn) return;
    var r = btn.getBoundingClientRect();
    var vw = document.documentElement.clientWidth;
    var width = Math.min(340, vw - 16);
    pop.style.width = width + "px";
    var left = Math.min(Math.max(8, r.right - width), vw - width - 8);
    if (vw <= 520) left = 8;
    pop.style.left = left + "px";
    var below = window.innerHeight - r.bottom;
    if (below < 260 && r.top > below) {
      pop.style.top = "";
      pop.style.bottom = (window.innerHeight - r.top + 6) + "px";
      pop.style.maxHeight = Math.max(200, r.top - 16) + "px";
    } else {
      pop.style.bottom = "";
      pop.style.top = (r.bottom + 6) + "px";
      pop.style.maxHeight = Math.max(200, below - 16) + "px";
    }
  }

  function openPicker(side) {
    var pop = $("fx-picker");
    var btn = $("fx-pick-" + side);
    if (!pop || !btn) return;
    if (pickerState.side === side && !pop.hidden) { closePicker(true); return; }
    pickerState.side = side;
    pop.hidden = false;
    btn.setAttribute("aria-expanded", "true");
    var other = side === "from" ? "to" : "from";
    if ($("fx-pick-" + other)) $("fx-pick-" + other).setAttribute("aria-expanded", "false");
    var title = $("fx-picker-title");
    if (title) title.textContent = side === "from" ? "Sending currency" : "Receiving currency";
    var input = $("fx-picker-search");
    input.value = "";
    renderPickerList("");
    positionPicker(btn);
    setTimeout(function () { input.focus(); }, 0);
  }

  function chooseCurrency(code) {
    var side = pickerState.side;
    if (!side || !code) return;
    var curSel = $(side === "from" ? "fromCur" : "toCur");
    ensureCurrency(code);
    curSel.value = code;
    closePicker(true);
    refreshPickerButtons();
    if (side === "from") updatePresetChips(code, parseAmt($("amount").value));
    compare(false, { historyMode: "push" });
  }

  function buildPicker() {
    if (!$("fromCur") || !$("toCur") || $("fx-picker")) return;
    ["from", "to"].forEach(function (side) {
      var sel = $(side === "from" ? "fromCur" : "toCur");
      sel.classList.add("fx-native-cur");
      sel.setAttribute("tabindex", "-1");
      sel.setAttribute("aria-hidden", "true");
      var btn = document.createElement("button");
      btn.type = "button";
      btn.id = "fx-pick-" + side;
      btn.className = "fx-pick-btn";
      btn.setAttribute("aria-haspopup", "listbox");
      btn.setAttribute("aria-expanded", "false");
      btn.addEventListener("click", function () { openPicker(side); });
      btn.addEventListener("keydown", function (e) {
        if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") { e.preventDefault(); openPicker(side); }
      });
      sel.parentNode.insertBefore(btn, sel.nextSibling);
    });
    var pop = document.createElement("div");
    pop.id = "fx-picker";
    pop.className = "fx-picker";
    pop.hidden = true;
    var head = el("div", "", pop, "fx-picker-head");
    var title = el("span", "Currency", head, "fx-picker-title");
    title.id = "fx-picker-title";
    var close = el("button", "✕", head, "fx-picker-close");
    close.type = "button";
    close.setAttribute("aria-label", "Close currency list");
    close.addEventListener("click", function () { closePicker(true); });
    var input = document.createElement("input");
    input.type = "search";
    input.id = "fx-picker-search";
    input.className = "fx-picker-search";
    input.placeholder = "Search code, currency or country";
    input.setAttribute("aria-label", "Search currencies by code, currency name or country");
    input.setAttribute("autocomplete", "off");
    input.setAttribute("role", "combobox");
    input.setAttribute("aria-controls", "fx-picker-list");
    input.setAttribute("aria-expanded", "true");
    pop.appendChild(input);
    var list = document.createElement("ul");
    list.id = "fx-picker-list";
    list.className = "fx-picker-list";
    list.setAttribute("role", "listbox");
    pop.appendChild(list);
    document.body.appendChild(pop);

    input.addEventListener("input", function () { renderPickerList(input.value); });
    input.addEventListener("keydown", function (e) {
      var n = pickerState.items.length;
      if (e.key === "ArrowDown") { e.preventDefault(); if (n) { pickerState.active = (pickerState.active + 1) % n; highlightActive(); } }
      else if (e.key === "ArrowUp") { e.preventDefault(); if (n) { pickerState.active = (pickerState.active - 1 + n) % n; highlightActive(); } }
      else if (e.key === "Enter") { e.preventDefault(); if (n && pickerState.active >= 0) chooseCurrency(pickerState.items[pickerState.active].code); }
      else if (e.key === "Escape") { e.preventDefault(); closePicker(true); }
      else if (e.key === "Tab") { closePicker(false); }
    });
    document.addEventListener("mousedown", function (e) {
      if (pop.hidden) return;
      if (pop.contains(e.target)) return;
      if (e.target.closest && e.target.closest(".fx-pick-btn")) return;
      closePicker(false);
    });
    window.addEventListener("resize", function () { if (!pop.hidden) positionPicker($("fx-pick-" + pickerState.side)); });
    window.addEventListener("scroll", function () { if (!pop.hidden) positionPicker($("fx-pick-" + pickerState.side)); }, true);
    refreshPickerButtons();
  }

  function loadDynamicCatalog() {
    if (!FX || typeof FX.loadSupportedCurrencies !== "function") return;
    FX.loadSupportedCurrencies().then(function (cat) {
      if (!cat || !Array.isArray(cat.currencies)) return;
      fxCatalog = cat.currencies;
      cat.currencies.forEach(function (c) {
        if (!CUR_META[c.code]) CUR_META[c.code] = { code: c.code, name: c.name, country: c.country || "" };
        if (c.country && !C[c.country]) {
          C[c.country] = c.code;
          ensureCountry(c.country);
        }
        if (c.country && !CUR_TO_COUNTRY[c.code]) CUR_TO_COUNTRY[c.code] = c.country;
        ensureCurrency(c.code);
      });
      refreshPickerButtons();
      if (pickerState.side && $("fx-picker") && !$("fx-picker").hidden) renderPickerList($("fx-picker-search").value);
    }).catch(function () {});
  }

  function syncUrl(sc, tc, amt, s, t, historyMode) {
    if (historyMode === "none") return;
    var amountText = isFinite(amt) && amt > 0 ? String(amt) : String($("amount").value || "").trim();
    var qs = "?send=" + encodeURIComponent(sc) + "&receive=" + encodeURIComponent(tc) + "&amount=" + encodeURIComponent(amountText) + "&sc=" + encodeURIComponent(s) + "&tc=" + encodeURIComponent(t);
    var extra = new URLSearchParams(location.search);
    var preserved = new URLSearchParams();
    extra.forEach(function (value, key) {
      if (["send", "receive", "amount", "sc", "tc"].indexOf(key) !== -1) return;
      // Legacy currency-only aliases are converted to the canonical sc/tc parameters.
      if ((key === "from" || key === "to") && /^[A-Za-z]{3}$/.test(value)) return;
      preserved.append(key, value);
    });
    var rest = preserved.toString();
    if (rest) qs += "&" + rest;
    var destination = location.pathname + qs + location.hash;
    try {
      if (historyMode === "push" && location.search !== qs) {
        history.pushState({ send: sc, receive: tc, amount: amountText, sc: s, tc: t }, "", destination);
      } else {
        history.replaceState({ send: sc, receive: tc, amount: amountText, sc: s, tc: t }, "", destination);
      }
    } catch (e) {}
  }

  function showComparisonError(sc, tc, s, t) {
    $("status").textContent = "Live quote service could not be reached right now. No verified remittance providers are currently available for this route.";
    currentList = [];
    if ($("best-offer")) { $("best-offer").hidden = true; $("best-offer").textContent = ""; }
    if ($("calc-toolbar")) $("calc-toolbar").hidden = true;
    var box = $("results");
    box.textContent = "";
    var card = el("div", "", box, "empty-quotes-card comparison-error");
    card.setAttribute("role", "alert");
    el("strong", "We couldn't load transfer quotes.", card, "empty-quotes-title");
    el("p", "No verified remittance providers are currently available for this route. Please try again.", card, "empty-quotes-body");
    var retry = el("button", "Try again", card, "btn-secondary retry-quotes");
    retry.type = "button";
    retry.addEventListener("click", function () { compare(true); });
    if ($("receive-kind")) {
      $("receive-kind").textContent = "Indicative market reference";
      $("receive-kind").className = "calc-recv-kind calc-recv-kind-ref";
    }
    var converted = $("fx-converted");
    if (converted && converted.textContent && ["—", "…"].indexOf(converted.textContent.trim()) === -1 && $("fx-pair").textContent === s + " → " + t) {
      $("receive-preview").textContent = converted.textContent;
    } else {
      $("receive-preview").textContent = "—";
    }
    renderRouteEmptyDisclosure("provider-api-unavailable", sc, tc, s, t);
    renderCheckedSources({ providerStatuses: [] }, [], sc, tc, s, t);
    disablePayoutFilter("Payout options appear when verified quotes are available for this route.");
    addGulfJump(card);
  }

  function updateCombinationNotice(sc, tc, s, t) {
    var box = $("currency-notice");
    if (!box) return;
    var notes = [];
    [[sc, s, "Sending"], [tc, t, "Receiving"]].forEach(function (side) {
      if (knownCountry(side[0]) && C[side[0]] !== side[1]) {
        notes.push(side[2] + " currency " + side[1] + " differs from the local currency of " + regionName(side[0]) + " (" + C[side[0]] + ").");
      }
    });
    if (s && t && s === t) notes.push("Both sides use " + s + ". Select different currencies to compare cross-currency transfer quotes.");
    box.hidden = !notes.length;
    box.textContent = notes.join(" ") + (notes.length && s !== t ? " Your selected currency is kept; only quotes for this exact combination are shown." : "");
  }

  /* ---------- Published provider rates by corridor (separate from live quotes) ---------- */
  var GULF = { QA: "QAR", AE: "AED", SA: "SAR", KW: "KWD", OM: "OMR", BH: "BHD" };
  var PUBLISHED_FROM = { QA: "QAR", AE: "AED", SA: "SAR", KW: "KWD", OM: "OMR", BH: "BHD",
    JP: "JPY", KR: "KRW", GB: "GBP", AU: "AUD", US: "USD" };
  var GULF_HOSTS = [
    "www.globalexchange.com.qa", "nationalexchangeqatar.com", "cityexchange.qa", "alzamanexchange.com.qa",
    "imeremit.com.np", "federalexchange.ae", "www.sharafexchange.ae", "www.multinettrust.com",
    "www.progotiexchange.com", "hadiexchange.ae", "onyx-exchange.com", "www.orientexchange.com",
    "www.universalexchange.net", "kbe.com.kw", "www.pkexchange.com.om", "aljadeedexchange.com.om",
    "www.nrb.org.np",
    "sendmoney.co.jp", "www.smtj.co.jp", "www.crossenf.com", "www.expresslinksintl.com", "speedfast.co.uk",
    "unitylink.com", "www.sydneyforex.com.au", "www.kangaroo-service.com", "www.felixpago.com",
    "www.exchangerate-api.com", "frankfurter.dev", "www.bankofcanada.ca",
    "easternexchange.com.qa", "www.musandamexchange.om", "biieco.com"
  ];
  var GULF_LABEL = "Published exchange rates · fees shown where the provider publishes them · not a live executable quote";
  var NO_FEE = "Fee not published, confirm with provider";
  var gulfData = null, gulfLoading = null, gulfFailed = false, gulfRoute = null, gulfJumpCard = null, approvedSources = null, approvalLoaded = false;

  function scrollToSection(node, focusNode) {
    if (!node || !node.scrollIntoView) return;
    var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    var f = focusNode || node;
    if (f.focus) f.focus({ preventScroll: true });
  }
  function gulfUrl(u) {
    if (!u || typeof u !== "string") return "";
    try {
      var parsed = new URL(u);
      if (parsed.protocol !== "https:" || parsed.username || parsed.password) return "";
      return GULF_HOSTS.indexOf(parsed.hostname) === -1 ? "" : parsed.href;
    } catch (e) { return ""; }
  }
  function gulfLink(parent, href, text, cls) {
    var safe = gulfUrl(href);
    if (!safe) return null;
    var a = el("a", text, parent, cls);
    a.href = safe;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }
  function gulfTime(v) {
    if (typeof v !== "string" || !v) return NaN;
    return Date.parse(v);
  }
  function gulfFreshness(entry, now) {
    var fetched = gulfTime(entry.fetchedAt);
    if (!isFinite(fetched) || !(entry.rate > 0)) return null;
    var hours = (now - fetched) / 3600000;
    var stale = entry.status === "stale" || hours > 12;
    var hidden = hours > 48;
    var pub = entry.publishedAt;
    if (typeof pub === "string" && pub) {
      var p = gulfTime(pub);
      if (/^\d{4}-\d{2}-\d{2}$/.test(pub)) p += 86400000;
      if (isFinite(p) && (now - p) / 3600000 > 48) hidden = true;
    }
    return { stale: stale, hidden: hidden };
  }
  function hideGulfBoard() {
    gulfRoute = null;
    gulfJumpCard = null;
    var box = $("gulf-board");
    if (box) { box.hidden = true; box.textContent = ""; }
  }
  function loadGulfData() {
    if (gulfData) return Promise.resolve(gulfData);
    if (gulfLoading) return gulfLoading;
    var approvalReq = fetch("data/approved-sources.json", { cache: "no-cache" }).then(function (r) {
      return r.ok ? r.json() : null;
    }).then(function (reg) {
      if (reg && reg.approved && typeof reg.approved === "object") { approvedSources = reg.approved; approvalLoaded = true; }
    }).catch(function () { return null; });
    gulfLoading = Promise.all([
      fetch("data/published-rates.json", { cache: "no-cache" }).then(function (r) {
        if (!r.ok) throw new Error("published rates unavailable");
        return r.json();
      }),
      approvalReq
    ]).then(function (res) {
      var d = res[0];
      if (!d || !Array.isArray(d.providers)) throw new Error("invalid published rates");
      gulfData = d;
      gulfFailed = false;
      var mfStatus = $("mf-refresh-status");
      if (mfStatus && typeof d.generatedAt === "string" && isFinite(Date.parse(d.generatedAt))) {
        var ageM = (Date.now() - Date.parse(d.generatedAt)) / 60000;
        mfStatus.textContent = ageM <= 90
          ? "Published rates updated " + formatTimestamp(d.generatedAt) + " · 30m refresh"
          : "Published rates updated " + formatTimestamp(d.generatedAt) + " (refresh overdue)";
      }
      return d;
    }).catch(function () {
      gulfFailed = true;
      return null;
    }).then(function (d) {
      gulfLoading = null;
      return d;
    });
    return gulfLoading;
  }
  function gulfMatches(e, route) {
    if (!e || e.country !== route.sc || e.currency !== route.cur || e.toCurrency !== route.to) return false;
    if (e.toCountry) return e.toCountry === route.tc;
    if (C[route.tc] !== route.to) return false;
    return route.to !== "USD" || route.tc === "US";
  }
  function isApprovedPublishedSource(e) {
    /* Fail closed: if the approval list could not be loaded, no published provider row is shown. */
    if (!approvalLoaded || !approvedSources) return false;
    var sid = e && (e.sourceId || e.id);
    if (!sid) return false;
    var rec = approvedSources[sid];
    return !!(rec && rec.status === "approved");
  }
  function gulfEntries(route) {
    return gulfData ? gulfData.providers.filter(function (e) { return gulfMatches(e, route) && isApprovedPublishedSource(e); }) : [];
  }
  function updateGulfBoard(sc, tc, s, t, amt) {
    if (!own(PUBLISHED_FROM, sc) || s !== PUBLISHED_FROM[sc] || s === t) { hideGulfBoard(); return; }
    var legacy = own(GULF, sc) && tc === "NP" && t === "NPR";
    gulfRoute = { sc: sc, tc: tc, cur: s, to: t, amt: amt, legacy: legacy };
    gulfJumpCard = null;
    renderGulfBoard();
    if (!gulfData) loadGulfData().then(function () {
      if (!gulfRoute) return;
      renderGulfBoard();
      if (gulfJumpCard && gulfJumpCard.isConnected && !$("gulf-board").hidden && !gulfJumpCard.querySelector(".gulf-pointer")) addGulfJump(gulfJumpCard);
    });
  }
  function placeGulfBoard(inline) {
    var box = $("gulf-board"), card = $("compare-results"), results = $("results");
    if (!box || !card || !results) return;
    if (inline) {
      if (results.nextSibling !== box) card.insertBefore(box, results.nextSibling);
    } else if (card.nextElementSibling !== box) {
      card.parentNode.insertBefore(box, card.nextSibling);
    }
    box.classList.toggle("gulf-inline", !!inline);
  }
  function addGulfJump(card) {
    if (!gulfRoute || !card) return;
    var box = $("gulf-board");
    if (!gulfRoute.legacy && (!box || box.hidden)) { gulfJumpCard = card; return; }
    placeGulfBoard(true);
    el("p", "Published provider rates for this route are listed separately below.", card, "empty-quotes-body gulf-pointer");
  }
  function feeNumber(v) { return typeof v === "number" && isFinite(v) && v >= 0; }
  /* Verified fee for this send amount, or null when the provider has not published one for it. */
  function publishedFee(fee, amt, now) {
    if (!fee || typeof fee !== "object" || !gulfUrl(fee.sourceUrl)) return null;
    var at = gulfTime(fee.fetchedAt);
    if (!isFinite(at) || (now - at) / 3600000 > 48) return null;
    if (fee.kind === "bands" && Array.isArray(fee.bands)) {
      for (var i = 0; i < fee.bands.length; i++) {
        var b = fee.bands[i];
        if (!b || !feeNumber(b.min) || !feeNumber(b.fixed) || (b.max !== null && !feeNumber(b.max))) continue;
        if (amt >= b.min && (b.max === null || amt <= b.max)) {
          var v = b.fixed + amt * (feeNumber(b.percent) ? b.percent : 0) / 100;
          if (feeNumber(fee.vatPercent) && fee.vatPercent > 0) v *= 1 + fee.vatPercent / 100;
          return Math.round(v * 100) / 100;
        }
      }
      return null;
    }
    if (fee.kind === "samples" && Array.isArray(fee.samples)) {
      for (var j = 0; j < fee.samples.length; j++) {
        var s = fee.samples[j];
        if (s && feeNumber(s.amount) && feeNumber(s.fee) && Math.abs(s.amount - amt) < 1e-9) return s.fee;
      }
    }
    return null;
  }
  function feeHint(fee, cur, now) {
    if (!fee || typeof fee !== "object" || !gulfUrl(fee.sourceUrl)) return "";
    var at = gulfTime(fee.fetchedAt);
    if (!isFinite(at) || (now - at) / 3600000 > 48) return "";
    if (fee.kind === "info" && typeof fee.text === "string") return fee.text.slice(0, 160);
    if (fee.kind === "samples" && Array.isArray(fee.samples)) {
      var parts = fee.samples.filter(function (s) { return s && feeNumber(s.amount) && feeNumber(s.fee); }).slice(0, 3)
        .map(function (s) { return fmtConverted(s.fee, cur) + " at " + fmtConverted(s.amount, cur); });
      return parts.length ? "Calculator fee: " + parts.join(", ") : "";
    }
    if (fee.kind === "bands") return "No published fee covers this amount";
    return "";
  }
  function gulfReference(route, all) {
    if (route.to === "NPR") {
      var nrb = gulfData.reference && gulfData.reference.rates ? gulfData.reference.rates[route.cur] : null;
      if (!nrb && gulfData.nrbRates) nrb = gulfData.nrbRates[route.cur];
      if (route.legacy || (nrb && nrb.rate > 0)) {
        return { title: "Nepal Rastra Bank official rate", label: "Official buy rate", rate: nrb && nrb.rate, date: nrb && nrb.date,
          stale: gulfData.reference && gulfData.reference.status === "stale", url: "https://www.nrb.org.np/forex/", id: "gulf-nrb" };
      }
    }
    var m = gulfData.marketReference || {};
    var r = m.rates || {};
    var rate = r[route.cur] > 0 && r[route.to] > 0 ? r[route.to] / r[route.cur] : null;
    return { title: String(m.name || "Market") + " reference rate", label: "Market reference", rate: rate, date: m.date,
      stale: m.status === "stale", url: m.sourceUrl, id: "gulf-ref" };
  }
  function renderGulfRow(list, r, route, now) {
    var e = r.e, cur = route.cur, to = route.to;
    var li = el("li", "", list, "gulf-row" + (r.stale ? " gulf-row-stale" : "") + (r.fee !== null ? " gulf-row-fee" : ""));
    li.setAttribute("data-gulf-provider", String(e.id || ""));
    var who = el("div", "", li, "gulf-who");
    el("strong", String(e.provider || ""), who, "gulf-name");
    el("span", String(e.rateType || "Published exchange rate"), who, "gulf-kind");
    var rate = el("div", "", li, "gulf-cell");
    el("span", "Rate", rate, "gulf-k");
    el("strong", "1 " + cur + " = " + fmtRate(e.rate) + " " + to, rate, "gulf-v gulf-rate");
    var got = el("div", "", li, "gulf-cell");
    var feeBox = el("div", "", got, "gulf-fee");
    if (r.fee !== null) {
      el("span", "Fee: " + (e.fee.maximum ? "up to " : "") + fmtConverted(r.fee, cur), feeBox, "gulf-fee-v");
      el("span", "Recipient amount after fees", got, "gulf-k");
      el("strong", fmtConverted(r.payout, to), got, "gulf-v gulf-amount");
      if (typeof e.fee.note === "string" && e.fee.note) el("span", e.fee.note.slice(0, 120), got, "gulf-k gulf-fee-note");
    } else {
      var hint = feeHint(e.fee, cur, now);
      el("span", hint ? hint + " · confirm with provider" : NO_FEE, feeBox, "gulf-fee-none");
      el("span", "Recipient amount before fees", got, "gulf-k");
      el("strong", fmtConverted(route.amt * e.rate, to), got, "gulf-v gulf-amount");
    }
    if (r.fee !== null || feeHint(e.fee, cur, now)) {
      var src = el("span", "", got, "gulf-k gulf-fee-src");
      gulfLink(src, e.fee.sourceUrl, "Fee source", "gulf-fee-link");
      src.appendChild(document.createTextNode(" · fetched " + formatTimestamp(e.fee.fetchedAt)));
    }
    var when = el("div", "", li, "gulf-cell gulf-when");
    var hasPub = typeof e.publishedAt === "string" && isFinite(gulfTime(e.publishedAt));
    el("span", hasPub ? "Published" : "Fetched", when, "gulf-k");
    var tm = el("time", formatTimestamp(hasPub ? e.publishedAt : e.fetchedAt), when, "gulf-v");
    tm.setAttribute("datetime", hasPub ? e.publishedAt : e.fetchedAt);
    if (r.stale) el("span", "Stale · last fetched " + formatTimestamp(e.fetchedAt), when, "gulf-stale");
    var act = el("div", "", li, "gulf-act");
    var a = gulfLink(act, e.sourceUrl, "Visit provider", "gulf-visit");
    if (a) a.setAttribute("aria-label", "Visit provider: " + e.provider);

    var det = el("details", "", li, "gulf-details");
    var sum = el("summary", "Details", det);
    sum.setAttribute("aria-label", "More details for " + e.provider);
    var grid = el("div", "", det, "gulf-details-grid");
    function addDetail(k, v) {
      var item = el("div", "", grid, "gulf-details-item");
      el("span", k, item, "gulf-details-k");
      el("span", v, item, "gulf-details-v");
    }
    addDetail("Quote type", String(e.rateType || "Published exchange rate") + " (estimate, not checkout quote)");
    addDetail("Exchange rate", "1 " + cur + " = " + fmtRate(e.rate) + " " + to);
    addDetail("Fee status", r.fee !== null
      ? ((e.fee.maximum ? "Up to " : "") + fmtConverted(r.fee, cur) + " (published)")
      : (feeHint(e.fee, cur, now) || "Fee not published — confirm with provider"));
    addDetail("Last fetched", formatFullTimestamp(e.fetchedAt));
    if (hasPub) addDetail("Provider published", formatFullTimestamp(e.publishedAt));
    if (e.referenceRate > 0) addDetail("Reference rate", "1 " + cur + " = " + fmtRate(e.referenceRate) + " " + to);
    addDetail("Approval", "Admin-approved source (" + String(e.sourceId || e.id || "verified") + ")");
  }
  function renderGulfBoard() {
    var box = $("gulf-board");
    if (!box || !gulfRoute) return;
    var route = gulfRoute, cur = route.cur, to = route.to;
    var all = gulfEntries(route);
    if (!route.legacy && !all.length) { box.hidden = true; box.textContent = ""; return; }
    box.textContent = "";
    box.hidden = false;
    var head = el("div", "", box, "gulf-head");
    el("span", regionName(route.sc) + " → " + regionName(route.tc) + " · " + cur + " → " + to, head, "gulf-eyebrow");
    var h = el("h2", route.legacy ? "Gulf → Nepal provider rates" : "Published provider rates", head, "gulf-title");
    h.id = "gulf-board-title";
    el("p", GULF_LABEL, box, "gulf-label");
    var savedAt = gulfData && typeof gulfData.generatedAt === "string" && isFinite(Date.parse(gulfData.generatedAt)) ? gulfData.generatedAt : null;
    /* The refresh is scheduled every 30 minutes. Only repeat that when the saved data is recent
       (within 90 minutes, i.e. no more than two missed runs); otherwise say it is overdue. */
    var savedAgeMin = savedAt ? (Date.now() - Date.parse(savedAt)) / 60000 : null;
    var savedText = !gulfData ? ""
      : !savedAt ? "Last update time for these published rates is not available. "
      : savedAgeMin <= 90 ? "Rates refresh about every 30 minutes. Published rates last updated: " + formatTimestamp(savedAt) + ". "
      : "Published rates last updated: " + formatTimestamp(savedAt) + ". That is more than 90 minutes ago, so the usual 30-minute refresh is overdue. ";
    el("p", savedText + "Check the time shown on each rate. Where a fee is published, it is deducted from your " + fmtConverted(route.amt, cur) +
      " and the rest is converted at the published rate.", box, "gulf-meta");

    if (!gulfData) {
      el("p", gulfFailed ? "Provider rates could not be loaded right now. Please try again later." : "Loading provider rates…", box, "gulf-empty");
      return;
    }
    if (!approvalLoaded) {
      el("p", "Published provider rates are hidden right now because the source approval list could not be checked. Please try again later.", box, "gulf-empty");
      return;
    }
    var now = Date.now();
    var ref = gulfReference(route, all);
    var withFee = [], noFee = [];
    all.forEach(function (e) {
      var f = gulfFreshness(e, now);
      if (!f || f.hidden) return;
      var check = ref.rate > 0 ? ref.rate : e.referenceRate;
      if (check > 0 && Math.abs(e.rate - check) / check > 0.05) return;
      var fee = publishedFee(e.fee, route.amt, now);
      if (fee !== null && fee < route.amt) withFee.push({ e: e, stale: f.stale, fee: fee, payout: (route.amt - fee) * e.rate });
      else noFee.push({ e: e, stale: f.stale, fee: null });
    });
    var byName = function (a, b) { return String(a.e.provider).localeCompare(String(b.e.provider)); };
    withFee.sort(function (a, b) { return b.payout - a.payout || byName(a, b); });
    noFee.sort(function (a, b) { return b.e.rate - a.e.rate || byName(a, b); });
    var shown = withFee.length + noFee.length;

    if (!all.length) {
      el("p", "No public provider rates available for this route yet.", box, "gulf-empty");
    } else if (!shown) {
      el("p", "No recent provider rates are available for this route right now. Please check again later.", box, "gulf-empty");
    } else {
      if (withFee.length) {
        el("h3", "With published fees · ranked by amount received after fees", box, "gulf-group");
        var listA = el("ol", "", box, "gulf-list gulf-list-fee");
        withFee.forEach(function (r) { renderGulfRow(listA, r, route, now); });
      }
      if (noFee.length) {
        el("h3", "Without a verified fee · listed separately by exchange rate, not comparable with the rows above", box, "gulf-group gulf-group-nofee");
        if (!withFee.length) box.lastChild.textContent = "Without a verified fee · listed by exchange rate before fees";
        var listB = el("ol", "", box, "gulf-list gulf-list-nofee");
        noFee.forEach(function (r) { renderGulfRow(listB, r, route, now); });
      }
      var hiddenCount = all.length - shown;
      if (hiddenCount > 0) {
        el("p", hiddenCount + " provider rate" + (hiddenCount === 1 ? " is" : "s are") + " hidden because " +
          (hiddenCount === 1 ? "it is" : "they are") + " unavailable or more than 48 hours old.", box, "gulf-meta");
      }
    }

    var refRow = el("div", "", box, "gulf-ref");
    refRow.id = ref.id;
    var refWho = el("div", "", refRow, "gulf-who");
    el("strong", ref.title, refWho, "gulf-name");
    el("span", "Reference only · not a provider quote", refWho, "gulf-kind");
    if (ref.rate > 0) {
      var rr = el("div", "", refRow, "gulf-cell");
      el("span", ref.label, rr, "gulf-k");
      el("strong", "1 " + cur + " = " + fmtRate(ref.rate) + " " + to, rr, "gulf-v");
      var ra = el("div", "", refRow, "gulf-cell");
      el("span", "Reference amount", ra, "gulf-k");
      el("strong", fmtConverted(route.amt * ref.rate, to), ra, "gulf-v");
      var rd = el("div", "", refRow, "gulf-cell");
      el("span", "Rate date", rd, "gulf-k");
      el("span", String(ref.date || "—") + (ref.stale ? " · stale" : ""), rd, "gulf-v");
    } else {
      el("span", route.legacy ? "Official reference rate is unavailable right now." : "Reference rate is unavailable right now.", refRow, "gulf-kind");
    }
    var ract = el("div", "", refRow, "gulf-act");
    gulfLink(ract, ref.url, "View source", "gulf-visit");
  }

  function compare(bypassCache, opts) {
    var historyMode = (opts && opts.historyMode) || "replace";
    if (typeof amountDebounce !== "undefined" && amountDebounce) {
      clearTimeout(amountDebounce);
      amountDebounce = null;
    }
    reset();
    refreshPickerButtons();
    var s = $("fromCur").value, t = $("toCur").value;
    var sc = $("fromCountry").value, tc = $("toCountry").value;
    updateHeroMap(sc, tc);
    var routeKey = [sc, tc, s, t].join(":");
    if (routeKey !== lastRouteKey) {
      currentPayout = "all";
      lastRouteKey = routeKey;
    }
    updateCombinationNotice(sc, tc, s, t);
    if (!knownCountry(sc) || !knownCountry(tc) || !knownCurrency(s) || !knownCurrency(t)) {
      $("results").setAttribute("aria-busy", "false");
      $("status").textContent = "Select a supported sending and receiving country and currency.";
      hideGulfBoard();
      return;
    }
    var amt = parseAmt($("amount").value), id = seq;
    syncUrl(sc, tc, amt, s, t, historyMode);
    runUniversalConversion(bypassCache);
    var amountError = $("amount-error");
    if (!(amt > 0 && isFinite(amt) && amt <= MAX_AMOUNT)) {
      var invalidMessage = "Enter an amount above zero and no more than 1,000,000,000.";
      $("status").textContent = invalidMessage;
      $("amount").setAttribute("aria-invalid", "true");
      if (amountError) { amountError.textContent = invalidMessage; amountError.hidden = false; }
      $("results").setAttribute("aria-busy", "false");
      if ($("receive-preview") && !$("fx-strip")) $("receive-preview").textContent = "—";
      hideGulfBoard();
      return;
    }
    placeGulfBoard(false);
    updateGulfBoard(sc, tc, s, t, amt);
    $("amount").setAttribute("aria-invalid", "false");
    if (amountError) { amountError.textContent = ""; amountError.hidden = true; }
    $("status").textContent = "Checking live provider and bank rates…";
    $("status").classList.remove("status-dup-empty");
    $("results").setAttribute("aria-busy", "true");

    var req = {
      sendCountry: sc,
      receiveCountry: tc,
      sourceCurrency: s,
      targetCurrency: t,
      sendAmount: amt
    };

    var instant = (!bypassCache && ENGINE && typeof ENGINE.getCached === "function") ? ENGINE.getCached(req) : null;
    if (instant && instant.quotes.length) {
      currentList = ENGINE.sanitizeQuotes(instant.quotes, req);
      currentMeta = { s: s, t: t, sc: sc, tc: tc, amt: amt, generatedAt: instant.generatedAt };
      renderReferenceRates(instant.referenceRates, amt, s, t);
      renderStatusChips(instant.quotes, sc, tc, s, t, instant.generatedAt, instant.quotes.length);
      if ($("receive-preview") && !$("fx-strip")) $("receive-preview").textContent = formatCurAmount(instant.quotes[0].recipientGets, t);
      renderBestOffer(sortItems(instant.quotes, "payout"), currentMeta);
      if ($("calc-toolbar")) $("calc-toolbar").hidden = false;
      renderTable();
    } else {
      renderLoadingSkeleton();
    }

    Promise.resolve().then(function () {
      return ENGINE.compare(req, { bypassCache: !!bypassCache });
    }).then(function (payload) {
      if (id !== seq) return;
      if (!payload || !Array.isArray(payload.quotes)) throw new Error("Invalid comparison response");
      $("results").setAttribute("aria-busy", "false");
      var list = ENGINE.sanitizeQuotes(payload.quotes, req);
      var refs = (payload.referenceRates || []).filter(function (r) {
        if (!r || !r.corridor) return false;
        return r.corridor.sourceCurrency === s && r.corridor.targetCurrency === t;
      });
      var statuses = payload.sourceStatuses || [];
      var provStatuses = payload.providerStatuses || [];
      var liveAliases = list.map(function (q) { return q.alias; });

      renderSourceStatuses(statuses);
      renderReferenceRates(refs, amt, s, t);

      currentList = list;
      currentMeta = { s: s, t: t, sc: sc, tc: tc, amt: amt, generatedAt: payload.generatedAt };

      var cachedCount = list.filter(function (x) { return x.freshness === "cached" || x.freshness === "stale"; }).length;
      var failedQuoteSources = statuses.filter(function (st) {
        return (st.category === "provider_aggregator" || st.category === "direct_provider")
          && (st.status === "error" || st.status === "rate_limited" || st.status === "temporarily-unavailable" || st.status === "api-error");
      });

      if (list.length) {
        renderStatusChips(list, sc, tc, s, t, payload.generatedAt, cachedCount);
        var byPayout = sortItems(list, "payout");
        if ($("receive-preview")) {
          $("receive-preview").textContent = formatCurAmount(byPayout[0].recipientGets, t);
          $("receive-preview").title = dataStatusMeta(byPayout[0]).label + " (" + byPayout[0].name + ")";
        }
        if ($("receive-kind")) {
          var topFreshness = byPayout[0].freshness;
          $("receive-kind").textContent = (topFreshness === "stale" ? "Best stale quote · " : topFreshness === "cached" ? "Best cached quote · " : isLiveQuote(byPayout[0]) ? "Best live quote · " : "Best quote · ") + byPayout[0].name;
          $("receive-kind").className = "calc-recv-kind calc-recv-kind-live";
        }
        renderBestOffer(byPayout, currentMeta);
        if ($("calc-toolbar")) $("calc-toolbar").hidden = false;
        renderTable();
      } else {
        if ($("receive-kind")) {
          $("receive-kind").textContent = "Indicative market reference";
          $("receive-kind").className = "calc-recv-kind calc-recv-kind-ref";
        }
        if ($("receive-preview") && !$("fx-strip")) {
          if (refs.length && typeof refs[0].recipientGets === "number") {
            $("receive-preview").textContent = "≈ " + formatCurAmount(refs[0].recipientGets, t);
            $("receive-preview").title = "Indicative market reference (not a provider quote)";
          } else {
            $("receive-preview").textContent = "—";
          }
        }
        var reason = payload.availabilityReason || (failedQuoteSources.length ? "provider-api-unavailable" : "route-not-supported");
        if (failedQuoteSources.length) {
          $("status").textContent = "Live quote service could not be reached right now. No verified remittance providers are currently available for this route.";
        } else {
          $("status").textContent = "No verified remittance providers are currently available for this route.";
          $("status").classList.add("status-dup-empty");
        }
        var emptyBox = $("results");
        if (emptyBox) {
          emptyBox.textContent = "";
          var emptyCard = el("div", "", emptyBox, "empty-quotes-card");
          el("strong", "No verified remittance providers are currently available for this route.", emptyCard, "empty-quotes-title");
          el("p", "Use the separate indicative market reference rate to convert " + s + " → " + t + ". SendRate only displays providers with a verified live quote for this exact corridor.", emptyCard, "empty-quotes-body");
          addGulfJump(emptyCard);
        }
        disablePayoutFilter("Payout options appear when verified quotes are available for this route.");
        renderRouteEmptyDisclosure(reason, sc, tc, s, t);
        if (failedQuoteSources.length) {
          var retryButton = el("button", "Try again", emptyBox.querySelector(".empty-quotes-card"), "btn-secondary retry-quotes");
          retryButton.type = "button";
          retryButton.addEventListener("click", function () { compare(true); });
        }
      }
      renderCheckedSources(payload, list, sc, tc, s, t);

      scheduleAutoRefresh();

    }).catch(function () {
      if (id === seq) {
        $("results").setAttribute("aria-busy", "false");
        showComparisonError(sc, tc, s, t);
      }
    });
  }

  Array.prototype.forEach.call(document.querySelectorAll("#filter-bar .filter-btn"), function (btn) {
    btn.addEventListener("click", function () {
      currentFilter = btn.getAttribute("data-filter") || "all";
      renderTable();
    });
  });

  if ($("payout-filter")) {
    $("payout-filter").addEventListener("change", function () {
      currentPayout = ENGINE.normalizePayoutMethod($("payout-filter").value) || "all";
      renderTable();
    });
  }

  var heroCta = document.querySelector(".hero-primary-cta");
  if (heroCta) {
    heroCta.addEventListener("click", function (ev) {
      if (ev.metaKey || ev.ctrlKey || ev.shiftKey || ev.altKey || ev.button !== 0) return;
      ev.preventDefault();
      var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      ($("transfer-calculator") || $("compare")).scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
      $("amount").focus({ preventScroll: true });
    });
  }

  function placeHomeThemeToggle() {
    var toggle = document.querySelector(".theme-toggle");
    var header = document.querySelector(".site-header .header-inner");
    if (toggle && header) header.appendChild(toggle);
  }
  setTimeout(placeHomeThemeToggle, 0);

  // Relabel quotes that remain on screen after their cache lifetime expires.
  setInterval(function () {
    if (!currentList.length || !currentMeta) return;
    var changed = false;
    currentList = currentList.map(function (q) {
      var base = q.cachedAt || q.retrievedAt;
      // Quotes stay current on screen until the 30-minute auto refresh; only older quotes are labelled stale.
      var ttl = Math.max((Number(q.cacheTtlSeconds) || 300) * 1000, 30 * 60 * 1000);
      if (base && q.freshness !== "stale" && Date.now() - Date.parse(base) > ttl) {
        changed = true;
        return Object.assign({}, q, { freshness: "stale", isStale: true });
      }
      return q;
    });
    if (changed && !document.querySelector("#results .cmp-detail-row:not([hidden])")) {
      renderStatusChips(currentList, currentMeta.sc, currentMeta.tc, currentMeta.s, currentMeta.t, currentMeta.generatedAt, currentList.length);
      renderBestOffer(sortItems(currentList, "payout"), currentMeta);
      renderTable();
    } else if (changed) {
      // Keep an open detail panel intact; update the visible freshness badges in place.
      Array.prototype.forEach.call(document.querySelectorAll("#results .cmp-row"), function (row, i) {
        var sorted = sortItems(filterItems(currentList, currentFilter), currentSort);
        var q = sorted[i];
        if (!q) return;
        var badge = row.querySelector(".cmp-status .qbadge");
        var m = dataStatusMeta(q);
        if (badge) { badge.textContent = m.label; badge.className = m.cls; }
        row.setAttribute("data-freshness", q.freshness);
      });
      var visible = currentPayout === "all" ? currentList : ENGINE.filterPayouts(currentList, currentPayout);
      renderBestOffer(sortItems(visible, "payout"), currentMeta);
      renderStatusChips(currentList, currentMeta.sc, currentMeta.tc, currentMeta.s, currentMeta.t, currentMeta.generatedAt, currentList.length);
    }
  }, 15000);

  if ($("sort-select")) {
    $("sort-select").addEventListener("change", function () {
      currentSort = $("sort-select").value || "payout";
      renderTable();
    });
  }

  if ($("refresh-quotes")) {
    $("refresh-quotes").addEventListener("click", function () {
      compare(true);
    });
  }

  if ($("toggle-autorefresh")) {
    $("toggle-autorefresh").addEventListener("click", function () {
      autoRefreshEnabled = !autoRefreshEnabled;
      var btn = $("toggle-autorefresh");
      btn.setAttribute("aria-pressed", autoRefreshEnabled ? "true" : "false");
      btn.textContent = autoRefreshEnabled ? "Auto-refresh: 30m" : "Auto-refresh: Paused";
      scheduleAutoRefresh();
    });
  }

  if ($("save-comparison")) {
    $("save-comparison").addEventListener("click", function () {
      if (!currentList.length || !currentMeta) return;
      var btn = $("save-comparison");
      var top = sortItems(currentList, "payout")[0];
      var entry = {
        sc: currentMeta.sc,
        tc: currentMeta.tc,
        s: currentMeta.s,
        t: currentMeta.t,
        amt: currentMeta.amt,
        bestProvider: top.name,
        bestRecv: top.recipientGets,
        savedAt: new Date().toISOString()
      };
      try {
        var existing = JSON.parse(localStorage.getItem("sendrate:saved_comparisons") || "[]");
        if (!Array.isArray(existing)) existing = [];
        existing.unshift(entry);
        localStorage.setItem("sendrate:saved_comparisons", JSON.stringify(existing.slice(0, 12)));
        btn.textContent = "Saved";
        setTimeout(function () { btn.textContent = "Save"; }, 2000);
      } catch (err) {
        btn.textContent = "Storage blocked";
      }
    });
  }

  function syncCountryForCurrency(curSelectId, countrySelectId) {
    var code = $(curSelectId).value;
    var curCountry = $(countrySelectId).value;
    if (C[curCountry] === code) return;
    var cc = countryForCurrency(code);
    if (cc) {
      ensureCountry(cc);
      $(countrySelectId).value = cc;
    }
  }

  function localCurrencyForCountry(cc) {
    if (C[cc]) return C[cc];
    var found = Object.keys(CUR_META).filter(function (k) { return CUR_META[k].country === cc; })[0];
    if (found) { C[cc] = found; return found; }
    return "";
  }

  $("fromCountry").onchange = function () {
    var localCur = localCurrencyForCountry($("fromCountry").value);
    if (localCur) {
      ensureCurrency(localCur);
      $("fromCur").value = localCur;
    }
    updatePresetChips($("fromCur").value, parseAmt($("amount").value));
    compare(false, { historyMode: "push" });
  };
  $("toCountry").onchange = function () {
    var localCur = localCurrencyForCountry($("toCountry").value);
    if (localCur) {
      ensureCurrency(localCur);
      $("toCur").value = localCur;
    }
    compare(false, { historyMode: "push" });
  };
  $("fromCur").onchange = function () {
    updatePresetChips($("fromCur").value, parseAmt($("amount").value));
    compare(false, { historyMode: "push" });
  };
  $("toCur").onchange = function () {
    compare(false, { historyMode: "push" });
  };
  window.addEventListener("popstate", function () {
    applyRouteFromUrl(location.search);
    updatePresetChips($("fromCur").value, parseAmt($("amount").value));
    compare(false, { historyMode: "none" });
  });
  if ($("amount-presets")) {
    Array.prototype.forEach.call($("amount-presets").querySelectorAll(".preset-chip"), function (btn) {
      btn.addEventListener("click", function () {
        var val = btn.getAttribute("data-amount");
        $("amount").value = val;
        updatePresetChips($("fromCur").value, Number(val));
        compare(false);
      });
    });
  }
  var amountDebounce = null;
  $("amount").addEventListener("input", function () {
    updatePresetChips($("fromCur").value, parseAmt($("amount").value));
    if (amountDebounce) clearTimeout(amountDebounce);
    amountDebounce = setTimeout(function () { compare(false); }, 220);
  });
  $("amount").onkeydown = function (e) { if (e.key === "Enter") compare(false); };
  $("go").onclick = function () {
    compare(false);
    if ($("amount").getAttribute("aria-invalid") === "true") { $("amount").focus(); return; }
    var card = $("compare-results");
    scrollToSection(card);
    var id = seq;
    var settle = function () {
      if (id !== seq) return;
      if ($("results").getAttribute("aria-busy") === "true") { setTimeout(settle, 100); return; }
      if ($("results").querySelector(".empty-quotes-card") && window.innerWidth <= 640) scrollToSection($("results"), card);
    };
    setTimeout(settle, 50);
  };
  buildPicker();
  loadDynamicCatalog();
  updatePresetChips($("fromCur").value, parseAmt($("amount").value));
  compare(false);
})();
