#!/usr/bin/env python3
"""Copy the court news from data/cases.json into every message template in data/jurisdictions.json:
court_note into the emails, and court_line_spoken into the phone scripts.
Run from the repo root after changing either one: python3 scripts/update_court_note.py"""
import json
import pathlib
import re

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
cases = json.loads((DATA / "cases.json").read_text(encoding="utf-8"))
note, spoken = cases["court_note"], cases["court_line_spoken"]
path = DATA / "jurisdictions.json"
text = path.read_text(encoding="utf-8")
new_text, count = re.subn(r"Note on court status.*?(?= Not legal advice\.)", lambda _m: json.dumps(note, ensure_ascii=False)[1:-1], text)
# In a phone script the court line starts "Both laws are" and runs up to the request ("Will ..." or "Please ask ...").
new_text, calls = re.subn(r"Both laws are .*?(?= (?:Will|Please ask) \{\{legislator_name\}\})", lambda _m: json.dumps(spoken, ensure_ascii=False)[1:-1], new_text)
json.loads(new_text)
if count == 0 or calls == 0:
    raise SystemExit("No court notes found. Nothing was changed.")
path.write_text(new_text, encoding="utf-8")
print(f"Updated the court news in {count} email templates and {calls} phone scripts.")
