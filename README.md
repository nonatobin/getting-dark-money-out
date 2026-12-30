# Getting Dark Money Out: 52-Jurisdiction Citizen Action App

Live interactive companion app and Nevada Civic-Action Workbook published by **AI Grandma Nona LLC (Nevada)**.

* **Live URL:** https://nonatobin.github.io/getting-dark-money-out/
* **Planned Custom Domain:** `gettingdarkmoneyout.org` (connects cleanly via GitHub Pages Custom Domain so all existing QR scans redirect automatically!)

*Not legal advice.*

## Keeping the Montana and Hawaii tracker current

Section 05 of the page is built from `data/cases.json`. To update it:

1. Check each case and bill at its sources, then edit `data/cases.json`. Move `last_checked` to today only after checking every item.
2. Update `court_note` too. It is the status line at the bottom of every email the app writes.
3. If a ruling changed things, search `data/jurisdictions.json` for "final ruling as of" and update the Hawaii and Montana entries.
4. Run `python3 scripts/update_court_note.py`, then `python3 scripts/check_cases.py`.

If nobody has checked for more than 14 days, the page tells readers so.
