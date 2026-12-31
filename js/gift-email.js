/*
 * "Email me the Fact Checker."
 * The form and every button that mentions it stay hidden until the email really works:
 * on must be true AND sendTo must be the address of the Google script that sends it.
 * Turn it on only after a test email has arrived. Nothing is sent or kept while it is off.
 */
(function () {
  "use strict";
  var GIFT_EMAIL = window.GIFT_EMAIL || {
    on: false,
    sendTo: ""
  };
  var EMAIL_RE = /^[^\s@<>"?&#]+@[^\s@<>"?&#]+\.[^\s@<>"?&#]+$/;
  var working = GIFT_EMAIL.on === true && /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(GIFT_EMAIL.sendTo);

  var SENT = "Thank you. Look for one email from Nona in the next few minutes. If you don't see it, look in your spam folder. If this address already got it, or asked us to stop, we won't send another.";
  var NOT_SENT = "Sorry, the email didn't go out. You don't need it to use the Fact Checker: it is open now, free, on this website. You can save the page as a bookmark.";

  var UNSURE = "We couldn't tell if the email went out. Look for it in a few minutes. The Fact Checker is open now, free, on this website either way.";

  function start() {
    document.querySelectorAll("[data-email-on]").forEach(function (el) { el.hidden = !working; });
    document.querySelectorAll("[data-email-off]").forEach(function (el) { el.hidden = working; });
    if (working) document.querySelectorAll("form.gift-form").forEach(wire);
  }

  function wire(form) {
    var email = form.elements.email;
    var error = form.querySelector(".gift-error");
    var status = form.querySelector(".gift-status");
    var button = form.querySelector("button");
    var label = button.textContent;
    var busy = false;

    function showError(bad) {
      email.setAttribute("aria-invalid", bad ? "true" : "false");
      error.hidden = !bad;
    }
    email.addEventListener("input", function () { if (EMAIL_RE.test(email.value.trim())) showError(false); });

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (busy) return;
      var address = email.value.trim();
      if (!EMAIL_RE.test(address)) { showError(true); email.focus(); return; }
      showError(false);
      busy = true;
      button.textContent = "Sending...";
      status.textContent = "";
      var from = "direct";
      try { from = sessionStorage.getItem("dmo-from") || "direct"; } catch (_) { /* private browsing */ }

      var stop = new AbortController();
      var timer = setTimeout(function () { stop.abort(); }, 25000);
      // Plain text keeps the browser from asking Google a question first that its scripts can't answer.
      fetch(GIFT_EMAIL.sendTo, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify({
          email: address,
          name: form.elements.name.value.trim(),
          updates: form.elements.updates.checked,
          website: form.elements.website.value,
          page: form.getAttribute("data-gift-source"),
          from: from
        }),
        signal: stop.signal
      }).then(function (r) { return r.json(); }).then(function (r) {
        return r && r.ok === true && r.sent === true ? "sent" : "not-sent";
      }).catch(function () { return "unsure"; }).then(function (result) {
        clearTimeout(timer);
        busy = false;
        button.textContent = label;
        status.textContent = result === "sent" ? SENT : result === "not-sent" ? NOT_SENT : UNSURE;
        if (result === "sent") form.reset();
        if (window.dmoCount) window.dmoCount("gift_email", result);
      });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start);
  else start();
})();
