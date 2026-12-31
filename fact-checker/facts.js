/*
 * Facts for the Fact Checker. Every source below was opened and read on December 25 or 31, 2026.
 *
 * Each topic has:
 *   match   word groups; a claim belongs to the topic when every group has a hit
 *   rules   whole-claim answers, tried in order ("all" must match, "none" must not)
 *   years, votes, amounts, percents   numbers to compare
 *   known   extra words that are fine to see in a claim about this topic
 *   record  what the record says, in plain words
 *
 * Court status comes from ../data/cases.json. A rule with "needsStatus" is used only while the
 * tracker still shows that status. When the tracker changes, the checker stops rating those
 * claims and shows the tracker's new summary until someone updates the rule.
 */
(function (root) {
  "use strict";

  var SRC = {
    cuFec: { title: "Federal Election Commission: Citizens United v. FEC", url: "https://www.fec.gov/legal-resources/court-cases/citizens-united-v-fec/", date: "Decided January 21, 2010" },
    cuCornell: { title: "Cornell Law School: Citizens United v. FEC, summary of the ruling", url: "https://www.law.cornell.edu/supct/html/08-205.ZS.html", date: "Decided January 21, 2010" },
    whoCanGive: { title: "Federal Election Commission: Who can and can't contribute to a campaign", url: "https://www.fec.gov/help-candidates-and-committees/candidate-taking-receipts/who-can-and-cant-contribute/", date: "Read December 31, 2026" },
    corpSupport: { title: "Federal Election Commission: Support by corporations and labor organizations", url: "https://www.fec.gov/help-candidates-and-committees/candidate-taking-receipts/support-corporations-labor-organizations/", date: "Read December 31, 2026" },
    superPacs: { title: "Federal Election Commission: Contributions to Super PACs", url: "https://www.fec.gov/help-candidates-and-committees/taking-receipts-pac/contributions-to-super-pacs-and-hybrid-pacs/", date: "Read December 31, 2026" },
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

  var CORP = /\b(corporation|corporations|corporate|company|companies|business|businesses|compan(y|ies)'s)\b/;
  var GIVE = /\b(give|gives|giving|gave|donate|donates|donated|donating|donation|donations|contribute|contributes|contributed|contributing|contribution|contributions)\b/;
  var CANDIDATE = /\b(candidate|candidates|campaign|campaigns|politician|politicians|congressman|congresswoman|senator|senators|president|presidential)\b/;
  var FEDERAL = /\b(federal|federally|congress|congressional|congressman|congresswoman|u\.?s\.? (senate|house)|senate candidate|senator|president|presidential|citizens united)\b/;
  var OVERTURNED = /\b(overturned|reversed|repealed|struck down|thrown out|no longer|undone|gone|cancell?ed|void)\b/;
  var STRUCK = /\b(struck down|strikes down|overturned|overturns|thrown out|threw out|voided|killed|invalidated)\b/;
  var UNCONST = [/\bunconstitutional\b/, /\b(judge|court|courts|ruled|declared|found|held)\b/];
  var BLOCKED = /\b(block|blocked|blocks|blocking|on hold|halted|paused|stopped|frozen|injunction|suspended)\b/;
  var IN_EFFECT = /\b(in effect|in force|being enforced|is enforced|already (applies|started|law)|now (applies|bans|stops)|is now (the )?law|currently)\b/;

  var TOPICS = [
    {
      id: "corporate-people",
      name: "Are corporations people?",
      match: [["corporations are people", "corporation is a person", "corporations are persons", "corporations are not people", "corporations aren't people", "companies are people", "corporations people"]],
      rules: [
        { all: [/./], verdict: "mixed", negated: "mixed",
          say: "It depends what you mean. Federal law says the word \"person\" includes corporations and other groups, unless the context shows otherwise. That is a legal shortcut, so a company can be sued or sign a contract. It does not mean a corporation is a human being.", sources: [SRC.usc] }
      ],
      record: "Federal law says the word \"person\" includes corporations, unless the context shows otherwise.",
      sources: [SRC.usc]
    },
    {
      id: "montana-1912",
      name: "Montana's 1912 law",
      match: [["montana"], ["1912", "corrupt practices", "american tradition", "bullock", "2012"]],
      years: [
        { value: 2012, cue: /struck|reversed|overturned|ruled|decided|threw|decision/, text: "the Supreme Court ruled on June 25, 2012" },
        { value: 1912, cue: /since|passed|adopted|enacted|dates|dated/, text: "Montana's older law dated from 1912" }
      ],
      known: "supreme court struck down reversed overturned montana montana's law old older state ban banned corporate corporations political spending election elections contributions american tradition partnership bullock corrupt practices act since u.s us",
      record: "Montana banned corporate political spending from 1912 until June 25, 2012, when the U.S. Supreme Court reversed the state court ruling that had upheld the ban. Montana's new law, Initiative 194, takes a different route: it changes the powers the state gives corporations.",
      sources: [SRC.atp]
    },
    {
      id: "both-states",
      name: "Hawaii and Montana",
      match: [["hawaii", "hawai'i"], ["montana"]],
      rules: [
        { all: [/\b(pass|passed|passes|approved|adopted|enacted|have|made|voted)\b/, /\b(corporat\w*|dark money|act 11|i-?194|election)\b/], none: [STRUCK, BLOCKED, /\b(reject\w*|fail\w*|lost|defeat\w*|repeal\w*|first|only)\b|\d{4}/], verdict: "true",
          say: "This matches the record. Hawaii's lawmakers passed Act 11 in May 2026, and Montana's voters passed Initiative 194 in November 2026. Both limit corporate spending on elections, and both are being challenged in federal court.",
          sources: [SRC.hiAct, SRC.mtVote] }
      ],
      record: "Hawaii's lawmakers passed Act 11 in May 2026, and Montana's voters passed Initiative 194 in November 2026. Both are being challenged in federal court.",
      sources: [SRC.hiAct, SRC.mtVote, SRC.tracker]
    },
    {
      id: "hawaii-act-11",
      name: "Hawaii's Act 11",
      state: "HI",
      match: [["hawaii", "hawai'i", "act 11", "act eleven"], ["act 11", "act eleven", "sb 2471", "sb2471", "bill 2471", "corporat", "dark money", "election spending", "political spending", "grassroot"]],
      rules: [
        { all: [/\bvetoed\b|\brepealed\b|\brejected\b|\bfailed\b|\bdefeated\b/], verdict: "false", negated: "unverified",
          say: "This does not match the record. Governor Josh Green signed Act 11 into law on May 14, 2026, and it is set to start on July 1, 2027.", sources: [SRC.hiAct] },
        { all: UNCONST, needsStatus: "Partly blocked", verdict: "mixed", negated: "mixed",
          say: "There is no final ruling.", status: true, sources: [SRC.hiCourt, SRC.tracker] },
        { all: [BLOCKED, /\b(everyone|everybody|all (groups|corporations|companies)|entirely|completely|the (whole|entire))\b/], needsStatus: "Partly blocked", verdict: "false", negated: "true",
          say: "The early order covers one nonprofit, not everyone.", sayNegated: "This matches the record. The early order covers one nonprofit, not everyone.", status: true, sources: [SRC.hiCourt, SRC.tracker] },
        { all: [/\bvoters\b/, /\b(passed|approved|voted|adopted)\b/], none: [/\bmontana\b/], verdict: "false",
          say: "This does not match the record. Hawaii's lawmakers passed Act 11, not voters at the ballot box. The final votes were 24 to 0 in the Senate and 50 to 1 in the House, and the governor signed it on May 14, 2026.", sources: [SRC.hiVotes, SRC.hiAct] },
        { all: [BLOCKED, /\b(part|partly|partially|grassroot|one (nonprofit|group|organization))\b/], needsStatus: "Partly blocked", verdict: "true", negated: "false",
          say: "This matches the record.", status: true, sources: [SRC.hiCourt, SRC.tracker] },
        { all: [STRUCK], needsStatus: "Partly blocked", verdict: "false", negated: "true",
          say: "No court has struck down Act 11.", sayNegated: "This matches the record. No court has struck down Act 11.", status: true, sources: [SRC.hiCourt, SRC.tracker] },
        { all: [BLOCKED], none: [/\b(corporations?|companies|dark money) (from )?(being )?(blocked|stopped)\b|\b(blocks?|blocking|stopped|stops) (corporat|compan|dark)/], needsStatus: "Partly blocked", verdict: "mixed", negated: "mixed",
          say: "Part of this is right.", status: true, sources: [SRC.hiCourt, SRC.tracker] },
        { all: [IN_EFFECT], none: [/\d{4}/], needsStatus: "Partly blocked", verdict: "false", negated: "true", until: "2027-07-01",
          say: "This is not right yet. Act 11 is signed, but it does not start until July 1, 2027.", sayNegated: "This matches the record. Act 11 is signed, but it does not start until July 1, 2027.", sources: [SRC.hiAct] },
        { all: [/\b(vote|votes|voted|passed|unanimous\w*)\b/, /\bunanimous/], verdict: "mixed",
          say: "Part of this is right. The final Senate vote was unanimous, 24 to 0. The House had one no vote, 50 to 1.", sources: [SRC.hiVotes] },
        { all: [/\b(governor|green|josh)\b/, /\bsigned\b/], none: [/\d{4}/], verdict: "true",
          say: "This matches the record. Governor Josh Green signed Act 11 on May 14, 2026.", sources: [SRC.hiAct] }
      ],
      years: [
        { value: 2026, cue: /sign|signed|enacted|passed|passes|pass|approved|adopted|became|law/, text: "it was signed on May 14, 2026" },
        { value: 2027, cue: /effect|effective|start|starts|started|begin|begins|kick|kicks|apply|applies|force/, text: "it is set to take effect on July 1, 2027" }
      ],
      votes: [
        { value: "50-1", cue: /house|representatives/, text: "the final House vote was 50 to 1" },
        { value: "24-0", cue: /senate/, text: "the final Senate vote was 24 to 0" }
      ],
      known: "hawaii hawaii's hawai'i governor josh green act law bill sb senate house vote final signed passed takes take effect effective starts start begin begins july may enacted approved adopted became corporate corporations election elections spending political artificial person persons state legislature lawmakers limits limiting stop stops ban bans banning",
      record: "Governor Josh Green signed Hawaii's Act 11 (Senate Bill 2471) on May 14, 2026. It passed the Senate 24 to 0 and the House 50 to 1, and it is set to take effect on July 1, 2027. It stops corporations and similar entities from spending on elections and ballot issues in Hawaii.",
      sources: [SRC.hiAct, SRC.hiVotes]
    },
    {
      id: "montana-i-194",
      name: "Montana's Initiative 194",
      state: "MT",
      also: [/\bmontana's (new )?(law|plan)\b/],
      match: [["montana", "i-194", "i 194", "i194"], ["i-194", "i 194", "i194", "initiative 194", "montana plan", "corporat", "dark money", "ballot measure", "initiative"]],
      rules: [
        { all: [/\b(rejected|voted down|defeated|failed|turned down|lost|did not pass|didn't pass|never passed)\b/], verdict: "false", negated: "unverified",
          say: "This does not match the record. Montana voters approved Initiative 194 in November 2026, with 65.6 percent voting yes.", sources: [SRC.mtVote] },
        { all: UNCONST, needsStatus: "On hold", verdict: "false", negated: "true",
          say: "No court has ruled on Initiative 194 yet.", sayNegated: "This matches the record. No court has ruled on Initiative 194 yet.", status: true, sources: [SRC.mtHearing, SRC.tracker] },
        { all: [/\b(governor|gianforte|legislature|lawmakers)\b/, /\b(signed|passed|approved|enacted)\b/], verdict: "false",
          say: "This does not match the record. Montana's voters passed Initiative 194 themselves in November 2026. It did not go through the governor or the Legislature.", sources: [SRC.mtVote] },
        { all: [STRUCK], needsStatus: "On hold", verdict: "false", negated: "true",
          say: "No court has ruled on Initiative 194 yet.", sayNegated: "This matches the record. No court has ruled on Initiative 194 yet.", status: true, sources: [SRC.mtHearing, SRC.tracker] },
        { all: [/\b(takes?|took|goes|went) (into )?effect\b|\beffective\b|\bstarts\b/, /\bjan(uary)?\b.*\b2027\b|\b2027\b/], none: [/\b(feb|mar|apr|may|june|july|aug|sep|oct|nov|dec)\w*\b/], needsStatus: "On hold", verdict: "true", negated: "unverified",
          say: "This matches the date in the law, but there is more to know.", status: true, sources: [SRC.mtHold, SRC.tracker] },
        { all: [BLOCKED], none: [/\b(blocks?|blocking|stops?|stopping) (corporat|compan|dark)/], needsStatus: "On hold", verdict: "mixed", negated: "mixed",
          say: "Part of this is right. No judge has blocked it, but the state has agreed not to enforce it for now.", status: true, sources: [SRC.mtHold, SRC.tracker] },
        { all: [IN_EFFECT], none: [/\d{4}/], needsStatus: "On hold", verdict: "mixed", negated: "mixed",
          say: "Part of this is right.", status: true, sources: [SRC.mtHold, SRC.tracker] },
        { all: [/\b(voters|voted|vote|people)\b/, /\b(approved|passed|adopted|yes|won|supported|approve|pass)\b/], none: [/\d/, /\b(narrowly|barely|unanimous\w*)\b/], verdict: "true",
          say: "This matches the record. Montana voters approved Initiative 194 in November 2026, with 65.6 percent voting yes.", sources: [SRC.mtVote] },
        { all: [/\b(narrowly|barely)\b/, /\b(approved|passed|won)\b/], verdict: "false",
          say: "It was not close. Montana voters approved Initiative 194 with 65.6 percent voting yes, almost two to one.", sources: [SRC.mtVote] }
      ],
      years: [
        { value: 2026, cue: /approved|passed|voted|voters|vote|election|adopted|won/, text: "voters approved it in November 2026" },
        { value: 2027, cue: /effect|effective|starts|start|begins/, text: "it was written to take effect on January 1, 2027" }
      ],
      percents: [
        { value: 65.6, not: /\b(no|against|opposed|oppose|rejected)\b/, text: "65.6 percent voted yes" },
        { value: 34.4, when: /\b(no|against|opposed|oppose)\b/, text: "34.4 percent voted no" }
      ],
      known: "montana montana's montanans voters voter voted vote votes approved passed yes no against won initiative i-194 i194 plan ballot measure election elections november corporate corporations spending political law takes take effect state almost nearly about over around more than percent",
      record: "Montana voters approved Initiative 194 in November 2026, with 65.6 percent voting yes and 34.4 percent voting no. It aims to keep corporate money out of elections, and it is being challenged in federal court.",
      sources: [SRC.mtVote, SRC.mtHearing, SRC.tracker]
    },
    {
      id: "super-pacs",
      name: "Super PACs",
      match: [["super pac", "superpac", "super-pac", "speechnow"]],
      rules: [
        { all: [/\b(created|creates|started|invented|led to|gave (us|rise)|made)\b/, /\bcitizens united\b/], verdict: "mixed",
          say: "Part of this is right. Citizens United opened the door in January 2010. The ruling that let groups take unlimited money for independent spending was SpeechNow.org v. FEC, from a federal appeals court two months later, on March 26, 2010.", sources: [SRC.speechNow, SRC.cuFec] },
        { all: [/\bforeign\b/], none: [/subsidiar|foreign-owned|foreign owned/], verdict: "false", negated: "true",
          say: "This does not match the rules. Super PACs may not accept money from foreign nationals.", sayNegated: "This matches the rules. Super PACs may not accept money from foreign nationals.", sources: [SRC.superPacs] },
        { all: [/\bsuper ?-?pacs? (are|is) (illegal|against the law|banned)\b/], verdict: "false",
          say: "This does not match the record. Super PACs have been legal since a federal appeals court ruling on March 26, 2010.", sources: [SRC.speechNow, SRC.superPacs] },
        { all: [GIVE, /\b(to|directly to) (a |the |any |federal |their |political )*(candidate|campaign|politician)/], verdict: "false", negated: "true",
          say: "This does not match the rules. A Super PAC is a committee that spends only on its own, apart from candidates. That is why it may take unlimited money.", sayNegated: "This matches the rules. A Super PAC is a committee that spends only on its own, apart from candidates. That is why it may take unlimited money.", sources: [SRC.superPacs, SRC.speechNow] },
        { all: [/\b(unlimited|any amount|as much as|no limits?|without limits?)\b/, /\b(accept|take|raise|receive|collect|get|give|donate|contribute|spend|money|donations?|contributions?)\b/], none: [/\b(to|directly to|with) (a |the |any |federal |their )?(candidate|campaign|politician)/], verdict: "true", negated: "false",
          say: "This matches the rules. Super PACs may accept unlimited contributions from people, corporations and unions, as long as they spend the money independently of candidates.", sayNegated: "This does not match the rules. Super PACs may accept unlimited contributions from people, corporations and unions, as long as they spend the money independently of candidates.", sources: [SRC.superPacs, SRC.speechNow] },
        { all: [/\b(disclose|reveal|report|name|list|secret|hide|anonymous|say who|tell)\w*\b/, /\b(donor|donors|contributor|contributors|who (gives|gave|funds)|money)\b/], verdict: "mixed",
          say: "It is more complicated. Super PACs must disclose who gives to them. But when a nonprofit gives the money, only the nonprofit's name is shown, so the people behind it can stay hidden.", sources: [SRC.clc] }
      ],
      years: [{ value: 2010, cue: /speechnow|decided|ruled|ruling|decision|began|created|started|allowed|since/, text: "the ruling that allowed Super PACs came on March 26, 2010" }],
      known: "super pac pacs speechnow speechnow.org fec decided ruled ruling decision allowed court appeals march created started began since",
      record: "Super PACs may accept unlimited contributions from people, corporations and unions, but only for spending that is independent of candidates. The ruling behind them, SpeechNow.org v. FEC, came on March 26, 2010.",
      sources: [SRC.superPacs, SRC.speechNow]
    },
    {
      id: "dark-money",
      name: "Dark money in federal elections",
      match: [["dark money"]],
      rules: [
        { all: [/\b(illegal|against the law|a crime|criminal|banned|outlawed)\b/], none: [/\b(hawaii|montana|should|foreign)\b/], verdict: "false", negated: "true",
          say: "This does not match the record. Dark money is mostly legal. Certain nonprofits can spend on elections without naming their donors.", sayNegated: "This matches the record. Dark money is mostly legal. Certain nonprofits can spend on elections without naming their donors.", sources: [SRC.brennan, SRC.clc] },
        { all: [/\b(is|are|it's) (perfectly |mostly |totally |completely )?(legal|allowed)\b/], verdict: "true", negated: "false",
          say: "This matches the record. Dark money is mostly legal. Certain nonprofits can spend on elections without naming their donors.", sayNegated: "This does not match the record. Dark money is mostly legal.", sources: [SRC.brennan, SRC.clc] },
        { all: [/\b(only|just|all)\b/, /\b(republicans?|gop|democrats?|democratic|one (side|party)|the (left|right))\b/], none: [/\d/], verdict: "false", negated: "true",
          say: "This does not match the record. Dark money backs both parties. In 2024 federal races, about $1.2 billion helped Democrats and about $664 million helped Republicans.", sayNegated: "This matches the record. In 2024 federal races, about $1.2 billion in dark money helped Democrats and about $664 million helped Republicans.", sources: [SRC.brennan] },
        { all: [/\bboth (parties|sides)\b|\bdemocrats and republicans\b|\brepublicans and democrats\b/], none: [/\d/], verdict: "true", negated: "false",
          say: "This matches the record. In 2024 federal races, about $1.2 billion in dark money helped Democrats and about $664 million helped Republicans.", sayNegated: "This does not match the record. In 2024 federal races, about $1.2 billion in dark money helped Democrats and about $664 million helped Republicans.", sources: [SRC.brennan] },
        { all: [/\bmore\b.*\b(democrats?|democratic)\b.*\b(than|over)\b.*\brepublicans?\b/], none: [/\$|billion|million/], verdict: "true",
          say: "This matches the record for 2024. In federal races, about $1.2 billion in dark money helped Democrats and about $664 million helped Republicans.", sources: [SRC.brennan] },
        { all: [/\bmore\b.*\brepublicans?\b.*\b(than|over)\b.*\bdemocrats?\b/], none: [/\$|billion|million/], verdict: "false",
          say: "This does not match the record for 2024. In federal races, about $1.2 billion in dark money helped Democrats and about $664 million helped Republicans.", sources: [SRC.brennan] },
        { all: [/\b(must|have to|has to|required|need to)\b/, /\b(disclose|reveal|name|report|list|say)\b/, /\b(donors?|who)\b/], verdict: "false", negated: "true",
          say: "This does not match the record. Dark money groups are the ones that do not have to name their donors.", sayNegated: "This matches the record. Dark money groups are the ones that do not have to name their donors.", sources: [SRC.clc, SRC.brennan] },
        { all: [/\b(means|is|comes from)\b/, /\b(secret|hidden|undisclosed|don't (say|name|disclose|have)|unknown|anonymous)\b/], none: [/\d/], verdict: "true",
          say: "This matches how experts use the term. Dark money is election spending by groups that do not have to say who gave them the money.", sources: [SRC.clc, SRC.brennan] }
      ],
      amounts: [
        { value: 1.2e9, when: /democrat/, not: /republican|2020/, text: "about $1.2 billion helped Democrats in 2024" },
        { value: 664e6, when: /republican/, not: /democrat|2020/, text: "about $664 million helped Republicans in 2024" },
        { value: 1.0e9, when: /2020/, not: /democrat|republican/, text: "the 2020 figure was about $1 billion" },
        { value: 4.3e9, when: /since|total|altogether|in all|overall/, not: /2024|2020|democrat|republican/, text: "at least $4.3 billion since Citizens United" },
        { value: 1.9e9, when: /2024|record|last (presidential )?election/, not: /2020|since|democrat|republican/, text: "about $1.9 billion in 2024 federal races" }
      ],
      contextYears: [2024, 2020, 2010],
      known: "dark money spending spent groups hit hits reached record high federal races race election elections since citizens united least about nearly almost over around more than total helped backed democrats democratic republicans year last presidential cycle",
      record: "The Brennan Center for Justice found that dark money reached a record of about $1.9 billion in 2024 federal races, up from about $1 billion in 2020. Since Citizens United in 2010, it adds up to at least $4.3 billion.",
      sources: [SRC.brennan]
    },
    {
      id: "citizens-united",
      name: "Citizens United v. FEC",
      match: [["citizens united"]],
      also: [/\bsupreme court\b/, /\bcorporat\w*|\bunions?\b/, /\bspend\w*\b/, /\b2010\b|\b5( to |-)4\b/],
      rules: [
        { all: [/citizens united (v\.? ?(fec|federal election commission) )?(decision |ruling |case )?(has |was |is |got |hasn't |wasn't |isn't )(not |never )?(now |already |just |recently )?(been )?(not )?(overturned|reversed|repealed|struck down|thrown out|no longer|undone|void)/], verdict: "false", negated: "true",
          say: "This does not match the record. Citizens United, decided in 2010, is still the law. We found no ruling or amendment that undoes it, as of December 31, 2026. Hawaii's and Montana's new laws are being argued in court right now because of it.",
          sayNegated: "This matches the record. Citizens United, decided in 2010, is still the law as of December 31, 2026.", sources: [SRC.cuFec, SRC.hiCourt] },
        { all: [/\bunanimous/], verdict: "false", negated: "true",
          say: "This does not match the record. The vote on corporate spending was 5 to 4.", sayNegated: "This matches the record. The vote on corporate spending was 5 to 4.", sources: [SRC.cuCornell] },
        { all: [/citizens united (v\.? ?fec )?(decision |ruling )?(bans?|banned|stops?|stopped|prohibits?|prohibited|limits?|limited|restricts?|restricted|prevents?|prevented|bars?|barred)\b/, /\b(corporat\w*|compan\w*|unions?|spending|money)\b/], verdict: "false",
          say: "This is the opposite of what the Court ruled. Citizens United said the government may not ban independent political spending by corporations and unions.", sources: [SRC.cuFec, SRC.cuCornell] },
        { all: [/\b(still|remains?)\b/, /\b(law|stands|in effect|in force)\b/], none: [/\d/], verdict: "true", negated: "false",
          say: "This matches the record. Citizens United, decided in 2010, is still the law as of December 31, 2026.", sayNegated: "This does not match the record. Citizens United is still the law as of December 31, 2026.", sources: [SRC.cuFec] },
        { all: [/\b(overturned|overruled|reversed)\b/, /\baustin\b/], verdict: "true",
          say: "This matches the record. Citizens United overruled an earlier case, Austin v. Michigan Chamber of Commerce.", sources: [SRC.cuFec, SRC.cuCornell] },
        { all: [/\b(disclos\w*|secret\w*|hide|hidden|anonymous\w*|reveal\w*)\b/], verdict: "mixed",
          say: "It is more complicated. The Court upheld the rules that make groups report and label their election spending. The secrecy comes from a gap: some nonprofits can spend on elections without naming their donors.", sources: [SRC.cuFec, SRC.clc] },
        { all: [/\bforeign\b/], none: [/subsidiar|foreign-owned|foreign owned/], verdict: "false", negated: "true",
          say: "This does not match the record. Federal law bars foreign nationals from giving or spending money in any federal, state or local election.", sayNegated: "This matches the record. Federal law bars foreign nationals from giving or spending money in any federal, state or local election.", sources: [SRC.whoCanGive] },
        { all: [CORP, GIVE, CANDIDATE], verdict: "false", negated: "true",
          say: "This does not match the record. Citizens United let corporations spend on their own, apart from candidates. It did not change the ban on corporations giving money directly to federal candidates.", sayNegated: "This matches the record. Corporations still may not give money directly to federal candidates. Citizens United let them spend on their own, apart from candidates.", sources: [SRC.cuFec, SRC.whoCanGive] },
        { all: [/\b(corporations?|companies|businesses|unions?)\b/, /\b(spend|spending)\b/, /\b(unlimited|election|elections|political|politics|as much|independent\w*|money|campaigns?|ads?)\b/], none: [/\b(?!2010)\d{4}\b|\$\s?\d|\b(?!5\b)\d+( to |-)\d+/, /\b(all|only|every|require\w*|ban|bans|banned|bar|bars|barred|stop\w*|limits?|limited|restrict\w*|prohibit\w*|prevent\w*|foreign)\b/], verdict: "true", negated: "false",
          say: "This matches the record, with one limit. The Court ruled that the government may not ban independent political spending by corporations and unions. They still may not give money directly to federal candidates.", sayNegated: "This does not match the record. The Court ruled that the government may not ban independent political spending by corporations and unions.", sources: [SRC.cuFec, SRC.cuCornell] }
      ],
      years: [{ value: 2010, cue: /decided|decide|decision|ruled|ruling|rule|handed|issued|happened|came|since|case|passed/, text: "it was decided on January 21, 2010" }],
      votes: [{ value: "5-4", text: "the vote on corporate spending was 5 to 4" }],
      known: "citizens united fec federal election commission supreme court u.s us decided decision ruled ruling rule case vote split close january was came down handed since",
      record: "The U.S. Supreme Court decided Citizens United v. Federal Election Commission on January 21, 2010, by a 5 to 4 vote. It ruled that the government may not ban independent political spending by corporations and unions.",
      sources: [SRC.cuCornell, SRC.cuFec]
    },
    {
      id: "who-can-give",
      name: "Who can give money to candidates",
      match: [["foreign", "corporation", "corporations", "company", "companies", "union", "unions", "contractor", "contractors"], ["donate", "give", "giving", "gives", "contribut", "donation", "spend"], ["candidate", "campaign", "election", "politician", "president", "congress", "senator"]],
      rules: [
        { all: [/\bforeign (nationals?|citizens?|governments?|countries|people|donors?|billionaires?|companies|corporations)\b/], none: [/subsidiar|foreign-owned|foreign owned/], verdict: "false", negated: "true",
          say: "This does not match the rules. Federal law bars foreign nationals from giving or spending money in any federal, state or local election.", sayNegated: "This matches the rules. Federal law bars foreign nationals from giving or spending money in any federal, state or local election.", sources: [SRC.whoCanGive] },
        { all: [/\b(contractor|contractors)\b/, GIVE], verdict: "false", negated: "true",
          say: "This does not match the rules. Federal campaigns may not accept money from federal government contractors.", sayNegated: "This matches the rules. Federal campaigns may not accept money from federal government contractors.", sources: [SRC.whoCanGive] },
        { all: [/\b(corporations?|companies|company|businesses|unions?)\b/, GIVE, FEDERAL], none: [/\b(super pacs?|state|local|employees?|workers?|executives?|ceos?)\b/], verdict: "false", negated: "true",
          say: "This does not match the rules. Corporations and unions may not give money directly to federal candidates. They may spend on their own, or give to a Super PAC.", sayNegated: "This matches the rules. Corporations and unions may not give money directly to federal candidates. They may spend on their own, or give to a Super PAC.", sources: [SRC.whoCanGive, SRC.corpSupport] },
        { all: [/\b(corporations?|companies|company|businesses|unions?)\b/, GIVE, CANDIDATE], none: [/\b(super pacs?|state|local|employees?|workers?|executives?|ceos?)\b/], verdict: "mixed", negated: "mixed",
          say: "It depends on the race. Corporations and unions may not give money directly to federal candidates, such as for Congress or president. For state and local races, each state sets its own rules.", sources: [SRC.whoCanGive, SRC.corpSupport] }
      ],
      record: "Corporations, unions, federal contractors and foreign nationals may not give money directly to federal candidates. Corporations and unions may spend on their own, or give to a Super PAC.",
      sources: [SRC.whoCanGive, SRC.corpSupport]
    },
    {
      id: "corporate-charters",
      name: "Where corporations get their powers",
      match: [["corporation", "corporations"], ["created by", "creature", "charter", "powers", "state law", "dartmouth"]],
      rules: [
        { all: [/\b(created by|creatures? of|get (their|its) powers? from|only (has|have) the powers)\b/, /\b(state|states|law)\b/], none: [/\d/], verdict: "true",
          say: "This matches a long line of Supreme Court cases. In 1819 the Court called a corporation \"an artificial being\" that has only the powers its charter gives it. Most charters come from states. How far a state can go in limiting those powers is what the Hawaii and Montana cases are about.", sources: [SRC.dartmouth, SRC.tracker] }
      ],
      years: [{ value: 1819, cue: /dartmouth|decided|decision|ruled|case/, text: "Dartmouth College v. Woodward was decided in 1819" }],
      known: "dartmouth college v woodward decided decision ruled supreme court case",
      record: "In Dartmouth College v. Woodward (1819), the Supreme Court called a corporation \"an artificial being\" that has only the powers its charter gives it.",
      sources: [SRC.dartmouth]
    }
  ];

  // Tap-to-check claims, in the order shown. The id is used in links: ?try=foreign
  var CLAIMS = [
    { id: "direct", text: "Citizens United lets corporations give money directly to candidates." },
    { id: "one-party", text: "Dark money only helps Republicans." },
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
