/**
 * Getting Dark Money Out - Standalone LIVE BETA Web App Controller
 * 100% standalone static browser app with safe DOM rendering (no untrusted innerHTML).
 * PUBLICATION RED: Staged webhook config is disabled by default; zero external POST calls.
 */
(function () {
  "use strict";

  // PUBLICATION RED: Staged webhook configuration disabled until Nona gives explicit approval.
  const STAGED_WEBHOOK_CONFIG = {
    enabled: false,
    endpointUrl: ""
  };

  const STORAGE_STATE_KEY = "dmo_evergreen_state_v2";
  const STORAGE_SIGNUPS_KEY = "dmo_evergreen_signups_v2";

  const MECHANISM_DATA = {
    charter: [
      {
        dim: "Constitutional & Statutory Hook",
        val: "State reservation clauses (for example, Nev. Const. art. 8, sec. 1; Ariz. Const. art. XIV, sec. 2; Fla. Stat. 607.0102; D.C. Code sec. 29-107.01(a)) expressly allow legislatures to alter or repeal corporate charter powers."
      },
      {
        dim: "Core Principle",
        val: "The idea is that states create corporations, so they can decide which powers a corporation has. Supporters point to the 1819 Dartmouth College case. The first judge to rule on a law like this said relying on that case was \"misplaced\"."
      },
      {
        dim: "Which Races",
        val: "Hawaii's law covers state and local candidates, political parties and certified ballot questions. It doesn't cover races for Congress or president. Montana's law covers elections held in Montana. No court has said yet whether that includes federal races."
      },
      {
        dim: "Personal Speech",
        val: "Hawaii's law says it does not regulate any natural person's rights to speech, petition, or association. People can still give and volunteer on their own."
      },
      {
        dim: "Press & Political Committees",
        val: "The law exempts bona fide news, but the judge said that likely wouldn't protect one nonprofit's own election activities. Political committees (PACs) formed solely for politics may still operate, without corporate money for state or local races or ballot questions."
      },
      {
        dim: "In Court So Far",
        val: "One early order, on December 17, 2026, went against Hawaii, for one nonprofit. The judge said the group is likely to win its free-speech claim, and that the parts about Hawaii nonprofit corporations are likely unconstitutional. There is no final ruling on Hawaii's law or Montana's."
      },
      {
        dim: "HOA Treasuries",
        val: "Reaches incorporated or LLC-organized homeowners associations (such as under NRS 116.3101) spending assessments on candidates or certified ballot questions."
      }
    ],
    speech: [
      {
        dim: "Constitutional & Statutory Hook",
        val: "Attempts to cap or restrict political speech after money is already inside corporate treasuries."
      },
      {
        dim: "Core Principle",
        val: "Assumes corporations hold broad general-purpose powers, then tries to prove a compelling government interest to restrict spending."
      },
      {
        dim: "Personal Speech",
        val: "Often blurs corporate treasury rules with individual expression in federal litigation."
      },
      {
        dim: "16-Year Track Record",
        val: "Repeatedly struck down in federal courts following Citizens United (2010)."
      },
      {
        dim: "Disclosure Fallback",
        val: "States such as Nevada (AB 497 in 2025) turned to post-spending disclosure rather than defining corporate charter powers at the source."
      }
    ]
  };

  const COVERAGE_ITEMS = [
    {
      id: "for-profit",
      status: "COVERED",
      title: "For-Profit Corporations & LLCs",
      summary: "State-chartered business entities (e.g., NRS ch. 78, 80, 86).",
      detail: "The model bill amends state entity statutes so corporate charters exclude spending on candidates or certified ballot questions, narrowing broad 'engage in any lawful activity' language such as NRS 78.060."
    },
    {
      id: "hoas",
      status: "COVERED",
      title: "Homeowners Associations (HOAs)",
      summary: "Incorporated or LLC-organized associations (e.g., NRS 116.3101).",
      detail: "Where state law requires HOAs to organize as a covered entity (like Nevada NRS 116.3101(4)(a)), a charter-powers bill stops HOA treasury funds from spending on candidates or certified ballot questions. It does not ban legislative lobbying."
    },
    {
      id: "nonprofits-unions",
      status: "COVERED",
      title: "Nonprofits, Partnerships & Associations",
      summary: "Includes 501(c)(4)/(c)(6) entities, trusts, credit unions & unincorporated associations.",
      detail: "Mapped in the Nevada draft bill across 12 NRS entity chapters (78, 80, 81, 82, 84, 86, 87, 87A, 88, 88A, 89, and 672) plus NRS ch. 294A. Unincorporated nonprofit associations can include labor unions."
    },
    {
      id: "out-of-state",
      status: "COVERED (UNTESTED)",
      title: "Out-of-State Entities Spending Here",
      summary: "Foreign entities qualified, doing business, or spending in state elections.",
      detail: "Section 14 of the draft bill applies parity rules so out-of-state entities hold no greater powers than domestic entities. Section 14(4) adds a whole-act trigger that is legally untested: one final court loss on the foreign-entity rule ends the entire act."
    },
    {
      id: "individuals",
      status: "UNTOUCHED",
      title: "Natural Persons' Speech & Giving",
      summary: "People can still speak, give and volunteer on their own.",
      detail: "Hawaii's Act 11 says it does not regulate any natural person's rights to speech, petition, or association. People can still give and volunteer on their own."
    },
    {
      id: "press-pacs",
      status: "EXEMPT",
      title: "News Media, Press & Dedicated PACs",
      summary: "Bona fide news is exempt. So are committees that exist solely for politics.",
      detail: "Hawaii's law exempts bona fide news stories, commentary and editorials run by newspapers, broadcasters, periodicals and blogs that no party, political committee or candidate controls. The judge in the Hawaii case said that likely wouldn't protect one nonprofit's own election activities. PACs that exist only for politics may still operate, but corporations could no longer give them money for state or local races or ballot questions."
    }
  ];

  const CHAPTERS_DATA = [
    {
      part: "Foreword & Part One: The Problem You Already Feel (Chapters 1 to 3A)",
      detail: "Follows one political dollar through 501(c)(4) and 501(c)(6) conduits; compares outside spending in 2008 and 2024; and documents public-record legislative examples."
    },
    {
      part: "Part Two: The 200-Year-Old Idea That Changed the Game (Chapters 4 to 7)",
      detail: "Explains the 1819 Dartmouth College charter principle, walks through Hawaii Act 11 (50 to 1 House, 24 to 0 Senate with 1 excused), covers Montana I-194 (certified Nov 30, 2026 at ~65.6% Yes), and presents honest federal court status."
    },
    {
      part: "Part Three: Your Turn & Citizen Toolkits (Chapters 8 to 10)",
      detail: "Shows how to identify your state's pathway (22 active initiative states plus legislature, 28 legislature-only states, D.C. Council, and Puerto Rico Legislative Assembly), recruit cross-party sponsors, and deliver concise 2-minute testimony."
    },
    {
      part: "Second Edition & Free Nevada Workbook",
      detail: "The Second Edition (on Amazon now: Kindle $4.99, paperback $9.99) includes the Nevada worked example and an action directory for 52 jurisdictions. A free Nevada workbook is on this website. Workbooks for California, Arizona and Florida are planned next."
    }
  ];

  const CHECKLIST_ITEMS = [
    {
      id: "chk-lookup",
      title: "Look up your exact legislators and reservation clause above",
      note: "Enter your street address or 5-digit ZIP code in Section 01 to identify your district and official contacts."
    },
    {
      id: "chk-workbook",
      title: "Download the Free Nevada Workbook PDF (or your state draft bill)",
      note: "Use the 1-click PDF download in Section 02 or download any of the 52 mapped draft bills as a plain text file."
    },
    {
      id: "chk-nv-hearing",
      title: "Mark upcoming 2027 action dates (Nevada: Feb 8 for lawmakers, Feb 12 for committees)",
      note: "Check your state's 2027 session schedule in Section 01 so your bill request arrives before filing cutoffs."
    },
    {
      id: "chk-message",
      title: "Send your personalized email or make a one-minute phone call",
      note: "Pick Independent, Conservative, or Progressive framing in Section 01 and send a polite, accurate constituent ask."
    },
    {
      id: "chk-beta",
      title: "Share this with one neighbor",
      note: "Send a friend or club member the free Fact Checker or the Nevada workbook in Section 02."
    }
  ];

  const PATHWAY_LABELS = {
    legislature_and_ballot_initiative: "Legislature + Ballot Initiative",
    legislature_only: "Legislature Track Only",
    district_council: "D.C. Council (+ Home Rule Review)",
    territorial_legislature: "Territorial Legislature"
  };

  const TYPE_LABELS = {
    state: "U.S. State",
    federal_district: "Federal District",
    territory: "U.S. Territory"
  };

  let jurisdictions = [];
  let jurisdictionsByCode = new Map();
  let currentRoster = null;
  let selectedLegislatorPhone = "";
  let spendingChartInstance = null;
  let supportChartInstance = null;

  let appState = {
    selectedCode: "NV",
    selectedMechanism: "charter",
    selectedCoverage: "for-profit",
    perspective: "independent",
    scriptFormat: "email",
    userName: "",
    userCity: "",
    legName: "",
    legEmail: "",
    completedSteps: []
  };

  const EMAIL_RE = /^[^\s@<>"?&#]+@[^\s@<>"?&#]+\.[^\s@<>"?&#]+$/;
  const VALID_PERSPECTIVES = new Set(["independent", "conservative", "progressive"]);
  const VALID_MECHANISMS = new Set(["charter", "speech"]);
  const VALID_FORMATS = new Set(["email", "phone"]);
  const VALID_COVERAGE_IDS = new Set(COVERAGE_ITEMS.map((c) => c.id));
  const VALID_CHECKLIST_IDS = new Set(CHECKLIST_ITEMS.map((c) => c.id));
  let storageReadBlocked = false;
  let storageWriteBlocked = false;
  let sessionSignups = [];
  let activeLookupSeq = 0;

  function hasOwn(obj, key) {
    return Object.prototype.hasOwnProperty.call(obj, key);
  }

  function isPlainObject(val) {
    return val !== null && typeof val === "object" && !Array.isArray(val);
  }

  function safeHttpUrl(raw, requireHttps) {
    if (typeof raw !== "string") return "";
    const trimmed = raw.trim();
    if (!trimmed || /[\u0000-\u001f\u007f]/.test(trimmed)) return "";
    try {
      const parsed = new URL(trimmed);
      if (requireHttps) {
        return parsed.protocol === "https:" ? parsed.href : "";
      }
      return (parsed.protocol === "https:" || parsed.protocol === "http:") ? parsed.href : "";
    } catch (_err) {
      return "";
    }
  }

  function cleanDialablePhone(raw) {
    const d = String(raw || "").replace(/[^\d+]/g, "");
    return d.length >= 7 ? d : "";
  }

  function safeStorageGet(key, fallback) {
    let raw = null;
    try {
      raw = window.localStorage.getItem(key);
    } catch (_err) {
      storageReadBlocked = true;
      return fallback;
    }
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_parseErr) {
      // Malformed JSON in a single key must never flag browser storage as blocked
      return fallback;
    }
  }

  function safeStorageSet(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
      storageWriteBlocked = false;
      return true;
    } catch (_err) {
      storageWriteBlocked = true;
      return false;
    }
  }

  function saveAppState() {
    safeStorageSet(STORAGE_STATE_KEY, appState);
  }

  function loadAppState() {
    const saved = safeStorageGet(STORAGE_STATE_KEY, null);
    if (!isPlainObject(saved)) return;

    if (hasOwn(saved, "selectedCode") && typeof saved.selectedCode === "string") {
      const code = saved.selectedCode.trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(code)) {
        appState.selectedCode = code;
      }
    }
    if (hasOwn(saved, "selectedMechanism") && typeof saved.selectedMechanism === "string" && VALID_MECHANISMS.has(saved.selectedMechanism)) {
      appState.selectedMechanism = saved.selectedMechanism;
    }
    if (hasOwn(saved, "selectedCoverage") && typeof saved.selectedCoverage === "string" && VALID_COVERAGE_IDS.has(saved.selectedCoverage)) {
      appState.selectedCoverage = saved.selectedCoverage;
    }
    if (hasOwn(saved, "perspective") && typeof saved.perspective === "string" && VALID_PERSPECTIVES.has(saved.perspective)) {
      appState.perspective = saved.perspective;
    }
    if (hasOwn(saved, "scriptFormat") && typeof saved.scriptFormat === "string" && VALID_FORMATS.has(saved.scriptFormat)) {
      appState.scriptFormat = saved.scriptFormat;
    }
    if (hasOwn(saved, "userName")) {
      appState.userName = typeof saved.userName === "string" ? saved.userName : "";
    }
    if (hasOwn(saved, "userCity")) {
      appState.userCity = typeof saved.userCity === "string" ? saved.userCity : "";
    }
    if (hasOwn(saved, "legName")) {
      appState.legName = typeof saved.legName === "string" ? saved.legName : "";
    }
    if (hasOwn(saved, "legEmail")) {
      appState.legEmail = typeof saved.legEmail === "string" ? saved.legEmail : "";
    }
    if (hasOwn(saved, "completedSteps") && Array.isArray(saved.completedSteps)) {
      const seen = new Set();
      const validSteps = [];
      for (const id of saved.completedSteps) {
        if (typeof id === "string" && VALID_CHECKLIST_IDS.has(id) && !seen.has(id)) {
          seen.add(id);
          validSteps.push(id);
        }
      }
      appState.completedSteps = validSteps;
    }
  }

  function getSignups() {
    if (storageReadBlocked) {
      return sessionSignups.filter(isPlainObject);
    }
    let raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_SIGNUPS_KEY);
    } catch (_err) {
      storageReadBlocked = true;
      return sessionSignups.filter(isPlainObject);
    }
    let persistedList = [];
    if (raw) {
      try {
        const list = JSON.parse(raw);
        persistedList = Array.isArray(list) ? list.filter(isPlainObject) : [];
      } catch (_parseErr) {
        persistedList = [];
      }
    }
    if (sessionSignups.length === 0) {
      return persistedList;
    }
    return persistedList.concat(sessionSignups.filter(isPlainObject));
  }

  function clearSelectedLegislator() {
    appState.legName = "";
    appState.legEmail = "";
    selectedLegislatorPhone = "";
    const legNameInput = document.getElementById("script-leg-name");
    const legEmailInput = document.getElementById("script-leg-email");
    const feedback = document.getElementById("copy-feedback");
    if (legNameInput) legNameInput.value = "";
    if (legEmailInput) legEmailInput.value = "";
    if (feedback) feedback.textContent = "";
  }

  function triggerBlobDownload(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function cssToken(name) {
    return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  }

  function clearNode(el) {
    while (el && el.firstChild) {
      el.removeChild(el.firstChild);
    }
  }

  function currentJurisdiction() {
    return jurisdictionsByCode.get(appState.selectedCode) || jurisdictionsByCode.get("NV") || jurisdictions[0] || null;
  }

  function setStatusBox(title, body, variant) {
    const box = document.getElementById("lookup-status");
    const t = document.getElementById("lookup-status-title");
    const b = document.getElementById("lookup-status-body");
    if (!box || !t || !b) return;
    box.className = "callout" + (variant ? " " + variant : "");
    t.textContent = title;
    b.textContent = body;
  }

  function populateJurisdictionSelector() {
    const select = document.getElementById("jurisdiction-select");
    if (!select) return;
    clearNode(select);
    for (const j of jurisdictions) {
      const opt = document.createElement("option");
      opt.value = j.code;
      opt.textContent = j.name + " (" + j.code + ")";
      select.appendChild(opt);
    }
    select.value = appState.selectedCode;
  }

  function renderJurisdictionProfile() {
    const j = currentJurisdiction();
    if (!j) return;

    const select = document.getElementById("jurisdiction-select");
    if (select && select.value !== j.code) {
      select.value = j.code;
    }

    const typeTag = document.getElementById("jur-type-tag");
    const pathTag = document.getElementById("jur-pathway-tag");
    const titleEl = document.getElementById("jur-profile-title");
    const legNameEl = document.getElementById("jur-legislature-name");
    const clauseEl = document.getElementById("jur-reservation-clause");
    const schedEl = document.getElementById("jur-session-schedule");
    const dlList = document.getElementById("jur-deadlines-list");
    const lookupBtn = document.getElementById("official-lookup-btn");

    if (typeTag) typeTag.textContent = TYPE_LABELS[j.type] || j.type;
    if (pathTag) {
      pathTag.textContent = PATHWAY_LABELS[j.pathway_type] || j.pathway_type;
      pathTag.className = "tag " + (j.pathway_type === "legislature_and_ballot_initiative" ? "tag-positive" : "tag-warm");
    }
    if (titleEl) titleEl.textContent = j.name + " (" + j.code + ")";
    if (legNameEl) legNameEl.textContent = j.legislature_name;
    if (clauseEl) clauseEl.textContent = j.reservation_clause_citation;
    if (schedEl) schedEl.textContent = j.session_schedule;

    if (lookupBtn) {
      const safeLookupUrl = safeHttpUrl(j.official_lookup_url, true);
      if (safeLookupUrl) {
        lookupBtn.href = safeLookupUrl;
        lookupBtn.hidden = false;
        lookupBtn.textContent = "Open Official " + j.name + " Lookup Site";
      } else {
        lookupBtn.removeAttribute("href");
        lookupBtn.hidden = true;
      }
    }

    if (dlList) {
      clearNode(dlList);
      for (const item of j.key_deadlines) {
        const li = document.createElement("li");
        li.textContent = item;
        dlList.appendChild(li);
      }
    }

    // Mapped Draft Bill
    const billHeading = document.getElementById("bill-summary-heading");
    const billTitle = document.getElementById("mapped-bill-title");
    const billSummary = document.getElementById("mapped-bill-summary");
    const billSections = document.getElementById("mapped-bill-sections");

    if (billHeading) billHeading.textContent = j.name + " Mapped Draft Bill Viewer";
    if (billTitle) billTitle.textContent = j.mapped_bill_title;
    if (billSummary) billSummary.textContent = j.mapped_bill_summary;
    if (billSections) {
      clearNode(billSections);
      for (const sec of j.mapped_bill_sections) {
        const li = document.createElement("li");
        li.textContent = sec;
        billSections.appendChild(li);
      }
    }

    const wbLabelText =
      j.code === "NV"
        ? "Download Free Nevada Workbook (PDF)"
        : "Download Free Nevada Workbook (PDF)";
    ["hero-nv-workbook-link", "beta-nv-workbook-download"].forEach((btnId) => {
      const el = document.getElementById(btnId);
      if (!el) return;
      const textNodes = Array.from(el.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
      if (textNodes.length > 0) {
        textNodes[textNodes.length - 1].textContent = "\n              " + wbLabelText + "\n            ";
      }
    });

    updateScriptOutputs();
    loadAndRenderRosterDirectory(j.code);
  }

  async function loadAndRenderRosterDirectory(code) {
    const badge = document.getElementById("roster-count-badge");
    const heading = document.getElementById("roster-directory-heading");
    const rosterFilter = document.getElementById("roster-filter-input");
    const listEl = document.getElementById("roster-list");
    const j = jurisdictionsByCode.get(code);
    currentRoster = null;
    if (listEl) clearNode(listEl);
    if (rosterFilter) rosterFilter.value = "";
    if (badge) badge.textContent = "Loading...";
    if (heading && j) {
      heading.textContent = "Browse " + j.name + " Public Legislator Directory (Works Offline)";
    }
    const roster = await window.DMOCivicLookup.loadRoster(code);
    if (appState.selectedCode !== code) return;
    currentRoster = roster;
    if (badge) {
      badge.textContent = roster ? roster.member_count + " Seats" : "Directory Unavailable";
    }
    renderRosterList("");
  }

  function renderRosterList(filterQuery) {
    const listEl = document.getElementById("roster-list");
    if (!listEl) return;
    clearNode(listEl);

    if (!currentRoster || !Array.isArray(currentRoster.members) || currentRoster.members.length === 0) {
      const p = document.createElement("p");
      p.style.padding = "0.85rem";
      p.style.margin = "0";
      p.textContent = "Use the official government lookup button above to view active legislators.";
      listEl.appendChild(p);
      return;
    }

    const q = String(filterQuery || "").trim().toLowerCase();
    const filtered = currentRoster.members.filter((m) => {
      if (!q) return true;
      const hay = (m.name + " " + m.title + " " + m.district + " " + m.party + " " + m.chamber).toLowerCase();
      return hay.includes(q);
    });

    if (filtered.length === 0) {
      const p = document.createElement("p");
      p.style.padding = "0.85rem";
      p.style.margin = "0";
      p.textContent = "No legislators match that filter. Try clearing the search box.";
      listEl.appendChild(p);
      return;
    }

    const frag = document.createDocumentFragment();
    const cap = Math.min(filtered.length, 120);
    for (let i = 0; i < cap; i++) {
      const m = filtered[i];
      const row = document.createElement("div");
      row.className = "roster-item";

      const info = document.createElement("div");
      const strong = document.createElement("strong");
      strong.textContent = m.vacant ? m.name : (m.title + " " + m.name);
      info.appendChild(strong);

      const meta = document.createElement("div");
      meta.className = "leg-meta";
      meta.textContent = "District " + m.district + (m.party ? " · " + m.party : "") + (m.email ? " · " + m.email : "");
      info.appendChild(meta);
      row.appendChild(info);

      if (!m.vacant) {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "btn btn-outline btn-sm";
        btn.textContent = "Use in Script";
        btn.addEventListener("click", () => selectLegislatorForScript(m));
        row.appendChild(btn);
      } else {
        const tag = document.createElement("span");
        tag.className = "tag tag-warm";
        tag.textContent = "Vacant";
        row.appendChild(tag);
      }
      frag.appendChild(row);
    }

    if (filtered.length > cap) {
      const more = document.createElement("p");
      more.style.padding = "0.75rem 0.85rem";
      more.style.margin = "0";
      more.className = "field-hint";
      more.textContent = "Showing first " + cap + " of " + filtered.length + " legislators. Type a name or district number above to narrow the list.";
      frag.appendChild(more);
    }

    listEl.appendChild(frag);
  }

  function selectLegislatorForScript(member) {
    if (!member || member.vacant) return;
    const fullTitleName = member.title + " " + member.name;
    appState.legName = fullTitleName;
    appState.legEmail = member.email || "";
    selectedLegislatorPhone = cleanDialablePhone(member.phone) ? member.phone : "";

    const legNameInput = document.getElementById("script-leg-name");
    const legEmailInput = document.getElementById("script-leg-email");
    if (legNameInput) legNameInput.value = appState.legName;
    if (legEmailInput) legEmailInput.value = appState.legEmail;

    saveAppState();
    updateScriptOutputs();

    const feedback = document.getElementById("copy-feedback");
    if (feedback) {
      feedback.textContent = "Selected " + fullTitleName + " for your email and phone scripts.";
    }
  }

  function renderMatchedLegislators(result) {
    const wrap = document.getElementById("matched-legislators-wrap");
    const grid = document.getElementById("matched-legislators-grid");
    const badges = document.getElementById("district-badges");
    const heading = document.getElementById("matched-legislators-heading");
    if (!wrap || !grid || !badges) return;

    clearNode(grid);
    clearNode(badges);

    const hasDistricts = Boolean(result.districts);
    const hasLegs = Array.isArray(result.legislators) && result.legislators.length > 0;

    if (!hasDistricts && !hasLegs) {
      wrap.hidden = true;
      return;
    }

    wrap.hidden = false;
    const j = currentJurisdiction();
    if (heading) {
      heading.textContent = j
        ? ("Matched " + j.name + " Legislators" + (result.isZipOnly ? " (ZIP Center Estimate)" : ""))
        : "Matched Legislators";
    }

    if (result.districts) {
      const distItems = [
        result.districts.upper ? result.districts.upper.label : null,
        result.districts.lower ? result.districts.lower.label : null,
        result.districts.congressional ? ("U.S. " + result.districts.congressional.label) : null
      ].filter(Boolean);

      for (const lbl of distItems) {
        const span = document.createElement("span");
        span.className = "tag tag-slate";
        span.textContent = lbl;
        badges.appendChild(span);
      }
    }

    if (!hasLegs) {
      const card = document.createElement("div");
      card.className = "leg-card";
      const p = document.createElement("p");
      p.style.margin = "0";
      p.textContent = "Your districts were identified above. Use the official lookup link or browse the public legislator directory below to select your specific representative.";
      card.appendChild(p);
      grid.appendChild(card);
      return;
    }

    const firstActiveIdx = result.legislators.findIndex((m) => !m.vacant);

    result.legislators.forEach((m, idx) => {
      const card = document.createElement("article");
      card.className = "leg-card" + (idx === firstActiveIdx && firstActiveIdx !== -1 ? " is-selected" : "");

      const hdr = document.createElement("div");
      hdr.className = "leg-card-header";

      const titleBlock = document.createElement("div");
      const nameEl = document.createElement("div");
      nameEl.className = "leg-name";
      nameEl.textContent = m.vacant ? m.name : (m.title + " " + m.name);
      titleBlock.appendChild(nameEl);

      const metaEl = document.createElement("div");
      metaEl.className = "leg-meta";
      metaEl.textContent = (m.matchNote || ("District " + m.district)) + (m.party ? " · " + m.party : "");
      titleBlock.appendChild(metaEl);
      hdr.appendChild(titleBlock);

      const chTag = document.createElement("span");
      chTag.className = "tag " + (m.vacant ? "tag-warm" : "tag-slate");
      chTag.textContent = m.vacant ? "Vacant" : (m.chamber === "upper" ? "Upper" : (m.chamber === "lower" ? "Lower" : "Council"));
      hdr.appendChild(chTag);
      card.appendChild(hdr);

      const contact = document.createElement("div");
      contact.className = "leg-contact";
      if (m.vacant) {
        const vacNote = document.createElement("span");
        vacNote.className = "leg-meta";
        vacNote.textContent =
          "This seat is currently listed as vacant. You can contact your other matched legislator or check the official state page for appointment and reallocation updates.";
        contact.appendChild(vacNote);
      } else if (m.email && EMAIL_RE.test(m.email.trim())) {
        const aEmail = document.createElement("a");
        aEmail.href = "mailto:" + m.email.trim();
        aEmail.textContent = m.email.trim();
        contact.appendChild(aEmail);
      } else {
        const noEm = document.createElement("span");
        noEm.className = "leg-meta";
        noEm.textContent = "Email not listed publicly; check official profile or call office.";
        contact.appendChild(noEm);
      }

      const dialable = !m.vacant ? cleanDialablePhone(m.phone) : "";
      if (dialable) {
        const aPhone = document.createElement("a");
        aPhone.href = "tel:" + dialable;
        aPhone.textContent = "Office phone: " + m.phone;
        contact.appendChild(aPhone);
      }

      const safeProfileUrl = safeHttpUrl(m.url, false);
      if (safeProfileUrl) {
        const aUrl = document.createElement("a");
        aUrl.href = safeProfileUrl;
        aUrl.target = "_blank";
        aUrl.rel = "noopener noreferrer";
        aUrl.textContent = "Official legislative profile";
        contact.appendChild(aUrl);
      }
      card.appendChild(contact);

      if (!m.vacant) {
        const actionBtn = document.createElement("button");
        actionBtn.type = "button";
        actionBtn.className = "btn btn-secondary btn-sm";
        actionBtn.textContent = "Select for Script";
        actionBtn.addEventListener("click", () => {
          grid.querySelectorAll(".leg-card").forEach((c) => c.classList.remove("is-selected"));
          card.classList.add("is-selected");
          selectLegislatorForScript(m);
        });
        card.appendChild(actionBtn);
      }

      grid.appendChild(card);
    });

    // Auto-select the first non-vacant matched legislator for immediate convenience
    const firstActive = firstActiveIdx !== -1 ? result.legislators[firstActiveIdx] : null;
    if (firstActive) {
      selectLegislatorForScript(firstActive);
    }
  }

  async function handleAddressLookup(queryText) {
    const seq = ++activeLookupSeq;
    const btn = document.getElementById("lookup-submit-btn");
    const prevStateCode = appState.selectedCode;
    if (btn) btn.disabled = true;
    setStatusBox("Looking up your districts...", "Checking official U.S. Census legislative boundaries and public rosters.", "");

    try {
      const result = await window.DMOCivicLookup.lookupAddress(queryText);
      if (seq !== activeLookupSeq) {
        return;
      }
      const validMatchedState = Boolean(result.stateCode && jurisdictionsByCode.has(result.stateCode));
      const stateChanged = validMatchedState && result.stateCode !== prevStateCode;
      const firstActive = Array.isArray(result.legislators) ? result.legislators.find((m) => !m.vacant) : null;

      if (stateChanged || !firstActive) {
        clearSelectedLegislator();
      }

      const cityInput = document.getElementById("script-user-city");
      if (validMatchedState) {
        appState.selectedCode = result.stateCode;
        if (result.city) {
          appState.userCity = result.city;
          if (cityInput) cityInput.value = result.city;
        } else {
          appState.userCity = "";
          if (cityInput) cityInput.value = "";
        }
        saveAppState();
        renderJurisdictionProfile();
      } else {
        appState.userCity = "";
        if (cityInput) cityInput.value = "";
        saveAppState();
        updateScriptOutputs();
      }

      if (result.mode === "exact") {
        setStatusBox(
          "Matched: " + (result.matchedAddress || result.query),
          result.statusMessage,
          "callout-positive"
        );
      } else if (result.mode === "zip_approx") {
        setStatusBox(
          "Jurisdiction Found (ZIP / City Area Estimate)",
          result.statusMessage,
          "callout-warm"
        );
      } else if (result.mode === "offline_fallback") {
        setStatusBox(
          "Offline / Fast Fallback Active (" + (result.stateCode || "") + ")",
          result.statusMessage,
          "callout-warm"
        );
      } else {
        setStatusBox(
          result.statusTitle || "Could Not Match That Entry Automatically",
          result.statusMessage,
          "callout-warm"
        );
      }

      renderMatchedLegislators(result);
      if (!firstActive) {
        saveAppState();
        updateScriptOutputs();
      }
    } catch (_err) {
      if (seq !== activeLookupSeq) {
        return;
      }
      clearSelectedLegislator();
      const cityInput = document.getElementById("script-user-city");
      const offlineFallback =
        window.DMOZipPrefixes && typeof window.DMOZipPrefixes.parseAddressOffline === "function"
          ? window.DMOZipPrefixes.parseAddressOffline(queryText)
          : { code: null, city: "" };
      if (offlineFallback.code && jurisdictionsByCode.has(offlineFallback.code)) {
        appState.selectedCode = offlineFallback.code;
        if (offlineFallback.city) {
          appState.userCity = offlineFallback.city;
          if (cityInput) cityInput.value = offlineFallback.city;
        } else {
          appState.userCity = "";
          if (cityInput) cityInput.value = "";
        }
        saveAppState();
        renderJurisdictionProfile();
        renderMatchedLegislators({ districts: null, legislators: [] });
        updateScriptOutputs();
        setStatusBox(
          "Offline / Fast Fallback Active (" + offlineFallback.code + ")",
          "Live boundary lookup could not complete right now, so we immediately loaded your jurisdiction's legal citation, mapped draft bill, official lookup link, and public legislator directory below.",
          "callout-warm"
        );
      } else {
        appState.userCity = "";
        if (cityInput) cityInput.value = "";
        saveAppState();
        renderMatchedLegislators({ districts: null, legislators: [] });
        updateScriptOutputs();
        setStatusBox(
          "Lookup Temporarily Unavailable",
          "Live boundary lookup could not complete right now. Please try again or pick your jurisdiction directly from the selector below.",
          "callout-warm"
        );
      }
    } finally {
      if (btn && seq === activeLookupSeq) {
        btn.disabled = false;
      }
    }
  }

  function replaceTemplateTokens(templateStr, j) {
    const legName = String(appState.legName || "").trim() || ("My " + j.name + " Legislator");
    const userName = String(appState.userName || "").trim() || "[Your Name]";
    const userCity = String(appState.userCity || "").trim() || "[Your City]";
    return String(templateStr || "")
      .split("{{legislator_name}}").join(legName)
      .split("{{user_name}}").join(userName)
      .split("{{user_city}}").join(userCity)
      .split("{{state_name}}").join(j.name)
      .split("{{reservation_citation}}").join(j.letter_citation || j.reservation_clause_citation);
  }

  function updateScriptOutputs() {
    const j = currentJurisdiction();
    if (!j || !j.framing_templates) return;
    const framing =
      (hasOwn(j.framing_templates, appState.perspective) ? j.framing_templates[appState.perspective] : null) ||
      j.framing_templates.independent;

    const subjectText = replaceTemplateTokens(framing.email_subject, j);
    const bodyText =
      appState.scriptFormat === "phone"
        ? replaceTemplateTokens(framing.phone_script_30s, j)
        : replaceTemplateTokens(framing.email_body, j);

    const subjWrap = document.getElementById("script-subject-wrap");
    const subjOut = document.getElementById("script-subject-output");
    const bodyLabel = document.getElementById("script-body-label");
    const bodyOut = document.getElementById("script-body-output");
    const mailtoLink = document.getElementById("mailto-script-link");
    const telLink = document.getElementById("tel-script-link");

    if (subjWrap) subjWrap.hidden = appState.scriptFormat === "phone";
    if (subjOut) subjOut.textContent = subjectText;
    if (bodyLabel) {
      bodyLabel.textContent =
        appState.scriptFormat === "phone"
          ? "One-Minute Phone Script (Read Aloud to Legislative Staff)"
          : "Personalized Email Draft";
    }
    if (bodyOut) bodyOut.textContent = bodyText;

    if (mailtoLink) {
      const emailBody = replaceTemplateTokens(framing.email_body, j);
      const rawEmail = String(appState.legEmail || "").trim();
      let safeRecipient = "";
      if (EMAIL_RE.test(rawEmail)) {
        const atIdx = rawEmail.indexOf("@");
        const localPart = rawEmail.slice(0, atIdx);
        const domainPart = rawEmail.slice(atIdx + 1);
        safeRecipient = encodeURIComponent(localPart) + "@" + encodeURIComponent(domainPart);
      }
      const crlfBody = emailBody.replace(/\r?\n/g, "\r\n");
      mailtoLink.href =
        "mailto:" + safeRecipient +
        "?subject=" + encodeURIComponent(subjectText) +
        "&body=" + encodeURIComponent(crlfBody);
    }

    if (telLink) {
      const dialable = cleanDialablePhone(selectedLegislatorPhone);
      if (dialable) {
        telLink.hidden = false;
        telLink.href = "tel:" + dialable;
        telLink.textContent = "Call " + selectedLegislatorPhone;
      } else {
        telLink.hidden = true;
        telLink.removeAttribute("href");
      }
    }
  }

  function downloadMappedBill() {
    const j = currentJurisdiction();
    if (!j) return;
    const lines = [
      j.mapped_bill_title,
      "Jurisdiction: " + j.name + " (" + j.code + ")",
      "Legislature: " + j.legislature_name,
      "Verified Corporate Reservation Clause: " + j.reservation_clause_citation,
      "Official Lookup URL: " + j.official_lookup_url,
      "",
      "SUMMARY",
      j.mapped_bill_summary,
      "",
      "DRAFT MODEL SECTIONS (GROUNDED IN HAWAII ACT 11 & NEVADA DRAFT BILL)",
      ""
    ];
    j.mapped_bill_sections.forEach((sec, idx) => {
      lines.push((idx + 1) + ". " + sec);
      lines.push("");
    });
    lines.push("Not legal advice. Citizen model draft for official legislative counsel redrafting.");
    lines.push("Source: Getting Dark Money Out, by Nona Tobin (AI Grandma Nona LLC).");
    triggerBlobDownload("DMO_Mapped_Draft_Bill_" + j.code + ".txt", lines.join("\n"), "text/plain;charset=utf-8");
  }

  /* Section 02: Email List & Beta Signup */
  const EMAIL_CUSTOM_MSG = "Enter an email address in the format you@example.com.";
  let errorAnnouncer = null;
  let announceTimer = null;
  let announcedField = null;
  const flaggedAriaFields = new WeakSet();
  const announcedAriaFields = new WeakSet();

  function getErrorAnnouncer() {
    if (!errorAnnouncer) {
      errorAnnouncer = document.createElement("div");
      errorAnnouncer.setAttribute("aria-live", "polite");
      errorAnnouncer.classList.add("visually-hidden");
      document.body.appendChild(errorAnnouncer);
    }
    return errorAnnouncer;
  }

  function linkError(el, shown) {
    const errorId = el && el.dataset ? el.dataset.error : "";
    if (!errorId) return;
    const ids = (el.getAttribute("aria-describedby") || "")
      .split(/\s+/)
      .filter((id) => id && id !== errorId);
    if (shown) ids.push(errorId);
    if (ids.length) el.setAttribute("aria-describedby", ids.join(" "));
    else el.removeAttribute("aria-describedby");
  }

  function validateFieldCustom(el) {
    if (!el || !el.setCustomValidity) return;
    const val = el.value.trim();
    if (!val && el.hasAttribute("required")) {
      el.setCustomValidity("Please fill out this required field.");
      return;
    }
    if (el.id === "beta-email" && val && !EMAIL_RE.test(val)) {
      el.setCustomValidity(EMAIL_CUSTOM_MSG);
      return;
    }
    el.setCustomValidity("");
  }

  function syncAria(el, announce) {
    if (!el || !el.matches || !el.matches("input, select, textarea")) return;
    validateFieldCustom(el);
    let userInvalid = false;
    try {
      userInvalid = el.matches(":user-invalid");
    } catch (_err) {
      userInvalid = !el.validity.valid;
    }
    const showInvalid = userInvalid || el.classList.contains("user-invalid-fallback");
    if (showInvalid) {
      if (announce && !announcedAriaFields.has(el)) {
        const errEl = el.dataset && el.dataset.error ? document.getElementById(el.dataset.error) : null;
        if (errEl) {
          const lbl = el.labels && el.labels[0] ? el.labels[0].textContent.replace("*", "").trim() + ": " : "";
          const ann = getErrorAnnouncer();
          clearTimeout(announceTimer);
          ann.textContent = "";
          announcedField = el;
          announceTimer = setTimeout(() => {
            ann.textContent = lbl + errEl.textContent.trim();
          }, 500);
        }
        announcedAriaFields.add(el);
      }
      el.setAttribute("aria-invalid", "true");
      linkError(el, true);
      flaggedAriaFields.add(el);
    } else if (flaggedAriaFields.has(el) || el.getAttribute("aria-invalid") !== "true") {
      el.setAttribute("aria-invalid", "false");
      linkError(el, false);
      flaggedAriaFields.delete(el);
      announcedAriaFields.delete(el);
      if (announcedField === el && errorAnnouncer) {
        clearTimeout(announceTimer);
        errorAnnouncer.textContent = "";
      }
    }
  }

  function updateSignupCounter() {
    const list = getSignups();
    const label = document.getElementById("beta-count-label");
    if (label) {
      const sessionOnly = storageReadBlocked || (storageWriteBlocked && sessionSignups.length > 0);
      const prefix = sessionOnly ? "Saved for this session: " : "Saved in this browser: ";
      label.textContent = prefix + list.length + (list.length === 1 ? " signup" : " signups");
    }
  }

  function clearSignupErrors() {
    ["beta-name", "beta-email", "beta-state-zip"].forEach((id) => {
      const input = document.getElementById(id);
      if (input) {
        input.setCustomValidity("");
        input.classList.remove("user-invalid-fallback");
        input.classList.remove("user-valid-fallback");
        input.setAttribute("aria-invalid", "false");
        linkError(input, false);
        flaggedAriaFields.delete(input);
        announcedAriaFields.delete(input);
      }
    });
  }

  function splitFirstLastName(fullName) {
    const parts = String(fullName || "").trim().split(/\s+/).filter(Boolean);
    if (parts.length === 0) return { first: "", last: "" };
    if (parts.length === 1) return { first: parts[0], last: "" };
    return { first: parts[0], last: parts.slice(1).join(" ") };
  }

  function cleanTagToken(val) {
    return String(val || "").trim().replace(/[^A-Za-z0-9_-]+/g, "-").replace(/^-+|-+$/g, "");
  }

  function extractStateTag(stateZip) {
    const m = String(stateZip || "").trim().toUpperCase().match(/\b([A-Z]{2})\b/);
    return m ? ("State-" + m[1]) : ("State-" + (appState.selectedCode || "NV"));
  }

  function handleBetaSignupSubmit(e) {
    e.preventDefault();

    const nameEl = document.getElementById("beta-name");
    const emailEl = document.getElementById("beta-email");
    const stateZipEl = document.getElementById("beta-state-zip");
    const sourceEl = document.getElementById("beta-source");
    const bookV2El = document.getElementById("beta-book-v2-opt-in");
    const betaOptEl = document.getElementById("beta-opt-in");
    const skoolEl = document.getElementById("beta-grassroots-skool");
    const waEl = document.getElementById("beta-grassroots-whatsapp");
    const statusEl = document.getElementById("beta-signup-status");

    const name = nameEl.value.trim();
    const email = emailEl.value.trim();
    const stateZip = stateZipEl.value.trim();
    const sourceGroup = sourceEl ? sourceEl.value.trim() : "";

    let firstInvalid = null;
    if (!name) {
      nameEl.setCustomValidity("Please enter your full name.");
      nameEl.classList.add("user-invalid-fallback");
      syncAria(nameEl, false);
      firstInvalid = firstInvalid || nameEl;
    } else {
      nameEl.setCustomValidity("");
      nameEl.classList.remove("user-invalid-fallback");
      syncAria(nameEl, false);
    }
    if (!email || !EMAIL_RE.test(email)) {
      emailEl.setCustomValidity(EMAIL_CUSTOM_MSG);
      emailEl.classList.add("user-invalid-fallback");
      syncAria(emailEl, false);
      firstInvalid = firstInvalid || emailEl;
    } else {
      emailEl.setCustomValidity("");
      emailEl.classList.remove("user-invalid-fallback");
      syncAria(emailEl, false);
    }
    if (!stateZip) {
      stateZipEl.setCustomValidity("Please enter your state and ZIP code.");
      stateZipEl.classList.add("user-invalid-fallback");
      syncAria(stateZipEl, false);
      firstInvalid = firstInvalid || stateZipEl;
    } else {
      stateZipEl.setCustomValidity("");
      stateZipEl.classList.remove("user-invalid-fallback");
      syncAria(stateZipEl, false);
    }

    if (firstInvalid) {
      firstInvalid.focus();
      return;
    }

    const record = {
      timestamp_utc: new Date().toISOString(),
      name,
      email,
      state_zip: stateZip,
      source_group: sourceGroup,
      book_v2_updates_opt_in: Boolean(bookV2El && bookV2El.checked),
      beta_tester_opt_in: Boolean(betaOptEl && betaOptEl.checked),
      grassroots_skool_opt_in: Boolean(skoolEl && skoolEl.checked),
      grassroots_whatsapp_opt_in: Boolean(waEl && waEl.checked),
      webhook_transmitted: false
    };

    const existing = getSignups();
    existing.push(record);
    const persisted = safeStorageSet(STORAGE_SIGNUPS_KEY, existing);
    if (persisted) {
      sessionSignups = [];
    } else {
      sessionSignups.push(record);
    }
    updateSignupCounter();

    // PUBLICATION RED: Do NOT transmit externally unless explicitly enabled by Nona after deployment approval.
    if (STAGED_WEBHOOK_CONFIG.enabled && STAGED_WEBHOOK_CONFIG.endpointUrl) {
      // Staged placeholder only; disabled by default.
    }

    if (statusEl) {
      if (persisted) {
        statusEl.textContent =
          "Thank you, " + name + "! Your email list & Beta signup is saved locally in this browser. Use the gold button on the left to download your Free Nevada Workbook PDF anytime.";
      } else {
        statusEl.textContent =
          "Thank you, " + name + "! Browser storage is blocked in this window, so your signup is kept for this session only. Use Export Mailchimp-Ready CSV below to save a copy.";
      }
    }
    e.target.reset();
    clearSignupErrors();
    if (bookV2El) bookV2El.checked = true;
    if (betaOptEl) betaOptEl.checked = true;
  }

  function exportSignupsJson() {
    const list = getSignups();
    triggerBlobDownload("dmo_evergreen_v2_signups.json", JSON.stringify(list, null, 2), "application/json;charset=utf-8");
  }

  function exportSignupsCsv() {
    const list = getSignups();
    const headers = [
      "Email Address",
      "First Name",
      "Last Name",
      "State ZIP",
      "Group Source",
      "Book v2 Updates",
      "Beta Tester",
      "Skool Opt-In",
      "WhatsApp Opt-In",
      "Tags",
      "Timestamp UTC"
    ];
    // Neutralize spreadsheet formula triggers (CWE-1236) and safely serialize non-primitive objects before RFC-4180 quoting
    const esc = (v) => {
      let s = "";
      if (v == null) {
        s = "";
      } else if (typeof v === "object") {
        try {
          const serialized = JSON.stringify(v);
          s = typeof serialized === "string" ? serialized : "";
        } catch (_err) {
          s = "[object]";
        }
      } else {
        try {
          s = String(v);
        } catch (_err) {
          s = "";
        }
      }
      if (/^[\s\u0000-\u001f\u007f]*[=+\-@]|^[\t\r]/.test(s)) {
        s = "'" + s;
      }
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const rows = [headers.join(",")].concat(
      list.map((r) => {
        const split = splitFirstLastName(r.name);
        const tags = [];
        if (r.book_v2_updates_opt_in !== false) tags.push("DMO-v2");
        if (r.beta_tester_opt_in) tags.push("Beta-Tester");
        tags.push(extractStateTag(r.state_zip));
        const grpTag = cleanTagToken(r.source_group);
        if (grpTag) tags.push("Group-" + grpTag);
        const rowValues = [
          r.email || "",
          split.first,
          split.last,
          r.state_zip || "",
          r.source_group || "",
          r.book_v2_updates_opt_in === false ? "no" : "yes",
          r.beta_tester_opt_in ? "yes" : "no",
          r.grassroots_skool_opt_in ? "yes" : "no",
          r.grassroots_whatsapp_opt_in ? "yes" : "no",
          tags.join(","),
          r.timestamp_utc || ""
        ];
        return rowValues.map((v) => esc(v)).join(",");
      })
    );
    triggerBlobDownload("dmo_evergreen_v2_mailchimp_signups.csv", rows.join("\n"), "text/csv;charset=utf-8");
  }

  /* Section 03: Mechanism & Scope Inspector */
  function renderMechanism(mode, options) {
    const safeMode = VALID_MECHANISMS.has(mode) ? mode : "charter";
    appState.selectedMechanism = safeMode;
    document.querySelectorAll("[data-mechanism]").forEach((btn) => {
      const active = btn.getAttribute("data-mechanism") === safeMode;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    const tbody = document.getElementById("mechanism-tbody");
    if (!tbody) return;
    clearNode(tbody);
    const rows = MECHANISM_DATA[safeMode];
    for (const r of rows) {
      const tr = document.createElement("tr");
      const td1 = document.createElement("td");
      td1.style.fontWeight = "700";
      td1.style.color = "var(--secondary)";
      td1.textContent = r.dim;
      const td2 = document.createElement("td");
      td2.textContent = r.val;
      tr.appendChild(td1);
      tr.appendChild(td2);
      tbody.appendChild(tr);
    }
    if (!options || options.persist !== false) {
      saveAppState();
    }
  }

  function renderCoverageGrid() {
    const grid = document.getElementById("coverage-grid");
    if (!grid) return;
    clearNode(grid);

    for (const item of COVERAGE_ITEMS) {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "entity-pill" + (appState.selectedCoverage === item.id ? " is-selected" : "");
      btn.setAttribute("aria-pressed", String(appState.selectedCoverage === item.id));

      const tag = document.createElement("span");
      tag.className = "tag " + (item.status === "UNTOUCHED" || item.status === "EXEMPT" ? "tag-positive" : (item.status === "COVERED" ? "tag-slate" : "tag-warm"));
      tag.textContent = item.status;

      const strong = document.createElement("strong");
      strong.style.fontSize = "0.96rem";
      strong.textContent = item.title;

      const desc = document.createElement("span");
      desc.style.fontSize = "0.86rem";
      desc.style.color = "var(--on-surface-variant)";
      desc.textContent = item.summary;

      btn.appendChild(tag);
      btn.appendChild(strong);
      btn.appendChild(desc);
      btn.addEventListener("click", () => {
        appState.selectedCoverage = item.id;
        renderCoverageGrid();
        saveAppState();
      });
      grid.appendChild(btn);
    }

    const active = COVERAGE_ITEMS.find((c) => c.id === appState.selectedCoverage) || COVERAGE_ITEMS[0];
    const tagEl = document.getElementById("coverage-detail-tag");
    const titleEl = document.getElementById("coverage-detail-title");
    const bodyEl = document.getElementById("coverage-detail-body");
    if (tagEl) tagEl.textContent = active.status + ": Model Bill Treatment";
    if (titleEl) titleEl.textContent = active.title;
    if (bodyEl) bodyEl.textContent = active.detail;
  }

  /* Section 04: Chart.js Visualizations */
  function initCharts() {
    if (typeof window.Chart === "undefined") return;

    const cData1 = cssToken("--data-1") || "#1f4e5f";
    const cData2 = cssToken("--data-2") || "#c98200";
    const cData3 = cssToken("--data-3") || "#1f5a42";
    const cContext = cssToken("--data-context") || "#9f9a8d";
    const cInk = cssToken("--on-surface") || "#17181a";
    const cMuted = cssToken("--on-surface-variant") || "#4a4c50";
    const cGrid = cssToken("--outline-variant") || "#d6d1c4";

    const spendCanvas = document.getElementById("spending-chart");
    if (spendCanvas) {
      if (spendingChartInstance) spendingChartInstance.destroy();
      spendingChartInstance = new window.Chart(spendCanvas, {
        type: "bar",
        data: {
          labels: ["2008 Outside Spending", "2024 Dark Money (Est.)", "2024 Outside Spending"],
          datasets: [{
            label: "Billions (USD)",
            data: [0.574, 1.9, 4.46],
            backgroundColor: [cContext, cData2, cData1],
            borderRadius: 2
          }]
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => "$" + ctx.parsed.y + "B"
              }
            }
          },
          scales: {
            y: {
              beginAtZero: true,
              grid: { color: cGrid },
              ticks: {
                color: cMuted,
                callback: (val) => "$" + val + "B"
              }
            },
            x: {
              grid: { display: false },
              ticks: { color: cInk }
            }
          }
        }
      });
    }

    const supCanvas = document.getElementById("support-chart");
    if (supCanvas) {
      if (supportChartInstance) supportChartInstance.destroy();
      supportChartInstance = new window.Chart(supCanvas, {
        type: "bar",
        data: {
          labels: [
            "YouGov Before Arguments",
            "YouGov After Both Sides",
            "YouGov: Democrats",
            "YouGov: Republicans",
            "Montana I-194 (Yes)",
            "Hawaii House (50 of 51)"
          ],
          datasets: [{
            label: "Percent (%)",
            data: [58, 72, 81, 64, 65.6, 98.0],
            backgroundColor: [cContext, cData1, cData1, cData2, cData3, cData3],
            borderRadius: 2
          }]
        },
        options: {
          indexAxis: "y",
          responsive: true,
          maintainAspectRatio: false,
          animation: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              callbacks: {
                label: (ctx) => ctx.parsed.x + "%"
              }
            }
          },
          scales: {
            x: {
              beginAtZero: true,
              max: 100,
              grid: { color: cGrid },
              ticks: {
                color: cMuted,
                callback: (val) => val + "%"
              }
            },
            y: {
              grid: { display: false },
              ticks: { color: cInk }
            }
          }
        }
      });
    }
  }

  /* Section 06: Book Contents Tour & 5-Step Checklist */
  function renderChapters() {
    const container = document.getElementById("chapters-container");
    if (!container) return;
    clearNode(container);

    CHAPTERS_DATA.forEach((ch, idx) => {
      const item = document.createElement("div");
      item.className = "chapter-item";

      const isOpen = idx === 0;
      const trigger = document.createElement("button");
      trigger.type = "button";
      trigger.className = "chapter-trigger";
      trigger.setAttribute("aria-expanded", String(isOpen));

      const titleSpan = document.createElement("span");
      titleSpan.textContent = ch.part;
      const sym = document.createElement("span");
      sym.setAttribute("aria-hidden", "true");
      sym.textContent = isOpen ? "-" : "+";
      trigger.appendChild(titleSpan);
      trigger.appendChild(sym);

      const body = document.createElement("div");
      body.className = "chapter-body";
      body.hidden = !isOpen;
      body.textContent = ch.detail;

      trigger.addEventListener("click", () => {
        const nextOpen = body.hidden;
        body.hidden = !nextOpen;
        trigger.setAttribute("aria-expanded", String(nextOpen));
        sym.textContent = nextOpen ? "-" : "+";
      });

      item.appendChild(trigger);
      item.appendChild(body);
      container.appendChild(item);
    });
  }

  function renderChecklist() {
    const container = document.getElementById("checklist-container");
    const badge = document.getElementById("checklist-progress-badge");
    if (!container) return;
    clearNode(container);

    CHECKLIST_ITEMS.forEach((step) => {
      const done = appState.completedSteps.includes(step.id);
      const label = document.createElement("label");
      label.className = "check-row" + (done ? " is-done" : "");

      const cb = document.createElement("input");
      cb.type = "checkbox";
      cb.checked = done;
      cb.addEventListener("change", () => {
        if (cb.checked) {
          if (!appState.completedSteps.includes(step.id)) appState.completedSteps.push(step.id);
        } else {
          appState.completedSteps = appState.completedSteps.filter((id) => id !== step.id);
        }
        saveAppState();
        renderChecklist();
      });

      const txt = document.createElement("div");
      const strong = document.createElement("strong");
      strong.style.display = "block";
      strong.textContent = step.title;
      const note = document.createElement("span");
      note.style.fontSize = "0.88rem";
      note.style.color = "var(--on-surface-variant)";
      note.textContent = step.note;

      txt.appendChild(strong);
      txt.appendChild(note);
      label.appendChild(cb);
      label.appendChild(txt);
      container.appendChild(label);
    });

    if (badge) {
      badge.textContent = appState.completedSteps.length + " of " + CHECKLIST_ITEMS.length + " Done";
    }
  }

  function exportChecklistSummary() {
    const j = currentJurisdiction();
    const lines = [
      "GETTING DARK MONEY OUT - PERSONAL CITIZEN ACTION PLAN",
      "Generated: " + new Date().toLocaleDateString("en-US"),
      "Selected Jurisdiction: " + (j ? (j.name + " (" + j.code + ")") : appState.selectedCode),
      "Reservation Clause: " + (j ? j.reservation_clause_citation : ""),
      "Official Lookup: " + (j ? j.official_lookup_url : ""),
      "",
      "5-STEP CHECKLIST"
    ];
    CHECKLIST_ITEMS.forEach((step) => {
      const mark = appState.completedSteps.includes(step.id) ? "[X]" : "[ ]";
      lines.push(mark + " " + step.title + " - " + step.note);
    });
    lines.push("");
    lines.push("Not legal advice. Source: Getting Dark Money Out, by Nona Tobin (AI Grandma Nona LLC).");
    lines.push("Buy the Second Edition: Kindle https://www.amazon.com/dp/B0HTK9T9HQ ($4.99) or paperback https://www.amazon.com/dp/B0HWQ5K5SG ($9.99)");
    triggerBlobDownload("DMO_My_Action_Plan.txt", lines.join("\n"), "text/plain;charset=utf-8");
  }

  /* Event Bindings */
  function bindEvents() {
    const lookupForm = document.getElementById("address-lookup-form");
    const addressInput = document.getElementById("address-input");
    if (lookupForm && addressInput) {
      lookupForm.addEventListener("submit", (e) => {
        e.preventDefault();
        handleAddressLookup(addressInput.value);
      });
    }

    document.querySelectorAll("[data-sample-address]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const sample = btn.getAttribute("data-sample-address");
        if (addressInput) addressInput.value = sample;
        handleAddressLookup(sample);
      });
    });

    const select = document.getElementById("jurisdiction-select");
    if (select) {
      select.addEventListener("change", () => {
        activeLookupSeq++;
        const btn = document.getElementById("lookup-submit-btn");
        if (btn) btn.disabled = false;
        appState.selectedCode = select.value;
        clearSelectedLegislator();
        appState.userCity = "";
        const cityInput = document.getElementById("script-user-city");
        if (cityInput) cityInput.value = "";
        renderMatchedLegislators({ districts: null, legislators: [] });
        const jur = currentJurisdiction();
        if (jur) {
          setStatusBox(
            "Viewing " + jur.name + " (" + jur.code + ")",
            "Showing " + jur.name + " civic action guide. Enter a street address or 5-digit ZIP above to look up specific district legislators.",
            ""
          );
        }
        saveAppState();
        renderJurisdictionProfile();
      });
    }

    const rosterFilter = document.getElementById("roster-filter-input");
    if (rosterFilter) {
      rosterFilter.addEventListener("input", () => renderRosterList(rosterFilter.value));
    }

    const downloadBillBtn = document.getElementById("download-bill-btn");
    if (downloadBillBtn) {
      downloadBillBtn.addEventListener("click", downloadMappedBill);
    }

    document.querySelectorAll("[data-perspective]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const p = btn.getAttribute("data-perspective");
        appState.perspective = p;
        document.querySelectorAll("[data-perspective]").forEach((b) => {
          const active = b.getAttribute("data-perspective") === p;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        saveAppState();
        updateScriptOutputs();
      });
    });

    document.querySelectorAll("[data-format]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const f = btn.getAttribute("data-format");
        appState.scriptFormat = f;
        document.querySelectorAll("[data-format]").forEach((b) => {
          const active = b.getAttribute("data-format") === f;
          b.classList.toggle("is-active", active);
          b.setAttribute("aria-pressed", String(active));
        });
        saveAppState();
        updateScriptOutputs();
      });
    });

    const bindInput = (id, key) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.value = appState[key] || "";
      el.addEventListener("input", () => {
        appState[key] = el.value;
        saveAppState();
        updateScriptOutputs();
      });
    };
    bindInput("script-user-name", "userName");
    bindInput("script-user-city", "userCity");
    bindInput("script-leg-name", "legName");
    bindInput("script-leg-email", "legEmail");

    function legacyCopyText(text) {
      const previousFocus = document.activeElement;
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.cssText = "position:fixed;inset-block-start:0;inset-inline-start:-9999px;opacity:0;";
      document.body.appendChild(field);
      field.select();
      let ok = false;
      try {
        ok = Boolean(document.execCommand && document.execCommand("copy"));
      } catch (_err) {
        ok = false;
      } finally {
        field.remove();
        if (previousFocus && typeof previousFocus.focus === "function") {
          previousFocus.focus({ preventScroll: true });
        }
      }
      return ok;
    }

    const copyBtn = document.getElementById("copy-script-btn");
    if (copyBtn) {
      copyBtn.addEventListener("click", async () => {
        const bodyOut = document.getElementById("script-body-output");
        const subjOut = document.getElementById("script-subject-output");
        const feedback = document.getElementById("copy-feedback");
        const text =
          appState.scriptFormat === "email" && subjOut
            ? ("Subject: " + subjOut.textContent + "\n\n" + bodyOut.textContent)
            : bodyOut.textContent;
        let copied = false;
        if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
          try {
            await navigator.clipboard.writeText(text);
            copied = true;
          } catch (_err) {
            copied = legacyCopyText(text);
          }
        } else {
          copied = legacyCopyText(text);
        }
        if (feedback) {
          feedback.textContent = copied
            ? "Copied to clipboard! Paste into your email app or read aloud on the phone."
            : "Text is ready above: highlight and copy (Ctrl+C or Cmd+C).";
        }
      });
    }

    const betaForm = document.getElementById("beta-signup-form");
    if (betaForm) {
      betaForm.addEventListener("submit", handleBetaSignupSubmit);
      betaForm.querySelectorAll("input, select, textarea").forEach((el) => {
        if (!el.hasAttribute("aria-invalid") && el.type !== "checkbox") {
          el.setAttribute("aria-invalid", "false");
        }
      });
      betaForm.addEventListener("blur", (ev) => syncAria(ev.target, true), true);
      betaForm.addEventListener("input", (ev) => {
        const el = ev.target;
        if (el && el.setCustomValidity) {
          el.setCustomValidity("");
          el.classList.remove("user-invalid-fallback");
        }
        if (el && el.hasAttribute && el.hasAttribute("aria-invalid")) {
          syncAria(el, false);
        }
      });
      betaForm.addEventListener("change", (ev) => syncAria(ev.target, true), true);
      betaForm.addEventListener("invalid", (ev) => {
        announcedAriaFields.add(ev.target);
        syncAria(ev.target, false);
      }, true);
      betaForm.addEventListener("reset", () => {
        setTimeout(() => clearSignupErrors());
      }, true);
    }

    const expJson = document.getElementById("export-signups-json-btn");
    if (expJson) expJson.addEventListener("click", exportSignupsJson);
    const expCsv = document.getElementById("export-signups-csv-btn");
    if (expCsv) expCsv.addEventListener("click", exportSignupsCsv);

    document.querySelectorAll("[data-mechanism]").forEach((btn) => {
      btn.addEventListener("click", () => renderMechanism(btn.getAttribute("data-mechanism")));
    });

    const expChk = document.getElementById("export-checklist-btn");
    if (expChk) expChk.addEventListener("click", exportChecklistSummary);
    const rstChk = document.getElementById("reset-checklist-btn");
    if (rstChk) {
      rstChk.addEventListener("click", () => {
        appState.completedSteps = [];
        saveAppState();
        renderChecklist();
      });
    }
  }

  async function bootstrap() {
    loadAppState();

    let urlStateCode = "";
    try {
      const qs = new URLSearchParams(window.location.search);
      const rawParam = (qs.get("state") || "").trim().toUpperCase();
      if (/^[A-Z]{2}$/.test(rawParam)) {
        urlStateCode = rawParam;
      }
    } catch (_qsErr) {
      urlStateCode = "";
    }

    bindEvents();
    renderMechanism(appState.selectedMechanism, { persist: false });
    renderCoverageGrid();
    renderChapters();
    renderChecklist();
    updateSignupCounter();
    initCharts();

    // Sync active toggle buttons to loaded state
    document.querySelectorAll("[data-perspective]").forEach((b) => {
      const active = b.getAttribute("data-perspective") === appState.perspective;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    document.querySelectorAll("[data-format]").forEach((b) => {
      const active = b.getAttribute("data-format") === appState.scriptFormat;
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    try {
      const resp = await fetch("./data/jurisdictions.json");
      const raw = await resp.json();
      jurisdictions = Array.isArray(raw) ? raw : (Array.isArray(raw.jurisdictions) ? raw.jurisdictions : []);
      jurisdictionsByCode = new Map(jurisdictions.map((j) => [j.code, j]));
      if (urlStateCode && jurisdictionsByCode.has(urlStateCode)) {
        appState.selectedCode = urlStateCode;
        saveAppState();
      } else if (!jurisdictionsByCode.has(appState.selectedCode)) {
        appState.selectedCode = "NV";
      }
      populateJurisdictionSelector();
      renderJurisdictionProfile();
      if (urlStateCode && jurisdictionsByCode.has(urlStateCode)) {
        const jur = currentJurisdiction();
        if (jur) {
          setStatusBox(
            "Viewing " + jur.name + " (" + jur.code + ")",
            "Showing " + jur.name + " civic action guide. Enter a street address or 5-digit ZIP above to look up specific district legislators.",
            ""
          );
        }
      }
    } catch (_err) {
      setStatusBox(
        "Dataset Could Not Load",
        "Please serve this app over a local or web HTTP server (such as python3 -m http.server) so browser security allows loading data/jurisdictions.json.",
        "callout-warm"
      );
    }
  }

  document.addEventListener("DOMContentLoaded", bootstrap);
})();
