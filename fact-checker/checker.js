/*
 * Fact Checker logic. Runs in the browser (window.FactChecker) and in Node for tests.
 * No keys and no AI calls. Order: checked facts (facts.js), then Wikipedia's free public API.
 *
 * The one rule it lives by: a wrong "Correct" or "Not correct" is worse than no rating.
 * So a claim is rated only when the WHOLE sentence matches a form in facts.js, from first word to last.
 * If any word is left over, there is no rating: the reader sees the record and claims we have checked.
 */
(function (root) {
  "use strict";

  var LABELS = {
    "true": "Correct",
    "false": "Not correct",
    "mixed": "Partly correct",
    "record": "Not rated. Here is the record",
    "likely-true": "Probably correct",
    "likely-false": "Probably not correct",
    "unverified": "Can't verify"
  };
  var MAX_COURT_AGE_DAYS = 14;
  var NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
  var SHORT = { "can't": "can not", "cannot": "can not", "won't": "will not", "isn't": "is not", "aren't": "are not", "wasn't": "was not", "weren't": "were not",
    "doesn't": "does not", "don't": "do not", "didn't": "did not", "hasn't": "has not", "haven't": "have not", "it's": "it is", "couldn't": "could not" };

  function lowerPlain(text) {
    return (text || "").toLowerCase()
      .replace(/[\u2018\u2019\u02bb\u02bc`]/g, "'").replace(/[\u201c\u201d"]/g, " ").replace(/[\u2010-\u2015]/g, "-")
      .replace(/hawai'i/g, "hawaii").replace(/\s+/g, " ").trim();
  }

  // One plain spelling for each claim, so a form in facts.js can match it from start to end.
  // "Hawai'i's Act 11 passed the House 50-1." becomes "hawaii act 11 passed house 50 to 1".
  function canon(text) {
    var question = /\?\s*$/.test(text || "");
    var t = " " + lowerPlain(text) + " ";
    t = t.replace(/\b[a-z]+'t\b|\bcannot\b|\bit's\b/g, function (w) { return SHORT[w] || w; })
      .replace(/'s\b/g, "").replace(/s'(?=\s)/g, "s").replace(/'/g, "")
      .replace(/\bu\. ?s\.(?: ?a\.)?/g, "us").replace(/\bv\. |\bvs\.? |\bversus /g, "v ").replace(/\bgov\. /g, "governor ")
      .replace(/(\d),(?=\d{3})/g, "$1")
      .replace(/\b(\d{1,3}) ?- ?(\d{1,3})\b/g, "$1 to $2")
      .replace(/\b(one|two|three|four|five|six|seven|eight|nine|ten)[ -]to[ -](one|two|three|four|five|six|seven|eight|nine|ten)\b/g, function (_, a, b) { return NUMBER_WORDS[a] + " to " + NUMBER_WORDS[b]; })
      .replace(/\$ ?/g, "").replace(/(\d) ?(?:billion|bn|b)\b(?: dollars)?/g, "$1 billion").replace(/(\d) ?(?:million|m)\b(?: dollars)?/g, "$1 million")
      .replace(/ ?(?:%|per cent\b)/g, " percent").replace(/super-?pac/g, "super pac").replace(/\bact eleven\b/g, "act 11").replace(/\bi194\b/g, "i 194")
      .replace(/\.(?!\d)/g, " ").replace(/[^a-z0-9.$ ]/g, " ")
      .replace(/\b(?:a|an|the)\b/g, " ").replace(/\s+/g, " ").trim();
    t = t.replace(/^(?:(?:i|we) (?:heard|read|think|believe|saw)(?: that)?|(?:is it true|did you know|it is true)(?: that)?|(?:they|people|some people) say(?: that)?|someone (?:said|told me)(?: that)?|my \w+ (?:says|said)(?: that)?) /, "");
    return { text: t, question: question && /^(?:is|are|was|were|do|does|did|can|could|has|have|will|who|what|when|where|why|how|which)\b/.test(t) };
  }

  /* ---------- 1. Checked facts ---------- */

  function findTopic(lower, topics) {
    for (var i = 0; i < topics.length; i++) {
      if (topics[i].match.every(function (re) { return re.test(lower); })) return topics[i];
    }
    return null;
  }

  function stateStatus(cases, code) {
    var s = cases && cases.states && cases.states.filter(function (x) { return x.code === code; })[0];
    return s ? { label: s.status_label, summary: s.summary, checked: cases.last_checked } : null;
  }
  function longDate(iso) {
    var p = String(iso).split("-").map(Number);
    return ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"][p[1] - 1] + " " + p[2] + ", " + p[0];
  }
  function daysBetween(a, b) { return (Date.parse(b) - Date.parse(a)) / 86400000; }

  function record(topic, lead, options) {
    var status = topic.state && stateStatus(options.cases, topic.state);
    return { verdict: "record", basis: "record", topic: topic.id, sources: topic.sources, examples: topic.examples || [],
      explanation: lead + " " + topic.record + (status ? " " + status.summary + " (Court news checked " + longDate(status.checked) + ".)" : "") };
  }

  function checkFacts(claim, topics, options) {
    options = options || {};
    var c = canon(claim), today = options.isoToday || new Date().toISOString().slice(0, 10);
    if (!c.question) {
      for (var i = 0; i < topics.length; i++) {
        var topic = topics[i];
        for (var j = 0; j < topic.forms.length; j++) {
          var f = topic.forms[j], m = f.re.exec(c.text);
          if (!m) continue;
          var hit = f.judge ? f.judge(m.groups || {}) : { verdict: f.verdict, say: f.say };
          if (!hit) continue;
          var status = topic.state && stateStatus(options.cases, topic.state);
          if (f.until && today >= f.until) return record(topic, "This may have changed since we last checked it, so there is no rating.", options);
          if (f.needsStatus && (!status || status.label !== f.needsStatus || daysBetween(status.checked, today) > MAX_COURT_AGE_DAYS)) {
            return record(topic, "The court cases on this law are moving, so there is no rating.", options);
          }
          return { verdict: hit.verdict, basis: "facts", topic: topic.id, sources: f.sources || topic.sources,
            explanation: hit.say + (f.status && status ? " " + status.summary + " (Court news checked " + longDate(status.checked) + ".)" : "") };
        }
      }
    }
    var about = findTopic(lowerPlain(claim), topics);
    if (!about) return null;
    return record(about, c.question ? "That is a question, so there is no rating." : "We have not checked those exact words, so there is no rating.", options);
  }

  /* ---------- 2. Wikipedia, for simple "X happened in YEAR" claims ---------- */

  var STOP = new Set("a an the and or but of in on at to for from by with as is are was were be been it its this that these those there their they he she his her we our you your i my did does do has have had not no than then so very into out up down also who which what when where why how will would can could should may might must said says say".split(" "));
  function contentWords(text) {
    return lowerPlain(text).replace(/'s\b/g, "").replace(/[^a-z0-9' ]/g, " ").split(/\s+/).filter(function (w) { return w.length > 1 && !STOP.has(w); });
  }
  function stem(w) { return w.replace(/(ing|ed|es|s)$/, ""); }

  function wikipediaSearchUrl(claim) {
    return "https://en.wikipedia.org/w/api.php?action=query&generator=search&gsrsearch=" +
      encodeURIComponent(contentWords(claim).slice(0, 10).join(" ")) +
      "&gsrlimit=5&prop=extracts&exintro=1&explaintext=1&exlimit=5&format=json&formatversion=2&origin=*";
  }

  var ABBREV = /\b(v|vs|U\.S|U\.S\.A|No|Mr|Mrs|Ms|Dr|St|Jr|Sr|Gov|Sen|Rep|Inc|Co|Corp|Ltd|Gen|Lt|Col|Mt|Ft|Jan|Feb|Mar|Apr|Aug|Sept|Sep|Oct|Nov|Dec|c|ca|[A-Z])\.$/;
  function splitSentences(text) {
    var out = [];
    (text || "").replace(/\n+/g, " ").split(/(?<=[.!?])\s+(?=[A-Z"(])/).forEach(function (p) {
      p = p.trim();
      if (!p) return;
      if (out.length && ABBREV.test(out[out.length - 1])) out[out.length - 1] += " " + p; else out.push(p);
    });
    return out;
  }

  // Wikipedia puts pronunciations in brackets. They read badly aloud, and phonetic letters look like noise.
  function cleanExtract(text) {
    return (text || "").replace(/\s*\(([^()]*)\)/g, function (all, inside) {
      return /[\u0250-\u02AF]|\b[A-Z]{2,}-[a-z\u0259]/.test(inside) && !/\d{4}/.test(inside) ? "" : all;
    });
  }

  function pickPage(claim, json) {
    var pages = ((json && json.query && json.query.pages) || []).slice().sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
    var have = new Set(contentWords(claim).map(stem)), best = null, bestHits = 0;
    pages.forEach(function (p) {
      if (/\(disambiguation\)|^List of/i.test(p.title)) return;
      var tw = contentWords(p.title.replace(/\(.*?\)/g, "")).map(stem);
      if (!tw.length || !tw.every(function (w) { return have.has(w); })) return;
      if (tw.length > bestHits) { best = p; bestHits = tw.length; }
    });
    return best;
  }

  // Events that happen once, so a different year in the same kind of sentence means the claim is off.
  var EVENT = "founded|established|incorporated|signed|ratified|sank|invented|discovered|assassinated|completed|adopted|dissolved|crashed|erupted|premiered|born|died|decided";

  function checkWikipedia(claim, json, today) {
    var page = pickPage(claim, json);
    if (!page || !page.extract) {
      return { verdict: "unverified", basis: "none", sources: [],
        explanation: "I could not find a clear source about this. Please treat it as not confirmed, and try the fact checkers below." };
    }
    var out = { basis: "wikipedia", sources: [{ title: "Wikipedia: " + page.title, url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(page.title.replace(/ /g, "_")), date: "Read " + today }] };
    var sentences = splitSentences(cleanExtract(page.extract)), first = sentences[0] || "";
    var answer = function (verdict, lead, quote) { out.verdict = verdict; out.explanation = lead + (quote ? " Wikipedia says: \"" + trim(quote) + "\"" : ""); return out; };

    // Only "TITLE was EVENT in YEAR", with nothing before, between or after.
    var title = canon(page.title.replace(/\(.*?\)/g, "")).text.replace(/[.$]/g, "\\$&");
    var m = new RegExp("^" + title + "(?: (?:was|were|is))? (" + EVENT + ") in (\\d{4})$").exec(canon(claim).text);
    if (m) {
      var year = +m[2], found = null, quote = first, i;
      if (m[1] === "born" || m[1] === "died") {
        var life = first.match(/\(([^()]*?\b(\d{4})\b)\s*[\u2013-]\s*([^()]*?\b(\d{4})\b)[^()]*\)/), born = first.match(/\bborn\b[^()]*?\b(\d{4})\b/);
        found = m[1] === "born" ? (life ? +life[2] : born ? +born[1] : null) : (life ? +life[4] : null);
      } else if (m[1] === "decided") {
        var cite = / v\.? /.test(page.title) && first.match(/\((\d{4})\)/);
        found = cite ? +cite[1] : null;
      } else {
        for (i = 0; found === null && i < sentences.length; i++) {
          var ys = (sentences[i].match(/\b1[0-9]{3}\b|\b20\d\d\b/g) || []).filter(function (x, k, a) { return a.indexOf(x) === k; });
          var s = canon(sentences[i]).text;
          if (ys.length === 1 && new RegExp("(?:^|^rms |^ss )(?:" + title + "|it) (?:was |were )?" + m[1] + "\\b[^.]*\\b" + ys[0] + "\\b").test(s)) { found = +ys[0]; quote = sentences[i]; }
        }
      }
      if (found) return found === year ? answer("likely-true", "Wikipedia gives the same year.", quote) : answer("likely-false", "Wikipedia gives a different year, " + found + ".", quote);
    }

    // Not settled: show the sentence closest to the claim, so the reader can judge.
    var titleStems = new Set(contentWords(page.title).map(stem));
    var other = contentWords(claim).filter(function (w) { return !titleStems.has(stem(w)); }).map(stem);
    var near = sentences.reduce(function (best, x) {
      var have = new Set(contentWords(x).map(stem)), score = other.filter(function (w) { return have.has(w); }).length;
      return score > best.score ? { s: x, score: score } : best;
    }, { s: first, score: 0 });
    return answer("unverified", "This is outside the book's topics, and Wikipedia's summary does not settle it.", near.s);
  }

  function trim(s) { s = (s || "").trim(); return s.length > 300 ? s.slice(0, 297).replace(/\s+\S*$/, "") + "..." : s; }

  /* ---------- 3. Searches at well-known fact checkers ---------- */

  function factCheckerSearches(claim) {
    var q = encodeURIComponent(contentWords(claim).slice(0, 8).join(" ") || claim);
    return [
      { title: "Search PolitiFact", url: "https://www.politifact.com/search/?q=" + q },
      { title: "Search FactCheck.org", url: "https://www.factcheck.org/?s=" + q },
      { title: "Search Snopes", url: "https://www.snopes.com/search/?q=" + q },
      { title: "Search Google Fact Check Explorer", url: "https://toolbox.google.com/factcheck/explorer/search/" + q + ";hl=en" }
    ];
  }

  async function checkClaim(claim, options) {
    options = options || {};
    claim = (claim || "").trim().slice(0, 500);
    var today = options.today || new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
    var result = checkFacts(claim, options.topics || [], options);
    if (!result && claim.split(/\s+/).length < 3) {
      result = { verdict: "unverified", explanation: "Please type a whole sentence, like \"Dark money is illegal.\"", basis: "none", sources: [] };
    }
    if (!result && options.fetchJson) {
      try { result = checkWikipedia(claim, await options.fetchJson(wikipediaSearchUrl(claim)), today); }
      catch (e) { result = { verdict: "unverified", explanation: "This is outside the book's topics, and Wikipedia did not answer just now. Please try again in a minute.", basis: "error", sources: [] }; }
    }
    result = result || { verdict: "unverified", explanation: "I could not check this.", basis: "none", sources: [] };
    result.examples = result.examples || [];
    result.label = LABELS[result.verdict];
    result.claim = claim;
    result.checkYourself = factCheckerSearches(claim);
    return result;
  }

  var api = { checkClaim: checkClaim, canon: canon, wikipediaSearchUrl: wikipediaSearchUrl, checkWikipedia: checkWikipedia, LABELS: LABELS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FactChecker = api;
})(typeof window !== "undefined" ? window : this);
