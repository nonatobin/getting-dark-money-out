# Getting Dark Money Out: 52-Jurisdiction Citizen Action App

Live interactive companion app and Nevada Civic-Action Workbook published by **AI Grandma Nona LLC (Nevada)**.

* **Live URL:** https://nonatobin.github.io/getting-dark-money-out/
* **Planned Custom Domain:** `gettingdarkmoneyout.org` (connects cleanly via GitHub Pages Custom Domain so all existing QR scans redirect automatically!)

*Not legal advice.*

## Keeping the Montana and Hawaii tracker current

Section 05 of the page is built from `data/cases.json`. To update it:

1. Check each case and bill at its sources, then edit `data/cases.json`. Move `last_checked` to today only after checking every item.
2. Update `court_note` too (the status line at the bottom of every email) and `court_line_spoken` (the court sentence in every phone script).
3. If a ruling changed things, search `data/jurisdictions.json` for "final ruling as of" and update the Hawaii and Montana entries.
4. Run `python3 scripts/update_court_note.py`, then `python3 scripts/build_answers.py`, then `python3 scripts/check_cases.py`.

If nobody has checked for more than 14 days, the page tells readers so.

## Fact Checker

`fact-checker/` is the free Fact Checker at https://nonatobin.github.io/getting-dark-money-out/fact-checker/. It needs no keys and no AI calls.

* `facts.js`: the checked facts, their sources, and the exact sentence forms that get a rating. Link only pages you have opened and read.
* `checker.js`: the checking logic. A claim is rated only when the whole sentence matches a form. Any leftover word means no rating, and the reader sees the record and similar claims we have checked.
* `tests/run-tests.js`: run `node fact-checker/tests/run-tests.js` before publishing. `tests/tricky-claims.txt` holds claims an independent reviewer wrote to trick it. Add any wrong rating people report.
* Court status comes from `data/cases.json`. Court claims are rated only while the `status_label` there is the one the form expects and `last_checked` is no more than 14 days old. After that the page shows the latest summary with no rating.
* `js/counts.js` counts visits, claims checked and book taps with no personal details. Add `?from=facebook` (or `linkedin`, `x`, `instagram`, `tiktok`, `email`) to a link to see which post brought people. `?try=one-party` opens a ready-made claim; the ids are in `CLAIMS` in `facts.js`.

## Fact Checker by email

`js/gift-email.js` holds a form that emails visitors the Fact Checker link. The form and every button about it stay hidden until `on` is true and `sendTo` has the Google script's address. Turn it on only after a real request from a signed-out browser has arrived in an inbox.
