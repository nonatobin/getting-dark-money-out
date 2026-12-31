// Run from the repo root: node fact-checker/tests/run-tests.js
"use strict";
const path = require("path");
const fs = require("fs");
const FC = require("../checker.js");
const { TOPICS, CLAIMS } = require("../facts.js");
const cases = JSON.parse(fs.readFileSync(path.join(__dirname, "../../data/cases.json"), "utf8"));

const wiki = pages => async () => ({ query: { pages: pages.map(([title, extract], i) => ({ index: i + 1, title, extract })) } });
const WIKI = {
  buckley: wiki([["Buckley v. Valeo", "Buckley v. Valeo, 424 U.S. 1 (1976), was a landmark decision of the US Supreme Court on campaign finance."]]),
  washington: wiki([["George Washington", "George Washington (February 22, 1732 \u2013 December 14, 1799) was a Founding Father and the first president of the United States, serving from 1789 to 1797."]]),
  titanic: wiki([["Titanic", "RMS Titanic was a British ocean liner. Titanic sank in the early hours of 15 April 1912 after striking an iceberg. Of the estimated 2,224 aboard, about 1,500 died."]]),
  wall: wiki([["Great Wall of China", "The Great Wall of China is a series of fortifications in China."]]),
  eiffel: wiki([["Eiffel Tower", "The Eiffel Tower (  EYE-f\u0259l; French: Tour Eiffel [tu\u0281 \u025bf\u025bl] ) is a lattice tower in Paris, France. It is named after the engineer Gustave Eiffel, whose company designed and built the tower from 1887 to 1889."]]),
  none: wiki([]),
  down: async () => { throw new Error("network down"); }
};

let pass = 0, fail = 0;
const check = (name, got, want) => { const ok = got === want; ok ? pass++ : fail++; if (!ok || process.argv.includes("-v")) console.log((ok ? "PASS " : "FAIL ") + name + (ok ? "" : `  (got ${got}, wanted ${want})`)); };
const base = { topics: TOPICS, cases, today: "December 31, 2026", isoToday: "2026-12-31", fetchJson: WIKI.none };

const claims = `
# Citizens United
false | Citizens United was decided in 2015.
true | The Supreme Court decided Citizens United v. FEC in 2010.
true | Citizens United was a 5-4 decision.
true | Citizens United was decided five to four.
false | Citizens United was decided 6 to 3.
mixed | Citizens United was decided 5 to 4 in 2015.
record | Citizens United was decided in 2010 by corrupt judges.
record | Citizens United was not decided in 2010.
record | Citizens United led to record spending in 2024.
record | After Citizens United, spending in 2012 went up.
true | Citizens United let corporations spend unlimited money on elections.
false | Citizens United lets corporations give money directly to candidates.
true | Citizens United did not let corporations give money directly to candidates.
false | Citizens United was overturned.
false | Citizens United has been repealed
true | Citizens United has not been overturned.
true | Citizens United is still the law.
true | Citizens United overturned Austin.
false | Citizens United allows foreign governments to spend on our elections.
record | Citizens United is a terrible decision.
false | Citizens United banned corporations from spending on elections.
false | Citizens United was a unanimous decision.
record | The Supreme Court ruled 5 to 4 in 2010 that corporations can spend $9 million on elections.
record | The Supreme Court ruled 6 to 3 in 2010 that corporations can spend unlimited money on elections.
true | The Supreme Court ruled 5 to 4 in 2010 that corporations can spend unlimited money on politics.
mixed | Corporations are people.
record | Citizens United said corporations are people.
true | The Supreme Court ruled 5 to 4 that corporations can spend unlimited money on elections.
record | Citizens United should be overturned.
record | Citizens United ended the ban on corporate spending.
# Hawaii
false | Hawaii's Act 11 is blocked for everyone.
false | Hawaii voters passed Act 11.
record | Hawaii's corporate election spending law is unconstitutional.
mixed | A judge ruled Hawaii's Act 11 unconstitutional.
false | Hawaii's Act 11 takes effect on July 1, 2026.
true | Hawaii's Act 11 takes effect on July 1, 2027.
true | Hawaii Governor Josh Green signed Act 11 in 2026.
true | Hawai\u02bbi\u2019s governor signed Act 11.
record | Hawaii Act 11 was signed in 2026 and takes effect in 2027.
record | Hawaii Act 11 was signed in 2025 and takes effect in 2027.
false | Hawaii's governor vetoed the corporate election spending bill.
false | A judge struck down Hawaii's Act 11.
record | No court has struck down... Act 11 was not struck down in Hawaii.
mixed | A judge blocked Hawaii's Act 11.
true | A judge blocked Hawaii's Act 11 for one nonprofit.
true | The judge blocked Act 11 against the Grassroot Institute.
false | Hawaii's ban on corporate election spending is in effect now.
true | Hawaii's Act 11 passed the House 50 to 1.
false | Hawaii's Act 11 passed the House 30 to 21.
record | Act 11 passed the Senate 24-0 in Hawaii.
record | Hawaii's Act 11 will bankrupt every corporate donor.
# Montana
true | Montana voters approved I-194 with about 65 percent of the vote.
false | Montana voters approved I-194 with 51% of the vote.
false | Montana voters rejected I-194.
false | Montana voters rejected the plan to limit corporate money in elections.
true | Montana voters approved the Montana Plan.
record | 80 percent of Montana Republicans voted for I-194.
false | A court struck down Montana's I-194.
mixed | Montana's I-194 is on hold.
mixed | Montana's I-194 is in effect.
false | Montana voters narrowly passed I-194.
true | The Supreme Court struck down Montana's corporate spending ban in 2012.
true | Hawaii and Montana both passed laws to limit corporate election spending.
false | The governor of Montana signed I-194 in 2026.
false | A judge ruled Montana's I-194 unconstitutional.
record | Montana's law takes effect January 1, 2027.
# Dark money
true | Dark money hit a record $1.9 billion in 2024 federal races.
true | Dark money hit a record $1.9 billion in 2024.
false | Dark money spending reached $19 billion in 2024.
false | Dark money hit $1.9 billion in 2020.
true | Dark money groups have spent at least $4.3 billion since Citizens United.
record | Dark money groups spent $10 million in Nevada in 2024.
record | One dark money group spent $50 million in 2024.
false | Dark money is illegal.
true | Dark money is not illegal.
true | Dark money is legal.
false | Dark money only helps Republicans.
false | Dark money only helps Democrats.
true | Dark money helps both parties.
true | In 2024 more dark money helped Democrats than Republicans.
false | Dark money groups must disclose their donors.
true | Dark money groups do not have to disclose their donors.
# Super PACs and who can give
true | Super PACs can take unlimited money.
true | Super PACs can accept unlimited donations from corporations.
mixed | Citizens United created super PACs.
false | Super PACs can give money to candidates.
false | Super PACs are illegal.
true | Super PACs have to say who their donors are.
false | Super PACs can take money from foreign countries.
false | Foreign governments can donate to U.S. campaigns.
false | Foreign nationals can give money to candidates for Congress.
true | Foreign nationals cannot give money to candidates for Congress.
false | Corporations can give money directly to federal candidates.
mixed | Corporations can donate to political candidates.
false | Unions can contribute to presidential campaigns.
record | Company employees can donate to presidential campaigns.
true | Corporations are created by state law.
# Too short
record | dark money
`.trim().split("\n").filter(l => l && l[0] !== "#").map(l => l.split(" | "));

const wikiClaims = [
  ["buckley", "Buckley v. Valeo was decided in 1976.", "unverified"],
  ["buckley", "Buckley v. Valeo was decided in 1990.", "unverified"],
  ["buckley", "Buckley v. Valeo is about campaign finance.", "unverified"],
  ["washington", "George Washington died in 1799.", "unverified"],
  ["washington", "George Washington died in 1732.", "unverified"],
  ["washington", "George Washington was born in 1732.", "unverified"],
  ["washington", "George Washington bought a horse in 1775.", "unverified"],
  ["titanic", "The Titanic sank in 1912.", "unverified"],
  ["titanic", "The Titanic sank in 1915.", "unverified"],
  ["titanic", "The Titanic did not sink in 1912.", "unverified"],
  ["titanic", "The Titanic movie came out in 1997.", "unverified"],
  ["wall", "The Great Wall of China is visible from the Moon.", "unverified"],
  ["none", "My neighbor won 3 lotteries last year.", "unverified"],
  ["down", "Buckley v. Valeo was decided in 1976.", "unverified"]
];

(async () => {
  check("plain spelling", FC.canon("Hawai\u02bbi\u2019s Act 11 passed the House 50-1.").text, "hawaii act 11 passed house 50 to 1");
  check("money spelling", FC.canon("Dark money hit $1.9B").text, "dark money hit 1.9 billion");
  check("U.S. and can't", FC.canon("They can't give to U.S. campaigns").text, "they can not give to us campaigns");

  for (const [want, claim] of claims) {
    const r = await FC.checkClaim(claim, base);
    check(claim, r.verdict, want);
    if (r.verdict !== "unverified" && !(r.sources || []).length) check("has a source: " + claim, "none", "source");
  }
  const eiffel = await FC.checkClaim("The Eiffel Tower was completed in 1889", { ...base, fetchJson: WIKI.eiffel });
  check("wiki: Eiffel is not overclaimed", eiffel.verdict, "unverified");
  check("wiki: quotes the closest sentence, without phonetics", /1887 to 1889/.test(eiffel.explanation) && !/\u0259/.test(eiffel.explanation), true);
  for (const [w, claim, want] of wikiClaims) check("wiki: " + claim, (await FC.checkClaim(claim, { ...base, fetchJson: WIKI[w] })).verdict, want);

  // Tricky claims from an independent reviewer: never call a true one wrong or a false one right.
  for (const line of fs.readFileSync(path.join(__dirname, "tricky-claims.txt"), "utf8").split("\n").filter(l => /^[TFN] \| /.test(l))) {
    const claim = line.slice(4), v = (await FC.checkClaim(claim, base)).verdict;
    if (line[0] === "N") { check("tricky: " + line, ["true", "false", "mixed"].includes(v), false); continue; }
    check("tricky: " + line, v === (line[0] === "T" ? "false" : "true") ? "WRONG RATING" : "safe", "safe");
  }
  // One stray word must cost the claim its rating.
  for (const t of TOPICS) for (const ex of t.examples) {
    check("example is rated: " + ex, ["true", "false", "mixed"].includes((await FC.checkClaim(ex, base)).verdict), true);
    for (const extra of ["except in Texas", "because of aliens"]) check("extra words, no rating: " + ex, (await FC.checkClaim(ex.replace(/\.$/, " " + extra), base)).verdict, "record");
    check("a question gets no rating: " + ex, (await FC.checkClaim("Is it so that " + ex.replace(/\.$/, "?"), base)).verdict, "record");
  }

  // Court news moves. If the tracker's status changes, court claims must stop being rated.
  const moved = JSON.parse(JSON.stringify(cases));
  moved.states[0].status_label = "Struck down"; moved.states[0].summary = "NEW HAWAII NEWS";
  let r = await FC.checkClaim("A judge struck down Hawaii's Act 11.", { ...base, cases: moved });
  check("status change stops the rating", r.verdict, "record");
  check("status change shows the new news", /NEW HAWAII NEWS/.test(r.explanation), true);
  const news = require("../voice.js").plan(r.label, r.explanation, require("../voice-lines.js"));
  check("new court news is not read from an old recording", news.complete, false);
  r = await FC.checkClaim("A judge struck down Hawaii's Act 11.", { ...base, cases: null });
  check("no tracker data, no rating", r.verdict, "record");
  r = await FC.checkClaim("A judge struck down Hawaii's Act 11.", { ...base, isoToday: "2027-01-20" });
  check("court news older than 14 days, no rating", r.verdict, "record");
  r = await FC.checkClaim("Hawaii's Act 11 is in effect now.", { ...base, isoToday: "2027-07-02" });
  check("the July 1, 2027 answer expires", r.verdict, "record");

  // Reading aloud. Every answer written by us must be fully recorded, so if you change an answer's words, this fails
  // until the new words are recorded. Only Wikipedia quotes and new court news may be left for the reader.
  const Voice = require("../voice.js"), LINES = require("../voice-lines.js");
  const voiced = r => Voice.plan(r.label, r.explanation, LINES);
  for (const id of Object.values(LINES)) check("recording exists: " + id, fs.existsSync(path.join(__dirname, "../voice", id + ".mp3")), true);
  check("every recording is used", fs.readdirSync(path.join(__dirname, "../voice")).length, new Set(Object.values(LINES)).size);
  const spoken = [...CLAIMS.map(c => c.text), ...TOPICS.flatMap(t => t.examples), ...fs.readFileSync(path.join(__dirname, "tricky-claims.txt"), "utf8").split("\n").filter(l => /^[TFN] \| /.test(l)).map(l => l.slice(4))];
  for (const c of spoken) for (const isoToday of [base.isoToday, "2027-01-20", "2027-07-02"]) {
    const a = await FC.checkClaim(c, { ...base, isoToday, fetchJson: WIKI.down });
    check("fully recorded (" + isoToday + "): " + c, voiced(a).complete, true);
  }
  const byFile = Object.fromEntries(Object.entries(LINES).map(([k, v]) => [v, k]));
  for (const c of CLAIMS) {
    const a = await FC.checkClaim(c.text, base), said = voiced(a).files.map(f => byFile[f]).join(" ");
    check("reads the words on the screen: " + c.text, said, (a.label + ". " + a.explanation).replace(/\(Court news checked [^)]+\)/g, "The date we last checked the court news is on the screen."));
  }
  const NOT_YET = LINES["Please read it on the screen."];
  const quoted = voiced(await FC.checkClaim("The Eiffel Tower was built from 1887 to 1889.", { ...base, fetchJson: WIKI.eiffel }));
  check("a Wikipedia quote is left for the reader", [quoted.complete, quoted.files[quoted.files.length - 1]].join(), "false," + NOT_YET);

  // Every tap-to-check claim must get a firm answer.
  for (const c of CLAIMS) { r = await FC.checkClaim(c.text, base); check("tap claim is rated: " + c.text, ["true", "false", "mixed"].includes(r.verdict), true); }
  // Wording rules for this site.
  const text = fs.readFileSync(path.join(__dirname, "../facts.js"), "utf8") + fs.readFileSync(path.join(__dirname, "../index.html"), "utf8");
  check("no long dashes in reader text", /[\u2013\u2014]/.test(text), false);
  check("no link to Edition 1", text.includes("B0HV36S81N"), false);
  check("never says states and Congress", /states and congress/i.test(text), false);

  console.log(`${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
