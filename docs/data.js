window.SR = (function () {
  "use strict";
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
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", blockFraming);
  } else {
    blockFraming();
  }
  function store(k, v) {
    try {
      if (v === undefined) return JSON.parse(localStorage.getItem(k));
      localStorage.setItem(k, JSON.stringify(v));
    } catch (e) {}
    return null;
  }
  function fetchJsonOnce(url) {
    var c = new AbortController(), t = setTimeout(function () { c.abort(); }, 10000);
    return fetch(url, { signal: c.signal }).then(function (r) {
      if (!r.ok) throw new Error(String(r.status));
      return r.json();
    }).finally(function () { clearTimeout(t); });
  }
  function get(url, ttl) {
    var key = "sr-conv:" + url, hit = store(key);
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
  return { store: store, get: get, blockFraming: blockFraming };
})();
