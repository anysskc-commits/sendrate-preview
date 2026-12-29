/* Unified transfer provider and international bank directory with honest live-quote disclosures. */
(function () {
  "use strict";
  var CFG = window.SENDRATE_CONFIG;
  var box = document.getElementById("provider-list");
  var pick = document.getElementById("dest-pick");
  var typePick = document.getElementById("type-pick");
  var LIVE_FEED_ALIASES = ["wise", "remitly", "world-remit", "western-union", "xoom", "ofx", "chase", "wells-fargo"];

  function el(t, text, parent, cls) {
    var e = document.createElement(t);
    if (text) e.textContent = text;
    if (cls) e.className = cls;
    if (parent) parent.appendChild(e);
    return e;
  }

  function render() {
    box.textContent = "";
    var dest = pick ? pick.value : "";
    var instType = typePick ? typePick.value : "";
    var excluded = (CFG.excludedAliases || []).map(function (x) { return x.toLowerCase(); });

    var allItems = (CFG.providers || []).map(function (p) {
      return { kind: "moneyTransferProvider", raw: p };
    }).concat((CFG.banks || []).map(function (b) {
      return { kind: "bank", raw: b };
    }));

    allItems.forEach(function (entry) {
      var p = entry.raw;
      var alias = String(p.alias || "").toLowerCase();
      if (excluded.indexOf(alias) !== -1) return;
      if (instType && entry.kind !== instType) return;
      if (dest && (p.destinations || []).indexOf(dest) === -1) return;

      var card = el("article", "", box, "card");
      var head = el("div", "", card, "quote-head");
      var titleBox = el("div", "", head, "brand-stack");
      el("h2", p.name, titleBox);
      el("span", entry.kind === "bank" ? "Bank" : "Transfer service", titleBox, entry.kind === "bank" ? "inst-tag inst-tag-bank" : "inst-tag inst-tag-transfer");

      var hasFeed = LIVE_FEED_ALIASES.indexOf(alias) !== -1;
      el("span", hasFeed ? "Live quotes on supported corridors" : "Information only · Check official site", head, hasFeed ? "qbadge qbadge-live" : "qbadge qbadge-dir");

      if (entry.kind === "bank") {
        if (p.countries && p.countries.length) {
          el("p", "Primary market: " + p.countries.join(", ") + " · Destinations: " + (p.destinations || []).join(", "), card);
        }
        if (p.channels && p.channels.length) {
          el("p", "Transfer channels: " + p.channels.join(", ") + ".", card);
        }
        if (p.note) el("p", p.note, card, "fine");
      } else {
        el("p", "Covered destinations: " + (p.destinations || []).join(", "), card);
        (p.destinations || []).forEach(function (d) {
          if (dest && d !== dest) return;
          if (p.payouts && p.payouts[d]) {
            el("p", d + " payout methods: " + p.payouts[d].join(", ") + ".", card);
          }
          if (p.speed && p.speed[d]) {
            el("p", d + " delivery note: " + p.speed[d], card, "fine");
          }
        });
      }

      var links = el("p", "", card);
      var a = el("a", "Visit " + p.name + " official site ↗", links, "quote-cta");
      a.href = p.url;
      a.target = "_blank";
      a.rel = "noopener noreferrer";

      if (p.detailsUrl) {
        var sp = el("p", "", card);
        var dLink = el("a", "Official corridor guide ↗", sp);
        dLink.href = p.detailsUrl;
        dLink.target = "_blank";
        dLink.rel = "noopener noreferrer";
      }
    });
  }

  if (pick) pick.addEventListener("change", render);
  if (typePick) typePick.addEventListener("change", render);
  render();
})();
