/**
 * Getting Dark Money Out: Built-in Verbal AI Fixer & Bug Triage Agent
 * Mode A: Safe deterministic instant screen/draft fixes (<200ms, zero eval, 1-click Undo).
 * Mode B: Sanitizes spoken/typed bug reports and feature ideas, assigns Ticket ID,
 *         persists in localStorage, exports JSON/text for Gemini, and optionally
 *         POSTs to window.DMO_FIXER_ENDPOINT when deployed.
 */
(function () {
  "use strict";

  var TICKETS_STORAGE_KEY = "dmo_fixer_tickets_v1";
  var MAX_TICKET_CHARS = 1200;

  var dialog = null;
  var inputEl = null;
  var statusEl = null;
  var resultEl = null;
  var micBtn = null;
  var undoBtn = null;
  var ticketListEl = null;
  var ticketCountEl = null;
  var recognition = null;
  var isListening = false;
  var lastLiveSnapshot = null;

  function sanitizePii(text) {
    var clean = String(text || "").slice(0, MAX_TICKET_CHARS);
    clean = clean.replace(/\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g, "[REDACTED_EMAIL]");
    clean = clean.replace(/(?:\+?1[\s.-]?)?(?:\(\d{3}\)|\d{3})[\s.-]?\d{3}[\s.-]?\d{4}\b/g, "[REDACTED_PHONE]");
    clean = clean.replace(/\b\d{1,6}\s+[A-Za-z0-9.\s]{2,36}\b(?:St|Street|Ave|Avenue|Rd|Road|Blvd|Boulevard|Dr|Drive|Ln|Lane|Ct|Court|Way|Pkwy|Parkway|Cir|Circle|Pl|Place)\b\.?/gi, "[REDACTED_ADDRESS]");
    clean = clean.replace(/\b\d{3}-\d{2}-\d{4}\b/g, "[REDACTED_ID]");
    return clean.replace(/\s+/g, " ").trim();
  }

  function loadTickets() {
    try {
      var raw = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_e) {
      return [];
    }
  }

  function saveTickets(list) {
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(list));
    } catch (_e) {
      // Ignore storage quota issues safely
    }
  }

  function makeTicketId() {
    var d = new Date();
    var y = d.getFullYear();
    var m = String(d.getMonth() + 1).padStart(2, "0");
    var day = String(d.getDate()).padStart(2, "0");
    var seq = String(Math.floor(1000 + Math.random() * 9000));
    return "DMO-FIX-" + y + m + day + "-" + seq;
  }

  function setStatus(msg) {
    if (statusEl) statusEl.textContent = msg;
  }

  function setResult(msg, isGood) {
    if (!resultEl) return;
    resultEl.textContent = msg;
    resultEl.className = "fixer-result callout " + (isGood ? "callout-positive" : "callout-warm");
    resultEl.hidden = false;
  }

  function captureSnapshot() {
    var select = document.getElementById("jurisdiction-select");
    var activePerspBtn = document.querySelector("[data-perspective].is-active");
    var activeFmtBtn = document.querySelector("[data-format].is-active");
    return {
      largeText: document.documentElement.classList.contains("fixer-text-lg"),
      highContrast: document.documentElement.classList.contains("fixer-high-contrast"),
      stateCode: select ? select.value : "",
      perspective: activePerspBtn ? activePerspBtn.getAttribute("data-perspective") : "",
      format: activeFmtBtn ? activeFmtBtn.getAttribute("data-format") : ""
    };
  }

  function undoLastLiveFix() {
    if (!lastLiveSnapshot) {
      setResult("Nothing to undo yet.", false);
      return;
    }
    var snap = lastLiveSnapshot;
    document.documentElement.classList.toggle("fixer-text-lg", Boolean(snap.largeText));
    document.documentElement.classList.toggle("fixer-high-contrast", Boolean(snap.highContrast));

    var select = document.getElementById("jurisdiction-select");
    if (select && snap.stateCode && select.value !== snap.stateCode) {
      select.value = snap.stateCode;
      select.dispatchEvent(new Event("change", { bubbles: true }));
    }
    if (snap.perspective) {
      var pBtn = document.querySelector('[data-perspective="' + snap.perspective + '"]');
      if (pBtn) pBtn.click();
    }
    if (snap.format) {
      var fBtn = document.querySelector('[data-format="' + snap.format + '"]');
      if (fBtn) fBtn.click();
    }
    if (window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") {
      try { window.speechSynthesis.cancel(); } catch (_e) {}
    }
    lastLiveSnapshot = null;
    if (undoBtn) undoBtn.hidden = true;
    setResult("Reverted the previous live screen fix.", true);
  }

  function matchJurisdictionFromSpeech(lowText) {
    var select = document.getElementById("jurisdiction-select");
    if (!select) return null;
    var opts = Array.prototype.slice.call(select.options);
    // Check explicit state name mentions (longest match first so "West Virginia" beats "Virginia")
    var scored = [];
    opts.forEach(function (opt) {
      var code = String(opt.value || "").trim().toUpperCase();
      var label = String(opt.textContent || "");
      var nameOnly = label.replace(/\([A-Z]{2}\)/g, "").trim().toLowerCase();
      if (nameOnly && lowText.indexOf(nameOnly) !== -1) {
        scored.push({ code: code, name: nameOnly, len: nameOnly.length });
      }
    });
    if (scored.length > 0) {
      scored.sort(function (a, b) { return b.len - a.len; });
      return scored[0];
    }
    var abbrevMatches = lowText.match(/\b(nv|ca|az|fl|tx|ny|oh|hi|mt|dc|pr)\b/i);
    if (abbrevMatches) {
      var targetCode = abbrevMatches[1].toUpperCase();
      var found = opts.find(function (o) { return o.value === targetCode; });
      if (found) return { code: found.value, name: found.textContent };
    }
    return null;
  }

  function tryInstantLiveFix(rawText) {
    var low = String(rawText || "").toLowerCase().trim();
    if (!low) return { handled: false };

    // 1. Larger / smaller / normal text size
    if (/\b(bigger|larger|increase|zoom in|hard to read|font size)\b/.test(low) && !/\bsmaller\b/.test(low)) {
      lastLiveSnapshot = captureSnapshot();
      document.documentElement.classList.add("fixer-text-lg");
      if (undoBtn) undoBtn.hidden = false;
      return { handled: true, summary: "Instant Live Fix applied: Increased page text size across the app for easier reading." };
    }
    if (/\b(smaller|normal text|reset text|default size)\b/.test(low)) {
      lastLiveSnapshot = captureSnapshot();
      document.documentElement.classList.remove("fixer-text-lg");
      if (undoBtn) undoBtn.hidden = false;
      return { handled: true, summary: "Instant Live Fix applied: Restored standard page text size." };
    }

    // 2. High contrast toggle
    if (/\b(high contrast|contrast|dark mode|brighter|easier to see)\b/.test(low)) {
      lastLiveSnapshot = captureSnapshot();
      var turnOff = /\b(off|disable|normal colors|turn off)\b/.test(low);
      document.documentElement.classList.toggle("fixer-high-contrast", !turnOff);
      if (undoBtn) undoBtn.hidden = false;
      return {
        handled: true,
        summary: turnOff
          ? "Instant Live Fix applied: Restored warm paper daylight colors."
          : "Instant Live Fix applied: Turned ON High Contrast mode across the app."
      };
    }

    // 3. Read draft aloud
    if (/\b(read.*aloud|read.*draft|speak.*draft|stop reading)\b/.test(low)) {
      var stopRead = /\bstop\b/.test(low);
      if (window.speechSynthesis && typeof window.speechSynthesis.cancel === "function") {
        window.speechSynthesis.cancel();
        if (stopRead) {
          return { handled: true, summary: "Instant Live Fix applied: Stopped audio playback." };
        }
        var subj = (document.getElementById("script-subject-output")?.textContent || "").trim();
        var body = (document.getElementById("script-body-output")?.textContent || "").trim();
        var utterText = (subj ? ("Subject: " + subj + ". ") : "") + body;
        if (utterText && typeof window.SpeechSynthesisUtterance === "function") {
          var u = new SpeechSynthesisUtterance(utterText.slice(0, 1200));
          window.speechSynthesis.speak(u);
          return { handled: true, summary: "Instant Live Fix applied: Reading your personalized draft aloud now." };
        }
      }
      return { handled: true, summary: "Instant Live Fix checked: Audio voice synthesis is unavailable on this browser device, so your draft remains highlighted in Section 01." };
    }

    // 4. Switch tone framing
    if (/\b(conservative|progressive|independent)\b/.test(low) && !/\bbug\b|\bbroken\b|\bfix\b/.test(low)) {
      var pKey = low.match(/\b(conservative|progressive|independent)\b/)[1];
      var pBtn = document.querySelector('[data-perspective="' + pKey + '"]');
      if (pBtn) {
        lastLiveSnapshot = captureSnapshot();
        pBtn.click();
        if (undoBtn) undoBtn.hidden = false;
        return { handled: true, summary: "Instant Live Fix applied: Switched outreach script framing to " + pKey + "." };
      }
    }

    // 5. Switch jurisdiction
    if (/\b(switch to|change to|show me|go to|open)\b/.test(low) && !/\btracker\b/.test(low)) {
      var jurMatch = matchJurisdictionFromSpeech(low);
      if (jurMatch) {
        var select = document.getElementById("jurisdiction-select");
        if (select) {
          lastLiveSnapshot = captureSnapshot();
          select.value = jurMatch.code;
          select.dispatchEvent(new Event("change", { bubbles: true }));
          if (undoBtn) undoBtn.hidden = false;
          return { handled: true, summary: "Instant Live Fix applied: Switched active jurisdiction to " + jurMatch.code + "." };
        }
      }
    }

    // 6. Jump to a specific section
    var jumpMap = [
      { re: /\b(jump|go to|scroll).*(lookup|address|legislator)/, id: "section-action", label: "Address Lookup & Scripts" },
      { re: /\b(jump|go to|scroll).*(workbook|beta|sign up|signup|email list)/, id: "section-beta", label: "Free Nevada Workbook & Fact Checker" },
      { re: /\b(jump|go to|scroll).*(charter|law works|mechanism)/, id: "section-mechanism", label: "Charter Law vs. Speech Caps" },
      { re: /\b(jump|go to|scroll).*(court|lawsuit|tracker)/, id: "section-courts", label: "Montana and Hawaii Tracker" },
      { re: /\b(jump|go to|scroll).*(checklist|book tour|roadmap)/, id: "section-roadmap", label: "Book Tour & 5-Step Checklist" }
    ];
    for (var i = 0; i < jumpMap.length; i++) {
      if (jumpMap[i].re.test(low)) {
        var target = document.getElementById(jumpMap[i].id);
        if (target) {
          dialog.close();
          target.scrollIntoView({ behavior: "smooth" });
          return { handled: true, summary: "Instant Live Fix applied: Scrolled to " + jumpMap[i].label + "." };
        }
      }
    }

    return { handled: false };
  }

  function detectVisibleSection() {
    var ids = ["section-action", "section-beta", "section-mechanism", "section-evidence", "section-courts", "section-roadmap"];
    var mid = window.innerHeight * 0.4;
    for (var i = 0; i < ids.length; i++) {
      var el = document.getElementById(ids[i]);
      if (!el) continue;
      var r = el.getBoundingClientRect();
      if (r.top <= mid && r.bottom >= 80) return ids[i];
    }
    return "section-action";
  }

  function classifyQueueKind(text) {
    var low = text.toLowerCase();
    if (/\b(feature|idea|add|wish|would love|could you add|new button)\b/.test(low)) return "feature_request";
    return "bug_report";
  }

  function renderTickets() {
    if (!ticketListEl || !ticketCountEl) return;
    var list = loadTickets();
    ticketCountEl.textContent = list.length + (list.length === 1 ? " queued item" : " queued items");
    while (ticketListEl.firstChild) ticketListEl.removeChild(ticketListEl.firstChild);

    if (list.length === 0) {
      var emptyP = document.createElement("p");
      emptyP.className = "field-hint";
      emptyP.style.margin = "0";
      emptyP.textContent = "No queued bug or feature tickets yet. Speak or type a request above to test instant fixes or log a Gemini staging ticket.";
      ticketListEl.appendChild(emptyP);
      return;
    }

    list.slice(0, 6).forEach(function (t) {
      var card = document.createElement("div");
      card.className = "fixer-ticket-item";

      var top = document.createElement("div");
      top.className = "fixer-ticket-head";
      var idStrong = document.createElement("strong");
      idStrong.textContent = t.ticket_id;
      var badge = document.createElement("span");
      badge.className = "tag tag-slate";
      badge.textContent = (t.kind === "feature_request" ? "Feature" : "Bug") + " | " + (t.state_code || "NV");
      top.appendChild(idStrong);
      top.appendChild(badge);

      var bodyP = document.createElement("p");
      bodyP.style.margin = "0.35rem 0 0";
      bodyP.textContent = t.sanitized_text;

      var metaP = document.createElement("p");
      metaP.className = "field-hint";
      metaP.style.margin = "0.25rem 0 0";
      metaP.textContent = "Status: " + t.status + " (" + t.created_at + ")";

      card.appendChild(top);
      card.appendChild(bodyP);
      card.appendChild(metaP);
      ticketListEl.appendChild(card);
    });
  }

  async function submitFixerRequest(rawInput) {
    var trimmed = String(rawInput || "").trim();
    if (trimmed.length < 3) {
      setResult("Please speak or type a few words first (for example: 'Make the text bigger' or 'The official lookup button needs a larger label').", false);
      return;
    }

    var instant = tryInstantLiveFix(trimmed);
    if (instant.handled) {
      setResult(instant.summary, true);
      setStatus("Live fix completed immediately on your screen.");
      return;
    }

    var sanitized = sanitizePii(trimmed);
    var select = document.getElementById("jurisdiction-select");
    var stateCode = select && select.value ? select.value : "NV";
    var ticket = {
      ticket_id: makeTicketId(),
      kind: classifyQueueKind(sanitized),
      state_code: stateCode,
      page_section: detectVisibleSection(),
      sanitized_text: sanitized,
      status: "Saved locally for Gemini staging fix",
      created_at: new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    };

    var endpoint = typeof window.DMO_FIXER_ENDPOINT === "string" ? window.DMO_FIXER_ENDPOINT.trim() : "";
    if (endpoint) {
      try {
        var resp = await fetch(endpoint, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(ticket)
        });
        if (resp.ok) {
          var out = await resp.json();
          ticket.status = out?.triage?.suggested_user_reply || "Triaged by Gemini Worker";
        }
      } catch (_netErr) {
        ticket.status = "Saved offline for Gemini triage";
      }
    }

    var tickets = loadTickets();
    tickets.unshift(ticket);
    saveTickets(tickets.slice(0, 50));
    renderTickets();
    setResult(
      "Ticket " + ticket.ticket_id + " saved! Any accidental phone, email, or street text was automatically scrubbed. Use Export Fixer Queue (.json) below to hand this queue directly to Gemini.",
      true
    );
    setStatus("Logged " + ticket.ticket_id + " cleanly.");
  }

  function toggleVoiceMic() {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) {
      setStatus("Voice microphone input is not enabled in this browser. Type your request below or tap one of the quick-test buttons.");
      if (inputEl) inputEl.focus();
      return;
    }
    if (isListening && recognition) {
      recognition.stop();
      isListening = false;
      if (micBtn) micBtn.textContent = "Start Voice Request";
      setStatus("Voice capture paused.");
      return;
    }
    recognition = new SR();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    isListening = true;
    if (micBtn) micBtn.textContent = "Listening... Tap to Stop";
    setStatus("Listening clearly... say a command like 'Make the text bigger' or describe a bug or idea.");

    recognition.onresult = function (ev) {
      var transcript = ev?.results?.[0]?.[0]?.transcript || "";
      if (inputEl) inputEl.value = transcript;
      isListening = false;
      if (micBtn) micBtn.textContent = "Start Voice Request";
      if (transcript) submitFixerRequest(transcript);
    };
    recognition.onerror = function (ev) {
      isListening = false;
      if (micBtn) micBtn.textContent = "Start Voice Request";
      setStatus("Microphone notice (" + (ev?.error || "unavailable") + "). Please type below or tap a quick-test chip.");
    };
    recognition.onend = function () {
      isListening = false;
      if (micBtn) micBtn.textContent = "Start Voice Request";
    };
    try {
      recognition.start();
    } catch (_err) {
      isListening = false;
      if (micBtn) micBtn.textContent = "Start Voice Request";
      setStatus("Please type your bug report or display request in the box below.");
    }
  }

  function exportQueueJson() {
    var tickets = loadTickets();
    var payload = JSON.stringify({ exported_at: new Date().toISOString(), app: "DMO_Evergreen_v2", tickets: tickets }, null, 2);
    var blob = new Blob([payload], { type: "application/json;charset=utf-8" });
    var url = URL.createObjectURL(blob);
    var a = document.createElement("a");
    a.href = url;
    a.download = "dmo_fixer_queue.json";
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
    setStatus("Downloaded dmo_fixer_queue.json with " + tickets.length + " ticket(s).");
  }

  function initFixer() {
    dialog = document.getElementById("fixer-dialog");
    if (!dialog) return;

    inputEl = document.getElementById("fixer-input");
    statusEl = document.getElementById("fixer-status");
    resultEl = document.getElementById("fixer-result");
    micBtn = document.getElementById("fixer-mic-btn");
    undoBtn = document.getElementById("fixer-undo-btn");
    ticketListEl = document.getElementById("fixer-ticket-list");
    ticketCountEl = document.getElementById("fixer-ticket-count");

    var openTriggers = document.querySelectorAll("[data-open-fixer]");
    openTriggers.forEach(function (btn) {
      btn.addEventListener("click", function () {
        renderTickets();
        if (typeof dialog.showModal === "function") {
          dialog.showModal();
        } else {
          dialog.setAttribute("open", "");
        }
        if (inputEl) inputEl.focus();
      });
    });

    var closeBtn = document.getElementById("fixer-close-btn");
    if (closeBtn) {
      closeBtn.addEventListener("click", function () {
        if (typeof dialog.close === "function") dialog.close();
        else dialog.removeAttribute("open");
      });
    }

    dialog.addEventListener("click", function (ev) {
      if (ev.target === dialog && typeof dialog.close === "function") {
        dialog.close();
      }
    });

    if (micBtn) micBtn.addEventListener("click", toggleVoiceMic);
    if (undoBtn) undoBtn.addEventListener("click", undoLastLiveFix);

    var submitBtn = document.getElementById("fixer-submit-btn");
    if (submitBtn) {
      submitBtn.addEventListener("click", function () {
        submitFixerRequest(inputEl ? inputEl.value : "");
      });
    }

    document.querySelectorAll("[data-fixer-preset]").forEach(function (chip) {
      chip.addEventListener("click", function () {
        var cmd = chip.getAttribute("data-fixer-preset") || "";
        if (inputEl) inputEl.value = cmd;
        submitFixerRequest(cmd);
      });
    });

    var exportBtn = document.getElementById("fixer-export-btn");
    if (exportBtn) exportBtn.addEventListener("click", exportQueueJson);

    var copyTicketBtn = document.getElementById("fixer-copy-btn");
    if (copyTicketBtn) {
      copyTicketBtn.addEventListener("click", async function () {
        var tickets = loadTickets();
        if (!tickets.length) {
          setStatus("Log a bug or feature ticket first before copying.");
          return;
        }
        var latest = JSON.stringify(tickets[0], null, 2);
        try {
          if (navigator.clipboard && navigator.clipboard.writeText) {
            await navigator.clipboard.writeText(latest);
          }
          setStatus("Copied latest ticket " + tickets[0].ticket_id + " for Gemini.");
        } catch (_e) {
          setStatus("Latest ticket " + tickets[0].ticket_id + " is ready in the list below.");
        }
      });
    }

    renderTickets();
  }

  document.addEventListener("DOMContentLoaded", initFixer);
})();
