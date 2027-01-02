/*
 * Facts for the Fact Checker. Every source below was opened and read on December 25 or 31, 2026.
 *
 * Each topic has:
 *   match     patterns that show a claim is about this topic
 *   forms     whole-sentence patterns. A claim is rated only when one of these matches it from the
 *             first word to the last. checker.js first rewrites the claim in one plain spelling:
 *             lower case, no "a", "an" or "the", no 's, "can't" as "can not", "50-1" as "50 to 1",
 *             "$1.9B" as "1.9 billion", "U.S." as "us", "I-194" as "i 194".
 *   record    what the record says, shown when a claim is about the topic but is not rated
 *   examples  claims that do get a rating, offered as buttons
 *
 * Adding a form: keep it narrow, then run tests/run-tests.js. Never add a form that ends in a wildcard.
 *
 * Court status comes from ../data/cases.json. A form with "needsStatus" is used only while the
 * tracker shows that status and was checked in the last 14 days. After that, no rating.
 */
(function (root) {
  "use strict";

  var SRC = {
    cuFec: { title: "Federal Election Commission: Citizens United v. FEC", url: "https://www.fec.gov/legal-resources/court-cases/citizens-united-v-fec/", date: "Decided January 21, 2010" },
    cuCornell: { title: "Cornell Law School: Citizens United v. FEC, summary of the ruling", url: "https://www.law.cornell.edu/supct/html/08-205.ZS.html", date: "Decided January 21, 2010" },
    whoCanGive: { title: "Federal Election Commission: Who can and can't contribute to a campaign", url: "https://www.fec.gov/help-candidates-and-committees/candidate-taking-receipts/who-can-and-cant-contribute/", date: "Read December 31, 2026" },
    foreignNat: { title: "Federal Election Commission: Foreign nationals", url: "https://www.fec.gov/help-candidates-and-committees/foreign-nationals/", date: "Read December 31, 2026" },
    limits: { title: "Federal Election Commission: Contribution limits for 2025-2026", url: "https://www.fec.gov/updates/contribution-limits-for-2025-2026/", date: "Read December 31, 2026" },
    corpSupport: { title: "Federal Election Commission: Support by corporations and labor organizations", url: "https://www.fec.gov/help-candidates-and-committees/candidate-taking-receipts/support-corporations-labor-organizations/", date: "Read December 31, 2026" },
    superPacs: { title: "Federal Election Commission: Contributions to Super PACs", url: "https://www.fec.gov/help-candidates-and-committees/taking-receipts-pac/contributions-to-super-pacs-and-hybrid-pacs/", date: "Read December 31, 2026" },
    regSuper: { title: "Federal Election Commission: Registering as a Super PAC", url: "https://www.fec.gov/help-candidates-and-committees/filing-pac-reports/registering-super-pac/", date: "Read December 31, 2026" },
    speechNow: { title: "Federal Election Commission: SpeechNow.org v. FEC", url: "https://www.fec.gov/legal-resources/court-cases/speechnoworg-v-fec/", date: "Decided March 26, 2010" },
    brennan: { title: "Brennan Center for Justice: Dark Money Hit a Record High of $1.9 Billion in 2024 Federal Races", url: "https://www.brennancenter.org/our-work/research-reports/dark-money-hit-record-high-19-billion-2024-federal-races", date: "Published May 7, 2025" },
    clc: { title: "Campaign Legal Center: What Is Dark Money?", url: "https://campaignlegal.org/update/what-dark-money", date: "Published May 9, 2022" },
    hiAct: { title: "Hawaii Legislature: Act 11, Governor's message and full text", url: "https://data.capitol.hawaii.gov/sessions/session2026/Bills/GM1111_.PDF", date: "Signed May 14, 2026" },
    hiVotes: { title: "LegiScan: Hawaii Senate Bill 2471, votes and history", url: "https://legiscan.com/HI/bill/SB2471/2026", date: "Final votes May 8, 2026" },
    hiCourt: { title: "Aloha State Daily: State can't enforce corporate spending law against Grassroot, judge rules", url: "https://alohastatedaily.com/2026/12/18/state-cant-enforce-corporate-spending-law-against-grassroot-judge-rules/", date: "Published December 18, 2026" },
    mtVote: { title: "MultiState: Montana 2026 Initiative 194, certified results", url: "https://www.multistate.us/elections/ballot-measures/montana/2026-i-194-21227", date: "Read December 31, 2026" },
    mtHearing: { title: "Montana Free Press: Initiative 194 lawsuit hearing", url: "https://montanafreepress.org/2026/12/14/initiative-194-montana-plan-lawsuit-hearing/", date: "Published December 14, 2026" },
    mtHold: { title: "KTVH: Parties await judge's ruling on Montana political spending measure", url: "https://www.ktvh.com/news/montana-politics/parties-await-judges-ruling-on-montana-political-spending-measure", date: "Read December 31, 2026" },
    atp: { title: "Federal Election Commission: American Tradition Partnership v. Bullock", url: "https://www.fec.gov/legal-resources/court-cases/american-tradition-partnership-inc-v-bullock/", date: "Decided June 25, 2012" },
    dartmouth: { title: "Justia: Dartmouth College v. Woodward, Supreme Court opinion", url: "https://supreme.justia.com/cases/federal/us/17/518", date: "Decided February 1819" },
    usc: { title: "Cornell Law School: U.S. Code, Title 1, Section 1", url: "https://www.law.cornell.edu/uscode/text/1/1", date: "Read December 31, 2026" },
    tracker: { title: "This site's Montana and Hawaii court tracker, with links to each case", url: "../index.html#section-courts", date: "" }
  };


  // Small shared pieces for the patterns.
  var P = {
    CU: "citizens united(?: v (?:fec|federal election commission))?(?: (?:decision|ruling|case))?",
    SC: "(?:us )?supreme court",
    CORP: "(?:big )?(?:corporations|companies|businesses)(?: and unions)?",
    CU2: "(?:big )?corporations|unions|corporations and unions|unions and corporations",
    OWNSPEND: "spend (?:unlimited |as much )?(?:money )?(?:as they want )?(?:on|in) (?:us |our )?(?:elections|politics|election ads|political ads)",
    GIVE: "(?:legally )?(?:give|donate|contribute)(?: money)?(?: directly| straight)? to",
    GIVING: "(?:giving|donating|contributing)(?: money)?(?: directly| straight)? to",
    BAN: "(?:not allowed|not permitted|forbidden|prohibited|banned|barred)(?: to| from)",
    FOREIGN: "foreign (?:governments|nationals|countries)",
    ANYRACE: "(?:us |american |our |federal |political )*(?:campaigns|elections|candidates|politicians)(?: for (?:congress|president|us senate))?",
    FEDRACE: "(?:federal (?:candidates|campaigns)|candidates for (?:congress|president|us senate|federal office)|presidential (?:candidates|campaigns)|congressional (?:candidates|campaigns))",
    TAKE: "(?:legally )?(?:take|accept|raise|get|receive|collect)(?: in)?",
    ONEPARTY: "(?:republicans|democrats|republican party|democratic party|gop|left|right|one party|one side)",
    HELP: "(?:helps|benefits|supports|backs|favors|goes to|helped|benefited|supported|backed|favored|went to)",
    ACT: "(?:hawaii )?act 11|hawaii (?:new )?(?:law|ban) on corporate (?:election |political |campaign )?(?:spending|money)(?: in elections)?|hawaii (?:new )?corporate (?:election |political |campaign )?spending (?:law|ban)",
    I194: "(?:montana )?(?:i|initiative|ballot initiative) 194",
    JUDGE: "(?:federal |us )?(?:judge|court)",
    MANYBLOCK: "(?:for everyone|for everybody|for all corporations|for all companies|entirely|completely)"
  };
  // F("...") builds a pattern that must match the whole claim. {CU} and the like are filled in from P.
  function F(text) {
    return new RegExp("^(?:" + text.replace(/\{([A-Z][A-Z0-9]*)\}/g, function (_, k) { if (!P[k]) throw new Error("No piece " + k); return "(?:" + P[k] + ")"; }) + ")$");
  }
  function yes(patterns, say, more) { return make("true", patterns, "This matches the record. " + say, more); }
  function no(patterns, say, more) { return make("false", patterns, "This does not match the record. " + say, more); }
  function partly(patterns, say, more) { return make("mixed", patterns, say, more); }
  function make(verdict, patterns, say, more) {
    return [].concat(patterns).map(function (p) { return Object.assign({ re: F(p), verdict: verdict, say: say }, more || {}); });
  }
  // A form with a year, vote or amount in it. "judge" compares it and returns the verdict, or null for no rating.
  function judged(patterns, judge, more) { return [].concat(patterns).map(function (p) { return Object.assign({ re: F(p), judge: judge }, more || {}); }); }
  function rate(ok, say) { return ok ? { verdict: "true", say: "This matches the record. " + say } : { verdict: "false", say: "This does not match the record. " + say }; }
  function flat(list) { return [].concat.apply([], list); }

  var CU_SAY = "The U.S. Supreme Court decided Citizens United v. Federal Election Commission on January 21, 2010. The vote on corporate spending was 5 to 4.";
  var CU_LIMIT = "The Court ruled that the government may not ban independent political spending by corporations and unions. They still may not give money directly to federal candidates.";
  var CU_LAW = "Citizens United, decided in 2010, is still the law. We found no ruling or amendment that undoes it, as of December 31, 2026. Hawaii's and Montana's new laws are being argued in court right now because of it.";
  var FOREIGN_SAY = "Federal law bars foreign nationals from giving or spending money in federal, state or local candidate elections. People with green cards may give. State rules on ballot measures differ.";
  var CORP_FED = "Corporations and unions may not give their own money directly to federal candidates. They may spend on their own, or give to a Super PAC.";
  var SP_IND = "Super PACs may accept unlimited contributions from people, corporations and unions, as long as they spend the money independently of candidates. They may not take money from foreign nationals, federal contractors, national banks or federally chartered corporations.";
  var SP_DONORS = "Super PACs must disclose who gives to them. There is a gap: when a nonprofit gives the money, only the nonprofit's name is shown, so the people behind it can stay hidden.";
  var SP_GIVE = "The Federal Election Commission says a Super PAC may not use its money to give to federal candidates, directly or through coordinated ads. It may only spend on its own. That is why it may take unlimited money.";
  var SP_FOREIGN = "Super PACs may not accept money from foreign nationals.";
  var DM_LEGAL = "Dark money is mostly legal. Certain nonprofits can spend on elections without naming their donors.";
  var DM_BOTH = "Dark money backs both parties. In 2024 federal races, about $1.2 billion helped Democrats and about $664 million helped Republicans.";
  var ACT_SIGNED = "Governor Josh Green signed Act 11 on May 14, 2026.";
  var ACT_STARTS = "Act 11 is signed, but it is not set to start until July 1, 2027.";
  var ACT_VOTES = "The final votes on Act 11 were 24 to 0 in the Senate and 50 to 1 in the House.";
  var MT_VOTE = "Montana voters approved Initiative 194 in November 2026. About 65.6 percent voted yes and 34.4 percent voted no.";
  var HI = { needsStatus: "Partly blocked", status: true, sources: [SRC.hiCourt, SRC.tracker] };
  var MT = { needsStatus: "On hold", status: true, sources: [SRC.mtHold, SRC.mtHearing, SRC.tracker] };

  var TOPICS = [
    {
      id: "corporate-people",
      name: "Are corporations people?",
      match: [/\b(corporations?|companies)\b (are|is|count as|aren't|are not|as)\b.{0,12}\b(people|persons?|human)\b/],
      forms: partly(["(?:corporations|companies) (?:are|are legally|are not|count as) (?:people|persons)", "corporation is(?: not)?(?: legally)? person"],
        "It depends what you mean. Federal law says the word \"person\" includes corporations and other groups, unless the context shows otherwise. That is a legal shortcut, so a company can be sued or sign a contract. It does not mean a corporation is a human being."),
      record: "Federal law says the word \"person\" includes corporations, unless the context shows otherwise. That is a legal shortcut. It does not mean a corporation is a human being.",
      examples: ["Corporations are people."],
      sources: [SRC.usc]
    },
    {
      id: "montana-1912",
      name: "Montana's 1912 law",
      match: [/montana/, /1912|corrupt practices|american tradition|bullock|2012/],
      forms: judged([
        "{SC} (?:struck down|threw out|overturned) montana (?:1912|1912 corporate (?:election |political |campaign )?spending|corporate (?:election |political |campaign )?spending|corrupt practices) (?:ban|law|act) in (?<y>\\d{4})",
        "montana (?:1912|1912 corporate (?:election |political |campaign )?spending|corrupt practices) (?:ban|law|act) was (?:struck down|thrown out|overturned) by {SC} in (?<y>\\d{4})",
        "montana (?:1912|1912 corporate (?:election |political |campaign )?spending|corrupt practices) (?:ban|law|act) was (?:struck down|thrown out|overturned) in (?<yes>2012)"
      ], function (g) { return rate(!!g.yes || +g.y === 2012, "On June 25, 2012, the U.S. Supreme Court reversed the state court ruling that had upheld Montana's 1912 ban on corporate spending in candidate elections."); }),
      record: "Montana's 1912 law barred corporations from spending to support or oppose candidates and parties. On June 25, 2012, the U.S. Supreme Court reversed the state court ruling that had upheld it. Montana's new law, Initiative 194, takes a different route: it changes the powers the state gives corporations.",
      examples: ["The Supreme Court struck down Montana's corporate spending ban in 2012."],
      sources: [SRC.atp]
    },
    {
      id: "both-states",
      name: "Hawaii and Montana",
      match: [/hawaii/, /montana/],
      forms: yes(["(?:hawaii and montana|montana and hawaii) (?:have )?(?:both )?(?:passed|adopted|enacted|approved) (?:new )?(?:laws|measures) (?:to limit|limiting|against|restricting|to restrict|to ban|banning) corporate (?:money|spending|election spending|political spending|money in elections|money in politics|spending on elections|spending in elections)"],
        "Hawaii's lawmakers passed Act 11 in May 2026, and Montana's voters passed Initiative 194 in November 2026. Both limit corporate spending on elections.", { sources: [SRC.hiAct, SRC.mtVote, SRC.tracker] }),
      record: "Hawaii's lawmakers passed Act 11 in May 2026, and Montana's voters passed Initiative 194 in November 2026. Both limit corporate spending on elections, and both were being challenged in federal court on December 30, 2026. See the court tracker for the latest.",
      examples: ["Hawaii and Montana both passed laws to limit corporate election spending."],
      sources: [SRC.hiAct, SRC.mtVote, SRC.tracker]
    },
    {
      id: "hawaii-act-11",
      name: "Hawaii's Act 11",
      state: "HI",
      // Other states number their laws too, so a claim is rated only when it names Hawaii, its governor or Grassroot.
      needs: /\b(hawaii|green|grassroot)\b/,
      match: [/hawaii|act 11|act eleven/, /act 11|act eleven|sb ?2471|bill 2471|corporat|dark money|election spending|political spending|grassroot/],
      forms: flat([
        yes(["(?:hawaii )?(?:governor|governor josh green|governor green|josh green) signed {ACT}(?: into law)?(?: in (?:may )?2026| on may 14(?: 2026)?)?", "{ACT} was signed(?: into law)?(?: in (?:may )?2026| on may 14 2026)?(?: by (?:governor )?josh green)?"], ACT_SIGNED, { sources: [SRC.hiAct] }),
        judged(["(?:hawaii )?governor(?: josh green| green)? signed {ACT}(?: into law)? in (?<y>\\d{4})", "{ACT} was signed(?: into law)? in (?<y>\\d{4})"], function (g) { return +g.y === 2026 ? null : rate(false, ACT_SIGNED); }, { sources: [SRC.hiAct] }),
        no(["(?:hawaii )?governor(?: josh green| green)? (?:vetoed|did not sign|refused to sign) (?:{ACT}|corporate (?:election |political )?spending (?:bill|law))", "{ACT} was vetoed"], ACT_SIGNED, { sources: [SRC.hiAct] }),
        judged(["{ACT} (?:takes effect|goes into effect|starts|begins|will take effect|will start)(?: in| on)? (?:july )?(?:1 )?(?<y>\\d{4})"], function (g) { return rate(+g.y === 2027, "Act 11 is set to start on July 1, 2027."); }, { needsStatus: "Partly blocked", sources: [SRC.hiAct] }),
        no(["{ACT} is (?:already |now |currently )?in (?:effect|force)(?: now| already| today)?"], ACT_STARTS, { needsStatus: "Partly blocked", until: "2027-07-01", sources: [SRC.hiAct] }),
        yes(["{ACT} is not (?:yet )?in (?:effect|force)(?: yet)?", "{ACT} has not (?:started|taken effect) yet"], ACT_STARTS, { needsStatus: "Partly blocked", until: "2027-07-01", sources: [SRC.hiAct] }),
        judged(["{ACT} passed (?:hawaii |state )?(?<h>house|senate)(?: by| with)?(?: vote of)? (?<a>\\d+) to (?<b>\\d+)", "(?:hawaii |state )?(?<h>house|senate) passed {ACT}(?: by| with)?(?: vote of)? (?<a>\\d+) to (?<b>\\d+)"],
          function (g) {
            // The bill had earlier votes in each chamber (25 to 0, 48 to 2), so other lopsided counts are not called wrong.
            var right = g.h === "house" ? +g.a === 50 && +g.b === 1 : +g.a === 24 && +g.b === 0;
            return !right && +g.a > 3 * +g.b ? null : rate(right, ACT_VOTES);
          }, { sources: [SRC.hiVotes] }),
        yes(["{ACT} passed (?:hawaii |state )?senate unanimously", "(?:hawaii |state )?senate passed {ACT} unanimously"], ACT_VOTES, { sources: [SRC.hiVotes] }),
        no(["{ACT} passed (?:hawaii |state )?house unanimously", "(?:hawaii |state )?house passed {ACT} unanimously"], ACT_VOTES, { sources: [SRC.hiVotes] }),
        partly(["{ACT} passed unanimously", "{ACT} was unanimous", "hawaii (?:lawmakers|legislature) passed {ACT} unanimously"], "Part of this is right. The final Senate vote was unanimous, 24 to 0. The House had one no vote, 50 to 1.", { sources: [SRC.hiVotes] }),
        no(["(?:hawaii )?voters (?:passed|approved|voted for|adopted) {ACT}"], "Hawaii's lawmakers passed Act 11, not voters at the ballot box. " + ACT_VOTES + " The governor signed it on May 14, 2026.", { sources: [SRC.hiVotes, SRC.hiAct] }),
        yes(["hawaii (?:lawmakers|legislators|legislature) (?:passed|approved) {ACT}(?: in (?:may )?2026)?"], ACT_VOTES + " " + ACT_SIGNED, { sources: [SRC.hiVotes, SRC.hiAct] }),
        yes(["{JUDGE} (?:has )?blocked {ACT} (?:for|against) (?:only )?(?:one (?:nonprofit|group|organization)|grassroot institute(?: of hawaii)?)", "{ACT} is (?:partly|partially) blocked", "{ACT} is blocked for (?:only )?one (?:nonprofit|group|organization)"], "The early order covers one nonprofit.", HI),
        no(["{JUDGE} (?:has )?blocked {ACT} {MANYBLOCK}", "{ACT} (?:is|was|has been) blocked {MANYBLOCK}"], "The early order covers one nonprofit, not everyone.", HI),
        partly(["{JUDGE} (?:has )?blocked {ACT}", "{ACT} (?:is|was|has been) (?:blocked|on hold)(?: by {JUDGE})?"], "Part of this is right.", HI),
        no(["{JUDGE} (?:has )?(?:struck down|threw out|overturned) {ACT}", "{ACT} (?:was|has been) (?:struck down|thrown out|overturned)(?: by {JUDGE})?", "{SC} (?:has )?(?:struck down|threw out|overturned) {ACT}"], "No court has struck down Act 11.", HI),
        yes(["no (?:judge|court) (?:has )?struck down {ACT}", "{ACT} (?:was not|has not been) struck down"], "No court has struck down Act 11.", HI),
        partly(["{JUDGE} (?:has )?(?:ruled|declared|found) {ACT} (?:is |was )?unconstitutional", "{ACT} was (?:ruled|declared|found) unconstitutional"], "There is no final ruling.", HI),
        yes(["{ACT} is (?:being |now being |currently being )?challenged in (?:federal )?court"], "The case is in federal court.", HI)
      ]),
      record: "Governor Josh Green signed Hawaii's Act 11 (Senate Bill 2471) on May 14, 2026. It passed the Senate 24 to 0 and the House 50 to 1, and it is set to start on July 1, 2027. It stops corporations and similar groups, including nonprofits, from spending on state and local candidates, political parties and certified ballot questions. It does not cover races for Congress or president. Genuine news stories, commentary and editorials are exempt, but a judge said that likely would not protect one nonprofit's own election activities.",
      examples: ["A judge blocked Hawaii's Act 11.", "Hawaii's Act 11 is in effect now.", "Hawaii voters passed Act 11."],
      sources: [SRC.hiAct, SRC.hiVotes, SRC.tracker]
    },
    {
      id: "montana-i-194",
      name: "Montana's Initiative 194",
      state: "MT",
      match: [/montana|i-? ?194/, /i-? ?194|initiative|montana plan|corporat|dark money|ballot measure|montana's (new )?(law|plan)/],
      forms: flat([
        judged(["montana voters (?:approved|passed|adopted|voted for|said yes to) (?:{I194}|montana plan)(?: in (?:november )?(?<y>\\d{4}))?(?: with (?:about |nearly |almost |around )?(?<p>\\d+(?:\\.\\d+)?) percent(?: of vote| voting yes| yes)?)?",
                "{I194} passed(?: in (?:november )?(?<y>\\d{4}))?(?: with (?:about |nearly |almost |around )?(?<p>\\d+(?:\\.\\d+)?) percent(?: of vote| voting yes| yes)?)?"],
          function (g) {
            var off = g.p ? Math.abs(+g.p - 65.6) : 0;
            return off > 1 && off <= 4 ? null : rate((!g.y || +g.y === 2026) && off <= 1, MT_VOTE);
          }, { sources: [SRC.mtVote] }),
        no(["montana voters (?:rejected|voted down|turned down|defeated|voted against|voted no on) (?:{I194}|(?:plan|initiative|measure) to limit corporate (?:money|spending) (?:in|on) (?:elections|politics))", "{I194} (?:failed|was defeated|was rejected|lost)(?: at ballot box)?"], MT_VOTE, { sources: [SRC.mtVote] }),
        yes(["montana voters (?:approved|passed|voted for) (?:plan|initiative|measure) to limit corporate (?:money|spending) (?:in|on) (?:elections|politics)"], MT_VOTE, { sources: [SRC.mtVote] }),
        no(["montana voters (?:narrowly|barely) (?:approved|passed) {I194}", "{I194} (?:narrowly|barely) passed"], "It was not close. " + MT_VOTE, { sources: [SRC.mtVote] }),
        no(["(?:montana )?(?:governor|governor gianforte|governor of montana) signed {I194}(?: in 2026)?", "montana (?:legislature|lawmakers) (?:passed|approved) {I194}"], "Montana's voters passed Initiative 194 themselves in November 2026. It did not go through the governor or the Legislature.", { sources: [SRC.mtVote] }),
        partly(["{I194} (?:takes effect|goes into effect|starts|took effect|went into effect)(?: in| on)? (?:january )?(?:1 )?2027"], "January 1, 2027 is the date in the law, but there is more to know.", MT),
        partly(["{I194} is (?:now |already |currently )?(?:on hold|blocked|paused|in effect|in force)(?: now)?", "{JUDGE} (?:has )?blocked {I194}"], "It is more complicated. No judge has blocked it, but the state has agreed not to enforce it for now.", MT),
        no(["{JUDGE} (?:has )?(?:struck down|threw out|overturned) {I194}", "{I194} (?:was|has been) (?:struck down|thrown out|overturned)(?: by {JUDGE})?", "{JUDGE} (?:has )?(?:ruled|declared|found) {I194} (?:is |was )?unconstitutional"], "No court has ruled yet on whether Initiative 194 is constitutional.", MT),
        yes(["no (?:judge|court) (?:has )?struck down {I194}", "{I194} (?:was not|has not been) struck down"], "No court has ruled yet on whether Initiative 194 is constitutional.", MT),
        yes(["{I194} is (?:being |now being |currently being )?challenged in (?:federal )?court"], "The case is in federal court.", MT)
      ]),
      record: "Montana voters approved Initiative 194 in November 2026, with about 65.6 percent voting yes and 34.4 percent voting no. It aims to keep corporate money out of elections, and it is being challenged in federal court.",
      examples: ["Montana voters approved I-194.", "Montana's I-194 is on hold.", "A judge struck down Montana's I-194."],
      sources: [SRC.mtVote, SRC.mtHearing, SRC.tracker]
    },
    {
      id: "super-pacs",
      name: "Super PACs",
      match: [/super ?-?pac|speechnow/],
      forms: flat([
        partly(["{CU} (?:created|started|led to|gave us) super pacs", "super pacs were created by {CU}"], "Part of this is right. Citizens United opened the door in January 2010. The ruling that let groups take unlimited money for independent spending was SpeechNow.org v. FEC, from a federal appeals court two months later, on March 26, 2010.", { sources: [SRC.speechNow, SRC.cuFec] }),
        no(["super pacs can {TAKE} (?:unlimited )?(?:money|donations|contributions) from {FOREIGN}"], SP_FOREIGN, { sources: [SRC.superPacs] }),
        yes(["super pacs (?:can not|are {BAN}) {TAKE} (?:money|donations|contributions) from {FOREIGN}", "super pacs are (?:banned|barred|prohibited|forbidden) from (?:taking|accepting) (?:money|donations|contributions) from {FOREIGN}"], SP_FOREIGN, { sources: [SRC.superPacs] }),
        no(["super pacs are (?:illegal|against law|banned)"], "Super PACs have been legal since a federal appeals court ruling on March 26, 2010.", { sources: [SRC.speechNow, SRC.superPacs] }),
        yes(["super pacs are legal"], "Super PACs have been legal since a federal appeals court ruling on March 26, 2010.", { sources: [SRC.speechNow, SRC.superPacs] }),
        no(["super pacs can {GIVE} (?:federal |political )?(?:candidates|campaigns|politicians)"], SP_GIVE, { sources: [SRC.regSuper, SRC.superPacs] }),
        yes(["super pacs (?:can not|are {BAN}) {GIVE} (?:federal |political )?(?:candidates|campaigns|politicians)", "super pacs are (?:banned|barred|prohibited|forbidden) from {GIVING} (?:federal |political )?(?:candidates|campaigns|politicians)"], SP_GIVE, { sources: [SRC.regSuper, SRC.superPacs] }),
        yes(["super pacs (?:can|are allowed to) {TAKE} (?:unlimited|unlimited amounts of|any amount of|as much) (?:money|donations|contributions|cash)(?: from (?:people|individuals|billionaires|corporations|companies|unions|corporations and unions|people corporations and unions))?", "super pacs can (?:raise and )?spend unlimited money(?: on elections)?",
             "(?:corporations|unions|corporations and unions) can (?:give|donate|contribute)(?: money)? to super pacs",
             "(?:billionaires|corporations|unions|companies|corporations and unions) can (?:give|donate|contribute) unlimited money to super pacs"], SP_IND),
        no(["super pacs can not {TAKE} unlimited (?:money|donations|contributions)"], SP_IND),
        yes(["super pacs (?:have to|must) (?:disclose|report|name|reveal) (?:their )?donors", "super pacs (?:have to|must) say who (?:their donors are|gives to them)"], SP_DONORS, { sources: [SRC.clc] }),
        no(["super pacs do not have to (?:disclose|report|name|reveal) (?:their )?donors", "super pacs do not have to say who (?:their donors are|gives to them)"], SP_DONORS, { sources: [SRC.clc] })
      ]),
      record: "Super PACs may accept unlimited contributions from people, corporations and unions, but only for spending that is independent of candidates. They may not take money from foreign nationals, federal contractors, national banks or federally chartered corporations. They must disclose who gives to them, but when a nonprofit gives, only its name is shown. The ruling behind them, SpeechNow.org v. FEC, came on March 26, 2010.",
      examples: ["Super PACs can take unlimited money.", "Super PACs can give money to candidates.", "Super PACs have to disclose their donors."],
      sources: [SRC.superPacs, SRC.speechNow]
    },
    {
      id: "dark-money",
      name: "Dark money",
      match: [/dark money/],
      forms: flat([
        no(["dark money is (?:illegal|against law|crime|not legal)"], DM_LEGAL),
        yes(["dark money is (?:mostly |usually )?legal", "dark money is not (?:illegal|against law)"], DM_LEGAL),
        no(["dark money only {HELP} {ONEPARTY}", "only {ONEPARTY} (?:use|uses|take|takes|benefit from|benefits from|get|gets) dark money", "all dark money {HELP} {ONEPARTY}"], DM_BOTH),
        yes(["dark money {HELP} both (?:parties|sides|democrats and republicans|republicans and democrats)", "both (?:parties|sides) (?:use|benefit from|take|get help from) dark money"], DM_BOTH),
        yes(["in 2024 (?:more )?dark money helped democrats more than republicans", "(?:in 2024 )?more dark money (?:helped|went to|backed|supported) democrats than republicans in 2024", "in 2024 more dark money (?:helped|went to|backed|supported) democrats than republicans", "dark money helped democrats more than republicans in 2024"], DM_BOTH),
        no(["in 2024 dark money helped republicans more than democrats", "more dark money (?:helped|went to|backed|supported) republicans than democrats in 2024", "in 2024 more dark money (?:helped|went to|backed|supported) republicans than democrats", "dark money helped republicans more than democrats in 2024"], DM_BOTH),
        no(["dark money(?: groups)? (?:must|have to|has to) (?:disclose|name|reveal|report) (?:their |its )?donors"], "Dark money groups are the ones that do not have to name their donors."),
        yes(["dark money(?: groups)? (?:do not|does not) have to (?:disclose|name|reveal|report) (?:their |its )?donors", "dark money is (?:money|spending|political spending|election spending|political money) from (?:secret|hidden|undisclosed|anonymous|unnamed) (?:donors|sources)", "dark money comes from (?:secret|hidden|undisclosed|anonymous|unnamed) (?:donors|sources)"], "Dark money is election spending by groups that do not have to say who gave them the money."),
        judged(["dark money(?: spending)? (?:hit|reached|was|totaled|set)(?: record)?(?: high)?(?: of)?(?: about| nearly| almost| around)? (?<n>\\d+(?:\\.\\d+)?) billion in (?<y>2024|2020)(?: federal)?(?: races| elections| election)?",
                "in (?<y>2024|2020) dark money(?: spending)? (?:hit|reached|was|totaled)(?: record)?(?: high)?(?: of)?(?: about| nearly| almost| around)? (?<n>\\d+(?:\\.\\d+)?) billion"], function (g) {
          // Brennan says "more than $1.9 billion", so $2 billion is close enough. Low or in-between numbers get no rating.
          var n = +g.n, right = g.y === "2024" ? n >= 1.85 && n <= 2 : n >= 0.95 && n <= 1.05;
          var say = "The Brennan Center for Justice found more than $1.9 billion in dark money in 2024 federal races, a record, up from $1 billion in 2020.";
          return right ? rate(true, say) : n >= (g.y === "2024" ? 2.5 : 1.5) ? rate(false, say) : null;
        }),
        yes(["dark money (?:nearly|almost|about) doubled (?:from 2020 to 2024|between 2020 and 2024|in 2024)"], "It went from $1 billion in 2020 to more than $1.9 billion in 2024 federal races, the Brennan Center for Justice found."),
        partly(["republicans (?:get|use|benefit from) more dark money than democrats", "democrats (?:get|use|benefit from) more dark money than republicans", "(?:more )?dark money (?:helps|favors|benefits) (?:republicans|democrats) more(?: than (?:republicans|democrats))?"], "It depends on the year. The Brennan Center for Justice found that dark money typically favored Republicans before 2018, and has favored Democrats since. " + DM_BOTH),
        judged(["dark money(?: groups)? (?:have |has )?(?:spent|totaled|adds up to)(?: at least| about| more than| over)? (?<n>\\d+(?:\\.\\d+)?) billion since (?:{CU}|2010)"], function (g) {
          return Math.abs(+g.n - 4.3) <= 0.2 ? rate(true, "The Brennan Center for Justice counted at least $4.3 billion in dark money since Citizens United in 2010.") : null;
        })
      ]),
      record: "Dark money is election spending by groups that do not have to say who gave them the money. The Brennan Center for Justice found a record of about $1.9 billion in 2024 federal races, up from about $1 billion in 2020. About $1.2 billion of it helped Democrats and about $664 million helped Republicans. It adds up to at least $4.3 billion since Citizens United in 2010.",
      examples: ["Dark money only helps one party.", "Dark money is illegal.", "Dark money hit a record $1.9 billion in 2024."],
      sources: [SRC.brennan]
    },
    {
      id: "citizens-united",
      name: "Citizens United",
      match: [/citizens united|supreme court.*\bcorporat|\bcorporat.*supreme court/],
      forms: flat([
        judged(["{CU} was (?:decided|ruled|handed down) in (?:january )?(?<y>\\d{4})", "{SC} decided {CU} in (?:january )?(?<y>\\d{4})", "{CU} was (?<y>\\d{4}) (?:decision|ruling|case)", "{CU} happened in (?<y>\\d{4})"], function (g) { return rate(+g.y === 2010, CU_SAY); }),
        yes(["{CU} was decided on january 21 2010", "{SC} decided {CU} on january 21 2010"], CU_SAY),
        judged(["{CU} was(?: decided)?(?: by)? (?<a>\\d+) to (?<b>\\d+)(?: vote| decision| ruling)?(?: in (?<y>\\d{4}))?", "{CU} was decided by vote of (?<a>\\d+) to (?<b>\\d+)", "{SC} (?:decided|ruled on) {CU}(?: by)? (?<a>\\d+) to (?<b>\\d+)(?: vote)?"], function (g) {
          var vote = +g.a === 5 && +g.b === 4, year = !g.y || +g.y === 2010;
          return vote !== year && g.y ? { verdict: "mixed", say: "Part of this is right and part is not. " + CU_SAY } : rate(vote && year, CU_SAY);
        }),
        no(["{CU} was unanimous(?: decision| ruling)?"], CU_SAY),
        yes(["{CU} is (?:still law|(?:still )?(?:law of land|in effect|in force))(?: today| now)?"], CU_LAW, { until: "2027-07-01" }),
        no(["{CU} is (?:no longer (?:law|law of land|in effect|in force)|not (?:still )?(?:law of land|in effect|in force))(?: any more| anymore)?"], CU_LAW, { until: "2027-07-01" }),
        no(["{CU} (?:was|has been|got) (?:overturned|reversed|repealed|struck down|undone|canceled)(?: by (?:{SC}|congress))?(?: in \\d{4})?", "(?:{SC}|congress) (?:has )?(?:overturned|reversed|repealed|undid) {CU}(?: in \\d{4})?"], CU_LAW, { until: "2027-07-01" }),
        yes(["{CU} (?:was not|has not been|was never|has never been) (?:overturned|reversed|repealed|struck down)(?: yet)?"], CU_LAW, { until: "2027-07-01" }),
        yes(["{CU} (?:let|lets|allows|allowed) {CORP} (?:to )?{OWNSPEND}", "{SC} ruled (?:in 2010 |5 to 4 |5 to 4 in 2010 |in 2010 5 to 4 )?(?:that )?{CORP} (?:can|may) {OWNSPEND}"], CU_LIMIT),
        no(["{CU} (?:banned|stopped|barred|prohibited|prevents|stops|bans) {CORP}(?: from)? spending(?: money)? (?:on|in) (?:elections|politics)"], CU_LIMIT),
        no(["{CU} (?:let|lets|allows|allowed) {CORP} (?:to )?{GIVE} (?:federal |political )?(?:candidates|campaigns|politicians)"], "Citizens United let corporations spend on their own, apart from candidates. It did not change the ban on corporations giving money directly to federal candidates."),
        yes(["{CU} (?:did|does) not (?:let|allow) {CORP} (?:to )?{GIVE} (?:federal |political )?(?:candidates|campaigns|politicians)"], "Citizens United let corporations spend on their own, apart from candidates. It did not change the ban on corporations giving money directly to federal candidates."),
        no(["{CU} (?:let|lets|allows|allowed) {FOREIGN} (?:to )?(?:spend(?: money)? (?:on|in)|{GIVE}) (?:our |us )?(?:elections|campaigns|candidates)"], FOREIGN_SAY, { sources: [SRC.whoCanGive] }),
        yes(["{CU} (?:overturned|overruled|reversed) austin(?: v michigan(?: state)? chamber of commerce)?"], "Citizens United overruled an earlier case, Austin v. Michigan Chamber of Commerce.", { sources: [SRC.cuCornell] }),
        partly(["{CU} (?:created|legalized|allows|allowed) (?:dark|secret) money", "{CU} (?:let|lets|allows|allowed) donors (?:to )?(?:stay|be|remain) (?:secret|hidden|anonymous)"], "It is more complicated. The Court upheld the rules that make groups report and label their election spending. The secrecy comes from a gap: some nonprofits can spend on elections without naming their donors.", { sources: [SRC.cuCornell, SRC.brennan] })
      ]),
      record: "The U.S. Supreme Court decided Citizens United v. Federal Election Commission on January 21, 2010, by a 5 to 4 vote. It ruled that the government may not ban independent political spending by corporations and unions. They still may not give money directly to federal candidates.",
      examples: ["Citizens United lets corporations give money directly to candidates.", "Citizens United was overturned.", "Citizens United let corporations spend unlimited money on elections."],
      sources: [SRC.cuCornell, SRC.cuFec]
    },
    {
      id: "who-can-give",
      name: "Who can give to campaigns",
      match: [/\b(giv(e|es|ing)|gave|donat\w*|contribut\w*|spend\w*|fund\w*|money|limits?)\b/, /\b(foreign\w*|contractors?|corporat\w*|compan(y|ies)|unions?|billionaires?|green cards?|limits?|unlimited|people)\b/, /\b(candidates?|campaigns?|elections?|politicians?|congress|senators?|president\w*)\b/],
      forms: flat([
        no(["{FOREIGN} (?:can|may|are allowed to) {GIVE} {ANYRACE}", "{FOREIGN} (?:can|may|are allowed to) spend(?: money)? (?:on|in) (?:us|our|american) elections", "it is legal for {FOREIGN} to {GIVE} {ANYRACE}"], FOREIGN_SAY, { sources: [SRC.whoCanGive, SRC.foreignNat] }),
        yes(["{FOREIGN} (?:can not|may not|are {BAN}) {GIVE} {ANYRACE}", "{FOREIGN} are (?:banned|barred|prohibited|forbidden) from {GIVING} {ANYRACE}", "it is (?:illegal|against law) for {FOREIGN} to {GIVE} {ANYRACE}", "{FOREIGN} can not spend(?: money)? (?:on|in) (?:us|our|american) elections"], FOREIGN_SAY, { sources: [SRC.whoCanGive] }),
        yes(["(?:people with green cards|green card holders|(?:lawful )?permanent residents) (?:can|may) {GIVE} {ANYRACE}"], "The federal ban on foreign money does not apply to people with green cards.", { sources: [SRC.foreignNat] }),
        no(["(?:billionaires|people|anyone|rich people|you) can (?:give|donate|contribute) (?:unlimited money|unlimited amounts|any amount|as much as they want|as much as you want|as much money as they want) to federal (?:candidates|campaigns)", "there is no limit on (?:how much )?(?:you|people|billionaires|anyone) can (?:give|donate|contribute) to federal (?:candidates?|campaigns?)"], "Federal law limits what one person may give to a federal candidate. For 2025 and 2026 the limit was $3,500 for each election. The number is adjusted every two years. There is no limit on giving to a Super PAC.", { sources: [SRC.limits, SRC.superPacs] }),
        no(["federal(?: government)? contractors can {GIVE} {FEDRACE}"], "Federal campaigns may not accept money from federal government contractors.", { sources: [SRC.whoCanGive] }),
        yes(["federal(?: government)? contractors (?:can not|are {BAN}) {GIVE} {FEDRACE}", "it is illegal for federal contractors to {GIVE} {FEDRACE}"], "Federal campaigns may not accept money from federal government contractors.", { sources: [SRC.whoCanGive] }),
        no(["(?:{CU2}) (?:can|may|are allowed to) (?:directly )?{GIVE} {FEDRACE}"], CORP_FED),
        yes(["(?:{CU2}) (?:can not|may not|are {BAN}) (?:directly )?{GIVE} {FEDRACE}", "(?:{CU2}) are (?:banned|barred|prohibited|forbidden) from (?:directly )?{GIVING} {FEDRACE}", "it is illegal for (?:{CU2}) to {GIVE} {FEDRACE}"], CORP_FED),
        partly(["(?:{CORP}|unions) (?:can|can not|may|may not) (?:directly )?{GIVE} (?:political )?(?:candidates|campaigns|politicians)"], "It depends on the race. Corporations and unions may not give their own money directly to federal candidates, such as for Congress or president. For state and local races, each state sets its own rules.")
      ]),
      record: "Corporations, unions, federal contractors and foreign nationals may not give money directly to federal candidates. People with green cards may give. One person may give a federal candidate up to a set limit, which was $3,500 for each election in 2025 and 2026. Corporations and unions may spend on their own, set up a PAC that collects from people, or give to a Super PAC. For state and local races, each state sets its own rules for corporations and unions.",
      examples: ["Foreign governments can donate to U.S. campaigns.", "Corporations can donate to political candidates.", "Corporations can give money to federal candidates."],
      sources: [SRC.whoCanGive, SRC.corpSupport, SRC.foreignNat, SRC.limits]
    },
    {
      id: "corporate-charters",
      name: "Where corporations get their powers",
      match: [/\bcorporations?\b/, /\b(created|charter\w*|artificial|powers?|dartmouth)\b/],
      forms: yes(["corporations are (?:created|chartered) by (?:states|state law|state)", "corporations get their powers from (?:states|state law|their charters)", "{SC} (?:called|said) corporation (?:is )?artificial being"],
        "Most corporate charters come from states. In Dartmouth College v. Woodward (1819), the Supreme Court called a corporation \"an artificial being\" that has only the powers its charter gives it. How far a state can go in limiting those powers is what the Hawaii and Montana cases are about."),
      record: "In Dartmouth College v. Woodward (1819), the Supreme Court called a corporation \"an artificial being\" that has only the powers its charter gives it, or that go along with them. The Court also ruled that a state could not rewrite the college's charter on its own. Most charters come from states today. How far a state can go in limiting those powers is what the Hawaii and Montana cases are about.",
      examples: ["Corporations are created by state law."],
      sources: [SRC.dartmouth]
    }
  ];

  // Tap-to-check claims, in the order shown. The id is used in links: ?try=foreign
  var CLAIMS = [
    { id: "direct", text: "Citizens United lets corporations give money directly to candidates." },
    { id: "one-party", text: "Dark money only helps one party." },
    { id: "blocked", text: "A judge blocked Hawaii's Act 11." },
    { id: "montana", text: "Montana voters rejected the plan to limit corporate money in elections." },
    { id: "illegal", text: "Dark money is illegal." },
    { id: "super-pacs", text: "Super PACs can take unlimited money." },
    { id: "foreign", text: "Foreign governments can donate to U.S. campaigns." },
    { id: "people", text: "Corporations are people." },
    { id: "record", text: "Dark money hit a record $1.9 billion in 2024." }
  ];

  var api = { TOPICS: TOPICS, CLAIMS: CLAIMS };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.FACTS = api;
})(typeof window !== "undefined" ? window : this);
