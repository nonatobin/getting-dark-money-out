/*
 * Fact Checker logic. Runs in the browser (window.FactChecker) and in Node for tests.
 * No keys and no AI calls. Order: checked facts (facts.js), then Wikipedia's free public API.
 *
 * Rules it lives by:
 *  - "Correct" only when a source we read says the same thing.
 *  - If only a date or number could be checked, say that and nothing more ("Partly checked").
 *  - When in doubt, "Can't verify". A wrong "Correct" or "Not correct" is worse than no answer.
 */
(function (root) {
  "use strict";

  var STOP = new Set(("a an the and or but of in on at to for from by with as is are was were be been being " +
    "it its it's this that these those there their they them he she his her we our you your i me my " +
    "did does do done has have had not no yes than then so very into out up down also " +
    "which who whom whose what when where why how will would can could should may might must shall " +
    "said says say claim true actually really billion million trillion thousand percent dollars").split(" "));

  var NEGATION = /\b(not|never|cannot|can't|isn't|wasn't|weren't|aren't|didn't|doesn't|don't|hasn't|haven't|won't|wouldn't|couldn't|without ever|nobody|no one|no longer)\b/;

  var LABELS = {
    "true": "Correct",
    "false": "Not correct",
    "mixed": "Partly correct",
    "part": "Partly checked",
    "likely-true": "Probably correct",
    "likely-false": "Probably not correct",
    "unverified": "Can't verify"
  };

  var WORD_NUMBERS = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, "twenty-four": 24, fifty: 50 };

  function normalize(text) {
    return (text || "").toLowerCase()
      .replace(/[\u2018\u2019\u02bb\u02bc`]/g, "'").replace(/[\u201c\u201d]/g, "\"").replace(/[\u2010-\u2015]/g, "-")
      .replace(/hawai'i/g, "hawaii")
      .replace(/\b(twenty-four|fifty|zero|one|two|three|four|five|six|seven|eight|nine|ten)[ -]to[ -](twenty-four|fifty|zero|one|two|three|four|five|six|seven|eight|nine|ten)\b/g,
        function (_, a, b) { return WORD_NUMBERS[a] + " to " + WORD_NUMBERS[b]; })
      .replace(/\s+/g, " ").trim();
  }

  function words(text) {
    return normalize(text).replace(/[^a-z0-9'$%.& -]/g, " ").split(/\s+/)
      .map(function (w) { return w.replace(/^[.'&-]+|[.'&-]+$/g, ""); }).filter(Boolean);
  }
  function contentWords(text) {
    return words(text).filter(function (w) { return !STOP.has(w) && !/^[$]?\d/.test(w) && w.length > 1; });
  }
  function stem(w) { return w.replace(/'s$/, "").replace(/(ing|ed|es|s)$/, ""); }

  /* ---------- reading numbers ---------- */

  function extractVotes(text) {
    var out = [], m, re = /\b(\d{1,3})\s?(?:to|-)\s?(\d{1,3})\b(?!\s?(?:percent|%|million|billion))/g;
    var t = normalize(text).replace(/\bi-\d+/g, " ");
    while ((m = re.exec(t)) !== null) {
      var a = +m[1], b = +m[2];
      out.push({ raw: m[1] + " to " + m[2], value: Math.max(a, b) + "-" + Math.min(a, b) });
    }
    return out;
  }

  // Money, percents, years and plain counts, normalized so "$4.2 billion" == "$4.2B" == 4200000000.
  function extractNumbers(text) {
    var t = normalize(text).replace(/,(?=\d{3})/g, "")
      .replace(/\b(\d{1,3})\s?(?:to|-)\s?(\d{1,3})\b(?!\s?(?:percent|%|million|billion))/g, " ")
      .replace(/\b(act|sb|hb|s\.b\.|h\.b\.|bill|i|initiative|no\.?|number|section|sec\.?|chapter|ch\.?|title|docket|case)\s*[-#.]?\s*\d+(-\d+)?\b/g, " $1 ")
      .replace(/\b\d+\s+u\.\s?s\.\s+\d+\b/g, " ")
      .replace(/\b(jan(uary)?|feb(ruary)?|mar(ch)?|apr(il)?|may|june?|july?|aug(ust)?|sep(t|tember)?|oct(ober)?|nov(ember)?|dec(ember)?)\.?\s+\d{1,2}(st|nd|rd|th)?\b/g, " $1 ");
    var out = [], m, re = /(\$)?\s?(\d+(?:\.\d+)?)\s?(billion|million|trillion|thousand|bn|b|m|k|percent|per cent|%)?(?![\w])/g;
    while ((m = re.exec(t)) !== null) {
      var dollar = !!m[1], num = parseFloat(m[2]), unit = m[3] || "";
      var scale = { trillion: 1e12, billion: 1e9, bn: 1e9, b: 1e9, million: 1e6, m: 1e6, thousand: 1e3, k: 1e3 }[unit] || 1;
      var kind = "count";
      if (/^(percent|per cent|%)$/.test(unit)) kind = "percent";
      else if (dollar || /^\s*dollars?\b/.test(t.slice(re.lastIndex))) kind = "money";
      else if (scale === 1 && /^\d{4}$/.test(m[2]) && num >= 1500 && num <= 2099) kind = "year";
      out.push({ raw: m[0].trim(), value: num * scale, kind: kind, index: m.index, text: t });
    }
    return out;
  }

  function closeEnough(kind, a, b) {
    if (kind === "percent") return Math.abs(a - b) <= 1;
    if (kind === "money") return Math.abs(a - b) <= Math.max(a, b) * 0.05;
    return a === b;
  }

  /* ---------- 1. Checked facts ---------- */

  function findTopic(lower, topics) {
    for (var i = 0; i < topics.length; i++) {
      if (topics[i].also && topics[i].also.every(function (re) { return re.test(lower); })) return topics[i];
      if (topics[i].match.every(function (g) { return g.some(function (alt) {
        return /^[a-z]+$/.test(alt) && alt.length < 8 ? new RegExp("\\b" + alt).test(lower) : lower.indexOf(alt) !== -1;
      }); })) return topics[i];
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

  function tryRules(topic, lower, options) {
    var negated = NEGATION.test(lower);
    var rules = topic.rules || [];
    for (var i = 0; i < rules.length; i++) {
      var r = rules[i];
      if (!r.all.every(function (re) { return re.test(lower); })) continue;
      if (r.none && r.none.some(function (re) { return re.test(lower); })) continue;
      if (r.until && (options.isoToday || new Date().toISOString().slice(0, 10)) >= r.until) return stale(topic, options);
      var status = topic.state && stateStatus(options.cases, topic.state);
      if (r.needsStatus && (!status || status.label !== r.needsStatus)) return stale(topic, options);
      var verdict = r.verdict, say = r.say;
      if (negated) {
        if (!r.negated || r.negated === "unverified") return null;
        verdict = r.negated;
        if (r.sayNegated) say = r.sayNegated;
      }
      if (r.status && status) say += " " + status.summary + " (Court news checked " + longDate(status.checked) + ".)";
      return { verdict: verdict, explanation: say, basis: "facts", topic: topic.id, sources: r.sources || topic.sources };
    }
    return null;
  }

  function stale(topic, options) {
    var status = topic.state && stateStatus(options.cases, topic.state);
    return {
      verdict: "unverified", basis: "facts", topic: topic.id, sources: topic.sources,
      explanation: status
        ? "The court cases on this law are moving, so I won't rate this one. Here is the latest: " + status.summary + " (Checked " + longDate(status.checked) + ".)"
        : "The court cases on this law are moving, and I could not load the latest news just now. " + topic.record
    };
  }

  // The cue word (such as "decided" or "takes effect") nearest to the number decides what it is about.
  function nearestFact(facts, text, index) {
    var before = text.slice(0, index).split(/\s+/).filter(Boolean).slice(-7);
    var after = text.slice(index).split(/\s+/).filter(Boolean).slice(1, 6);
    var best = null, bestDist = 99;
    facts.forEach(function (f) {
      var i, w;
      for (i = before.length - 1; i >= 0; i--) {
        w = before[i].replace(/[^a-z]/g, "");
        if (w && f.cue.test(w) && before.length - i < bestDist) { best = f; bestDist = before.length - i; }
      }
      for (i = 0; i < after.length; i++) {
        w = after[i].replace(/[^a-z]/g, "");
        if (w && f.cue.test(w) && i + 1.5 < bestDist) { best = f; bestDist = i + 1.5; }
      }
    });
    return best;
  }

  function checkFacts(claim, topics, options) {
    options = options || {};
    var lower = normalize(claim);
    var topic = findTopic(lower, topics);
    if (!topic) return null;

    var ruled = tryRules(topic, lower, options);
    if (ruled) return ruled;

    var good = [], bad = [], unknown = 0;
    extractVotes(lower).forEach(function (v) {
      var pool = (topic.votes || []).filter(function (f) { return !f.cue || f.cue.test(lower); });
      if (!pool.length) pool = topic.votes || [];
      if (!pool.length) { unknown++; return; }
      var hit = pool.filter(function (f) { return f.value === v.value; })[0];
      if (hit) good.push({ raw: v.raw, fact: hit }); else bad.push({ raw: v.raw, fact: pool[0] });
    });
    extractNumbers(lower).forEach(function (n) {
      if (n.kind === "year") {
        if ((topic.contextYears || []).indexOf(n.value) !== -1) return;
        var yf = nearestFact(topic.years || [], n.text, n.index);
        if (!yf) { unknown++; return; }
        (yf.value === n.value ? good : bad).push({ raw: n.raw, fact: yf });
        return;
      }
      var table = n.kind === "money" ? topic.amounts : n.kind === "percent" ? topic.percents : null;
      // "$1.9 billion" is often written "1.9 billion" with no dollar sign.
      if (!table && n.kind === "count" && n.value >= 1e6) table = topic.amounts;
      var kind = table === topic.amounts ? "money" : n.kind;
      var pool = (table || []).filter(function (f) { return (!f.when || f.when.test(lower)) && (!f.not || !f.not.test(lower)); });
      if (pool.length !== 1) { unknown++; return; }
      (closeEnough(kind, n.value, pool[0].value) ? good : bad).push({ raw: n.raw, fact: pool[0], loose: true });
    });

    var known = new Set(words(topic.known || "").map(stem));
    var extra = contentWords(lower).filter(function (w) { return !known.has(stem(w)); });
    var negated = NEGATION.test(lower);
    var answer = { basis: "facts", topic: topic.id, sources: topic.sources };
    var facts = function (list) { return list.map(function (x) { return x.fact.text; }).filter(function (x, i, a) { return a.indexOf(x) === i; }).join(", and "); };
    var raws = function (list) { return list.map(function (x) { return x.raw; }).join(" and "); };

    // An amount or percent about something narrower ("in Ohio", "one group") can't be called wrong.
    var badIsFirm = bad.length && !(extra.length && bad.some(function (b) { return b.loose; }));

    if (negated || (!good.length && !bad.length) || (bad.length && !badIsFirm)) {
      answer.verdict = "unverified";
      answer.explanation = "I can't check this exact wording. Here is what the record says: " + topic.record;
    } else if (bad.length && good.length) {
      answer.verdict = "mixed";
      answer.explanation = "Part of this is right and part is not. The claim says " + raws(bad) + ", but the record says " + facts(bad) + ". " + topic.record;
    } else if (bad.length) {
      answer.verdict = "false";
      answer.explanation = "This does not match the record. The claim says " + raws(bad) + ", but the record says " + facts(bad) + ". " + topic.record;
    } else if (extra.length || unknown) {
      answer.verdict = "part";
      answer.explanation = "The date or number matches the record: " + facts(good) + ". I can't check the rest of the wording. " + topic.record;
    } else {
      answer.verdict = "true";
      answer.explanation = "This matches the record. " + topic.record;
    }
    return answer;
  }

  /* ---------- 2. Wikipedia, only where it gives a clear match ---------- */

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
    var pages = ((json && json.query && json.query.pages) || []).slice()
      .sort(function (a, b) { return (a.index || 0) - (b.index || 0); });
    var have = new Set(contentWords(claim).map(stem)), best = null, bestHits = 0;
    pages.forEach(function (p) {
      if (/\(disambiguation\)|^List of/i.test(p.title)) return;
      var tw = contentWords(p.title.replace(/\(.*?\)/g, "").replace(/ v\.? /g, " ")).map(stem);
      if (!tw.length || !tw.every(function (w) { return have.has(w); })) return;
      if (tw.length > bestHits) { best = p; bestHits = tw.length; }
    });
    return best;
  }

  // Events that happen once, so a different year in the same kind of sentence means the claim is off.
  var ONCE = /^(founded|established|incorporated|signed|ratified|sank|sunk|invented|discovered|assassinated|completed|ended|adopted|dissolved|crashed|erupted|premiered|became|admitted)$/;

  function yearsIn(s) { return extractNumbers(s).filter(function (n) { return n.kind === "year"; }).map(function (n) { return n.value; }).filter(function (x, i, a) { return a.indexOf(x) === i; }); }

  function checkWikipedia(claim, json, today) {
    var page = pickPage(claim, json);
    if (!page || !page.extract) {
      return { verdict: "unverified", basis: "none", sources: [],
        explanation: "I could not find a clear source about this. Please treat it as not confirmed, and try the fact checkers below." };
    }
    var out = { basis: "wikipedia", sources: [{ title: "Wikipedia: " + page.title, url: "https://en.wikipedia.org/wiki/" + encodeURIComponent(page.title.replace(/ /g, "_")), date: "Read " + today }] };
    var sentences = splitSentences(cleanExtract(page.extract)), first = sentences[0] || "";
    var lower = normalize(claim), nums = extractNumbers(lower), years = nums.filter(function (n) { return n.kind === "year"; });
    var answer = function (verdict, lead, quote) { out.verdict = verdict; out.explanation = lead + (quote ? " Wikipedia says: \"" + trim(quote) + "\"" : ""); return out; };

    if (NEGATION.test(lower)) return answer("unverified", "I can't check a claim worded with \"not\" or \"never\".", first);
    if (!nums.length) return answer("unverified", "Outside the topics in the book, I can only check claims with a date or a number.", first);

    if (years.length === 1) {
      var y = years[0].value;
      // Birth and death years from "(April 3, 1900 - May 5, 1980)".
      var life = first.match(/\(([^()]*?\b(\d{4})\b)\s*[\u2013-]\s*([^()]*?\b(\d{4})\b)[^()]*\)/), born = first.match(/\bborn\b[^()]*?\b(\d{4})\b/);
      var bornYear = life ? +life[2] : born ? +born[1] : null, diedYear = life ? +life[4] : null;
      if (/\bborn\b/.test(lower) && bornYear) return bornYear === y ? answer("likely-true", "Wikipedia gives the same birth year.", first) : answer("likely-false", "Wikipedia gives a different birth year, " + bornYear + ".", first);
      if (/\bdied\b/.test(lower) && diedYear) return diedYear === y ? answer("likely-true", "Wikipedia gives the same year.", first) : answer("likely-false", "Wikipedia gives a different year, " + diedYear + ".", first);
      // Court cases: "424 U.S. 1 (1976)".
      var cite = / v\.? /.test(page.title) && first.match(/\((\d{4})\)/);
      if (cite && /\b(decided|ruled|decision|ruling|case)\b/.test(lower)) return +cite[1] === y ? answer("likely-true", "Wikipedia gives the same year.", first) : answer("likely-false", "Wikipedia gives a different year, " + cite[1] + ".", first);
    }

    var titleStems = new Set(contentWords(page.title).map(stem));
    var other = contentWords(lower).filter(function (w) { return !titleStems.has(stem(w)); });
    var overlap = function (s) {
      var have = new Set(contentWords(s).map(stem));
      return other.length ? other.filter(function (w) { return have.has(stem(w)); }).length / other.length : 0;
    };
    var i, s, ok;
    for (i = 0; i < sentences.length; i++) {
      s = sentences[i];
      var sn = extractNumbers(s);
      ok = nums.every(function (n) { return sn.some(function (m) { return m.kind === n.kind && closeEnough(n.kind, n.value, m.value); }); });
      if (ok && overlap(s) >= 0.6) return answer("likely-true", "Wikipedia has a sentence that matches this.", s);
    }
    if (years.length === 1 && nums.length === 1) {
      var event = other.filter(function (w) { return ONCE.test(w); })[0];
      for (i = 0; event && i < sentences.length; i++) {
        s = sentences[i];
        var ys = yearsIn(s);
        if (ys.length === 1 && ys[0] !== years[0].value && overlap(s) >= 0.99 && new RegExp("\\b" + event + "\\b", "i").test(s)) {
          return answer("likely-false", "Wikipedia gives a different year, " + ys[0] + ".", s);
        }
      }
    }
    // Not settled: show the sentence closest to the claim, so the reader can judge.
    var near = sentences.map(function (x) {
      var xn = extractNumbers(x);
      return { s: x, score: overlap(x) + (nums.some(function (n) { return xn.some(function (m) { return m.kind === n.kind && closeEnough(n.kind, n.value, m.value); }); }) ? 0.5 : 0) };
    }).reduce(function (a, b) { return b.score > a.score ? b : a; }, { s: first, score: 0 });
    return answer("unverified", "Wikipedia's summary does not settle this one.", near.s);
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
    var result = null;
    if (words(claim).length < 3) {
      result = { verdict: "unverified", explanation: "Please type a whole sentence, like \"Dark money is illegal.\"", basis: "none", sources: [] };
    } else {
      result = checkFacts(claim, options.topics || [], options);
      if (!result && options.fetchJson) {
        try { result = checkWikipedia(claim, await options.fetchJson(wikipediaSearchUrl(claim)), today); }
        catch (e) { result = { verdict: "unverified", explanation: "This is outside the book's topics, and Wikipedia did not answer just now. Please try again in a minute.", basis: "error", sources: [] }; }
      }
    }
    result = result || { verdict: "unverified", explanation: "I could not check this.", basis: "none", sources: [] };
    result.label = LABELS[result.verdict];
    result.claim = claim;
    result.checkYourself = factCheckerSearches(claim);
    return result;
  }

  var api = { checkClaim: checkClaim, extractNumbers: extractNumbers, extractVotes: extractVotes, normalize: normalize, wikipediaSearchUrl: wikipediaSearchUrl, checkWikipedia: checkWikipedia, LABELS: LABELS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FactChecker = api;
})(typeof window !== "undefined" ? window : this);
