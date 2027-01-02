#!/usr/bin/env python3
"""Build answers/index.html and sitemap.xml from data/answers.json and the court news in data/cases.json.
Run from the repo root after changing either file: python3 scripts/build_answers.py
With --check it writes nothing and fails if the page is out of date."""
import datetime
import html
import json
import pathlib
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
SITE = "https://nonatobin.github.io/getting-dark-money-out/"
answers = json.loads((ROOT / "data/answers.json").read_text(encoding="utf-8"))
cases = json.loads((ROOT / "data/cases.json").read_text(encoding="utf-8"))
states = {s["code"]: s for s in cases["states"]}
checked = datetime.date.fromisoformat(cases["last_checked"])
checked_words = f"{checked:%B} {checked.day}, {checked.year}"
FILL = {"{{hawaii_summary}}": states["HI"]["summary"], "{{montana_summary}}": states["MT"]["summary"]}
esc = html.escape


def words(item):
    text = item["a"]
    for key, value in FILL.items():
        text = text.replace(key, value)
    if "{{" in text:
        raise SystemExit(f"{item['id']}: unknown text in double braces")
    return text


def sources(item):
    found = [tuple(s) for s in item.get("sources", [])]
    if item.get("court"):
        state = states[item["court"]]
        found += [(f"{c['name']}, court record", c["docket_url"]) for c in state["cases"] if c.get("docket_url")][:2]
    for title, url in found:
        if not url.startswith("https://"):
            raise SystemExit(f"{item['id']}: source link must start with https://")
    return found


toc, body, faq, seen = [], [], [], set()
for group in answers["groups"]:
    toc.append(f'      <li><a href="#{esc(group["items"][0]["id"])}">{esc(group["title"])}</a></li>')
    body.append(f'  <h2 class="group">{esc(group["title"])}</h2>')
    for item in group["items"]:
        if item["id"] in seen:
            raise SystemExit(f"{item['id']} is used twice")
        seen.add(item["id"])
        text = words(item)
        dated = item.get("court") or item.get("court_checked")
        out = [f'  <section class="panel" id="{esc(item["id"])}">', f'    <h3>{esc(item["q"])}</h3>', f"    <p>{esc(text, quote=False)}</p>"]
        if dated:
            out.append(f'    <p class="note">Court news last checked {checked_words}.</p>')
        links = [f'<a href="{esc(u)}" target="_blank" rel="noopener noreferrer">{esc(t)}</a>' for t, u in sources(item)]
        if links:
            out.append(f'    <p class="note">Source: {"; ".join(links)}</p>')
        out.append("  </section>")
        body.append("\n".join(out))
        full = text + (f" (Court news last checked {checked_words}.)" if dated else "")
        faq.append({"@type": "Question", "name": item["q"], "url": f"{SITE}answers/#{item['id']}",
                    "acceptedAnswer": {"@type": "Answer", "text": full}})

schema = json.dumps({"@context": "https://schema.org", "@type": "FAQPage", "url": SITE + "answers/",
                     "name": "Dark money questions and answers", "inLanguage": "en",
                     "author": {"@type": "Person", "name": "Nona Tobin"},
                     "publisher": {"@type": "Organization", "name": "AI Grandma Nona LLC"},
                     "mainEntity": faq}, indent=1, ensure_ascii=False).replace("</", "<\\/")
template = (ROOT / "scripts/answers_template.html").read_text(encoding="utf-8")
page = (template.replace("%%SCHEMA%%", schema).replace("%%TOC%%", "\n".join(toc))
        .replace("%%BODY%%", "\n".join(body)).replace("%%CHECKED%%", checked_words))
sitemap = ('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
           + "".join(f"  <url><loc>{SITE}{p}</loc></url>\n" for p in ("", "fact-checker/", "answers/", "downloads/Getting_Dark_Money_Out_Nevada_Workbook.pdf"))
           + "</urlset>\n")
files = {ROOT / "answers/index.html": page, ROOT / "sitemap.xml": sitemap}
if "--check" in sys.argv:
    old = [str(p.relative_to(ROOT)) for p, t in files.items() if not p.exists() or p.read_text(encoding="utf-8") != t]
    if old:
        raise SystemExit("Out of date: " + ", ".join(old) + ". Run python3 scripts/build_answers.py")
    print("The answers page is up to date.")
else:
    for p, t in files.items():
        p.parent.mkdir(exist_ok=True)
        p.write_text(t, encoding="utf-8")
    print(f"Built {len(faq)} answers. Court news date: {checked_words}.")
