(function () {
  "use strict";
  if (window.top !== window.self) { document.body.textContent = "Open SendRate in its own tab."; return; }
  var DAY = 86400000, PERIODS = [1, 7, 30, 365];
  function iso(ms) { return new Date(ms).toISOString().slice(0, 10); }
  function shortDate(d) {
    var m = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    return window.innerWidth <= 719 && /^\d{4}-\d{2}-\d{2}$/.test(d) ? Number(d.slice(8)) + " " + m[Number(d.slice(5, 7)) - 1] : d;
  }
  function cell(tag, text) { var n = document.createElement(tag); n.textContent = text; return n; }
  function load(base, dest) {
    var now = Date.now(), ctrl = new AbortController(), timer = setTimeout(function () { ctrl.abort(); }, 15000);
    return fetch("https://api.frankfurter.dev/v2/rates?base=" + base + "&quotes=" + dest + "&from=" + iso(now - 380 * DAY) + "&to=" + iso(now), { signal: ctrl.signal })
      .then(function (r) { if (!r.ok) throw new Error("HTTP"); return r.json(); })
      .then(function (data) {
        var pts = data.filter(function (p) {
          return p && p.base === base && p.quote === dest && typeof p.rate === "number" && p.rate > 0 && p.rate <= 1000000 &&
            /^\d{4}-\d{2}-\d{2}$/.test(p.date) && Date.parse(p.date) <= now + DAY;
        }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        var last = pts[pts.length - 1];
        if (!last || now - Date.parse(last.date) > 15 * DAY) throw new Error("stale");
        var changes = PERIODS.map(function (days) {
          var target = Date.parse(last.date) - days * DAY;
          var old = pts.filter(function (p) { return Date.parse(p.date) <= target; }).pop();
          /* A gap of more than 10 days means there is no honest comparison point. */
          return old && target - Date.parse(old.date) <= 10 * DAY ? (last.rate / old.rate - 1) * 100 : null;
        });
        return { rate: last.rate, date: last.date, changes: changes };
      })
      .catch(function () { return null; })
      .finally(function () { clearTimeout(timer); });
  }
  var body = document.getElementById("market-rows"), ok = 0, jobs = [];
  ["USD", "GBP", "EUR", "AUD", "CAD", "AED"].forEach(function (base) {
    ["NPR", "INR"].forEach(function (dest) {
      var tr = document.createElement("tr");
      tr.appendChild(cell("th", base + "/" + dest));
      body.appendChild(tr);
      jobs.push(load(base, dest).then(function (r) {
        tr.appendChild(cell("td", r ? r.rate.toLocaleString("en-US", { maximumFractionDigits: 4 }) : "Unavailable"));
        (r ? r.changes : PERIODS.map(function () { return null; })).forEach(function (c) {
          var td = cell("td", c === null ? "—" : (c > 0 ? "+" : "") + c.toFixed(2) + "%");
          if (c) td.className = c > 0 ? "up" : "down";
          tr.appendChild(td);
        });
        var dc = cell("td", r ? shortDate(r.date) : "—"); if (r) dc.setAttribute("data-date", r.date); tr.appendChild(dc);
        if (r) ok++;
      }));
    });
  });
  var wide = window.innerWidth > 719;
  window.addEventListener("resize", function () {
    if ((window.innerWidth > 719) === wide) return;
    wide = window.innerWidth > 719;
    Array.prototype.forEach.call(body.querySelectorAll("tr"), function (tr) {
      var td = tr.lastElementChild, full = td && td.getAttribute("data-date");
      if (full) td.textContent = shortDate(full);
    });
  });
  Promise.all(jobs).then(function () {
    document.getElementById("market-status").textContent = ok ? ok + " of 12 pairs loaded." : "Rates are unavailable right now. Please reload later.";
  });
})();
