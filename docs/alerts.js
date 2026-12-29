(function () {
  "use strict";
  var $ = function (i) { return document.getElementById(i); };
  function parseAmt(v) {
    var clean = String(v || "").replace(/[\u0966-\u096F]/g, function (d) { return String(d.charCodeAt(0) - 0x0966); }).replace(/[,\s]/g, "");
    return parseFloat(clean);
  }
  function list() { return SR.store("sr-alerts") || []; }
  function draw() {
    $("alerts").textContent = list().length ? "" : "No alerts saved.";
    list().forEach(function (x, i) {
      var p = document.createElement("p"), t = document.createElement("span"), del = document.createElement("button");
      p.className = "alert-item";
      t.textContent = x.a + " to " + x.b + " at " + x.target + " or higher. Checking… ";
      del.textContent = "Remove"; del.type = "button"; del.className = "alert-remove";
      del.onclick = function () { var l = list(); l.splice(i, 1); SR.store("sr-alerts", l); draw(); };
      p.append(t, del); $("alerts").appendChild(p);
      SR.get(window.SENDRATE_CONFIG.ratesApi + "?base=" + x.a + "&quotes=" + x.b, 3600000).then(function (e) {
        var r = e.data && e.data[0];
        if (!r || !(r.rate > 0)) { t.textContent = x.a + " to " + x.b + ": rate unavailable. "; return; }
        t.textContent = x.a + " to " + x.b + ": target " + x.target + ", latest " + r.rate + " (" + r.date + "). " + (r.rate >= x.target ? "Target reached. " : "Not reached. ");
      }).catch(function () { t.textContent = x.a + " to " + x.b + ": rate unavailable. "; });
    });
  }
  $("add").onclick = function () {
    var a = $("a").value.trim().toUpperCase(), b = $("b").value.trim().toUpperCase(), v = parseAmt($("target").value), l = list();
    if (!/^[A-Z]{3}$/.test(a) || !/^[A-Z]{3}$/.test(b) || a === b || !(v > 0)) { $("msg").textContent = "Enter two different 3-letter codes and a target above zero."; return; }
    if (l.length >= 3) { $("msg").textContent = "The free limit is 3 alerts. Remove one first."; return; }
    l.push({ a: a, b: b, target: v }); SR.store("sr-alerts", l); $("msg").textContent = ""; draw();
  };
  draw();
})();
