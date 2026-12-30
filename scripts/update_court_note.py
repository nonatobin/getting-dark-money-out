#!/usr/bin/env python3
"""Copy court_note from data/cases.json into every email template in data/jurisdictions.json.
Run from the repo root after changing court_note: python3 scripts/update_court_note.py"""
import json
import pathlib
import re

DATA = pathlib.Path(__file__).resolve().parent.parent / "data"
note = json.loads((DATA / "cases.json").read_text(encoding="utf-8"))["court_note"]
path = DATA / "jurisdictions.json"
text = path.read_text(encoding="utf-8")
new_text, count = re.subn(r"Note on court status.*?(?= Not legal advice\.)", lambda _m: json.dumps(note, ensure_ascii=False)[1:-1], text)
json.loads(new_text)
if count == 0:
    raise SystemExit("No court notes found. Nothing was changed.")
path.write_text(new_text, encoding="utf-8")
print(f"Updated the court note in {count} email templates.")
