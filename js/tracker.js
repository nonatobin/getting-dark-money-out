/**
 * Montana and Hawaii tracker (Section 05).
 * Everything shown comes from data/cases.json. To update the page, edit that file
 * and run: python3 scripts/check_cases.py
 */
(function () {
  "use strict";

  const STALE_AFTER_DAYS = 14;
  const DAY_MS = 86400000;

  function make(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Read YYYY-MM-DD as a local calendar day, so no time zone shifts the date.
  function toDay(iso) {
    const p = iso.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function today() {
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }

  function longDate(iso) {
    return toDay(iso).toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
  }

  function link(label, url) {
    const a = make("a", "", label);
    a.href = url;
    a.target = "_blank";
    a.rel = "noopener noreferrer";
    return a;
  }

  function renderChecked(box, iso) {
    box.replaceChildren();
    const days = Math.round((today() - toDay(iso)) / DAY_MS);
    const line = make("p", "tracker-checked");
    line.append(make("strong", "", "Last checked: " + longDate(iso)));
    box.append(line);
    if (days > STALE_AFTER_DAYS) {
      box.append(make("p", "tracker-stale",
        "That was " + days + " days ago, so something may have changed. Please open the sources below for the latest news."));
    }
  }

  function renderState(state) {
    const card = make("article", "tracker-card");
    card.id = "tracker-" + state.code.toLowerCase();

    const head = make("div", "tracker-head");
    const title = make("h3", "", state.name);
    const badge = make("span", "tracker-badge tracker-badge-" + state.status_tone, state.status_label);
    head.append(title, badge);
    card.append(head, make("p", "tracker-law", state.law), make("p", "", state.summary));

    const next = make("div", "callout");
    next.append(make("p", "callout-title", "What happens next"), make("p", "tracker-flat", state.waiting_for));
    card.append(next);

    card.append(make("h4", "", "Court cases"));
    const cases = make("ul", "tracker-cases");
    state.cases.forEach((c) => {
      const li = make("li");
      li.append(make("strong", "", c.name));
      li.append(make("span", "tracker-meta", "No. " + c.number + " · " + c.court + " · Filed " + longDate(c.filed)));
      li.append(make("span", "tracker-case-status", c.status));
      if (c.docket_url) li.append(link("See the court record", c.docket_url));
      cases.append(li);
    });
    card.append(cases);

    card.append(make("h4", "", state.bill.title), make("p", "", state.bill.text));

    const details = make("details", "tracker-sources");
    details.append(make("summary", "", "Where this comes from (" + state.sources.length + " sources)"));
    const list = make("ul");
    state.sources.forEach((s) => {
      const li = make("li");
      li.append(link(s.label, s.url));
      list.append(li);
    });
    details.append(list);
    card.append(details);
    return card;
  }

  function renderEvent(event, names, passedSinceCheck) {
    const li = make("li", "tracker-event");
    li.append(make("span", "tracker-date", event.approx || longDate(event.date)));
    const body = make("span", "tracker-event-text");
    body.append(make("strong", "", names[event.state] + ": "), event.text);
    if (passedSinceCheck) {
      body.append(make("em", "tracker-passed", " This date has passed since we last checked. See the sources above for any news."));
    }
    li.append(body);
    return li;
  }

  function render(data) {
    const names = {};
    data.states.forEach((s) => { names[s.code] = s.name; });

    renderChecked(document.getElementById("tracker-checked"), data.last_checked);

    const cards = document.getElementById("tracker-states");
    cards.replaceChildren(...data.states.map(renderState));

    const now = today();
    const checked = toDay(data.last_checked);
    const sorted = data.events.slice().sort((a, b) => a.date.localeCompare(b.date));
    // A date that passed after the last check stays in the upcoming list with a note,
    // because nobody has recorded yet what happened.
    const upcoming = sorted.filter((e) => toDay(e.date) > checked);
    const past = sorted.filter((e) => toDay(e.date) <= checked).reverse();

    document.getElementById("tracker-upcoming").replaceChildren(
      ...upcoming.map((e) => renderEvent(e, names, !e.approx && toDay(e.date) < now)));
    document.getElementById("tracker-past").replaceChildren(
      ...past.map((e) => renderEvent(e, names, false)));
    document.getElementById("tracker-timeline").hidden = false;
  }

  async function start() {
    const box = document.getElementById("tracker-checked");
    if (!box) return;
    try {
      const resp = await fetch("./data/cases.json", { cache: "no-cache" });
      if (!resp.ok) throw new Error("HTTP " + resp.status);
      render(await resp.json());
    } catch (_err) {
      document.getElementById("tracker-states").replaceChildren();
      document.getElementById("tracker-timeline").hidden = true;
      box.replaceChildren(make("p", "tracker-stale",
        "The tracker could not load just now. Please refresh the page, or look up the cases on CourtListener.com."));
    }
  }

  document.addEventListener("DOMContentLoaded", start);
})();
