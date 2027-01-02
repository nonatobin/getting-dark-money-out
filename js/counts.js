/*
 * Anonymous counting: how many visits, claims checked and book taps, and which post sent people here.
 * Sends only an event name, the page, and the ?from= tag. Never names, addresses or typed text.
 * Tags look like ?from=facebook, ?from=linkedin, ?from=x, ?from=instagram, ?from=tiktok, ?from=email.
 */
(function () {
  "use strict";
  var URL_COUNT = "https://fozcxnadtykkqhueryyt.supabase.co/functions/v1/count";
  var page = /\/fact-checker\//.test(location.pathname) ? "fact-checker" : "home";
  var source = "direct";
  try {
    var q = new URLSearchParams(location.search);
    var tag = (q.get("from") || q.get("utm_source") || "").toLowerCase().replace(/[^a-z0-9-]/g, "").slice(0, 24);
    if (tag) sessionStorage.setItem("dmo-from", tag);
    source = sessionStorage.getItem("dmo-from") || "direct";
  } catch (e) { /* private browsing: stay "direct" */ }

  function count(event, detail) {
    if (location.hostname !== "nonatobin.github.io") return;
    try {
      var body = JSON.stringify({ event: event, page: page, source: source, detail: detail || undefined });
      if (!(navigator.sendBeacon && navigator.sendBeacon(URL_COUNT, body))) {
        fetch(URL_COUNT, { method: "POST", body: body, keepalive: true }).catch(function () {});
      }
    } catch (e) { /* counting must never break the page */ }
  }
  window.dmoCount = count;
  count("visit", /\/answers\//.test(location.pathname) ? "answers" : undefined);

  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest("a[href]");
    if (!a) return;
    if (a.href.indexOf("B0HTK9T9HQ") !== -1) count("kindle_click", a.id || undefined);
    else if (a.href.indexOf("B0HWQ5K5SG") !== -1) count("paperback_click", a.id || undefined);
    else if (page === "home" && /\/fact-checker\//.test(a.href)) count("to_checker");
    else if (page === "fact-checker" && a.hasAttribute("data-to-app")) count("to_app");
  }, true);
})();
