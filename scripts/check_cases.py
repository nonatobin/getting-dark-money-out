#!/usr/bin/env python3
"""Check data/cases.json before publishing. Run from the repo root: python3 scripts/check_cases.py"""
import datetime
import json
import pathlib
import sys

PATH = pathlib.Path(__file__).resolve().parent.parent / "data" / "cases.json"
errors = []


def day(value, where):
    try:
        return datetime.date.fromisoformat(value)
    except (TypeError, ValueError):
        errors.append(f"{where}: '{value}' is not a YYYY-MM-DD date")


def need(obj, keys, where):
    for key in keys:
        if not obj.get(key):
            errors.append(f"{where}: '{key}' is missing or empty")


def https(url, where):
    if not str(url).startswith("https://"):
        errors.append(f"{where}: link must start with https://")


data = json.loads(PATH.read_text(encoding="utf-8"))
need(data, ["last_checked", "court_note", "court_line_spoken", "states", "events"], "top level")
checked = day(data.get("last_checked"), "last_checked")
if checked and checked > datetime.date.today() + datetime.timedelta(days=1):
    errors.append("last_checked is in the future")

note = data.get("court_note", "")
if not note.startswith("Note on court status"):
    errors.append("court_note must start with 'Note on court status'")
if checked and checked.strftime("%b ") + str(checked.day) + checked.strftime(", %Y") not in note:
    errors.append("court_note does not carry the last_checked date")
templates = json.loads((PATH.parent / "jurisdictions.json").read_text(encoding="utf-8"))
for j in templates:
    for name, t in j["framing_templates"].items():
        if note not in t["email_body"]:
            errors.append(f"{j['code']} {name} email has an old court note. Run scripts/update_court_note.py")
        if data.get("court_line_spoken", "") not in t["phone_script_30s"]:
            errors.append(f"{j['code']} {name} phone script has an old court line. Run scripts/update_court_note.py")

import subprocess
if subprocess.run([sys.executable, str(pathlib.Path(__file__).resolve().parent / "build_answers.py"), "--check"], capture_output=True).returncode:
    errors.append("answers/index.html is out of date. Run scripts/build_answers.py")

codes = set()
for s in data.get("states", []):
    where = s.get("code", "state")
    codes.add(where)
    need(s, ["code", "name", "law", "status_label", "status_tone", "summary", "waiting_for", "cases", "bill", "sources"], where)
    if s.get("status_tone") not in ("good", "wait", "caution", "bad"):
        errors.append(f"{where}: status_tone must be good, wait, caution or bad")
    for c in s.get("cases", []):
        need(c, ["name", "number", "court", "filed", "status"], f"{where} case")
        day(c.get("filed"), f"{where} case {c.get('number')}")
        if "docket_url" in c:
            https(c["docket_url"], f"{where} case {c.get('number')}")
    need(s.get("bill", {}), ["title", "text"], f"{where} bill")
    for src in s.get("sources", []):
        need(src, ["label", "url"], f"{where} source")
        https(src.get("url"), f"{where} source {src.get('label')}")

for e in data.get("events", []):
    need(e, ["date", "state", "text"], "event")
    day(e.get("date"), "event")
    if e.get("state") not in codes:
        errors.append(f"event {e.get('date')}: unknown state '{e.get('state')}'")

if errors:
    print("\n".join(errors))
    sys.exit(1)
print(f"cases.json is fine. Last checked {data['last_checked']}, {len(data['events'])} events.")
