#!/usr/bin/env python3
"""POST a claim batch JSON (list of drafts) to Orchestra as drafts from hello@. Andres approves each one.
   python3 scripts/outreach/post-drafts.py scratchpad/w50-drafts.json [only@email ...]"""
import json, sys
sys.path.insert(0, "/home/orchestra/Projects/Orchestra/scripts")
import matrixlib as M
drafts = json.load(open(sys.argv[1]))
only = set(sys.argv[2:])
ids = []
for d in drafts:
    if only and d["to_email"] not in only: continue
    body = {"account": "hello@lompoclocals.com", "venture": "lompoc-locals", "source_bot": "lompoc-locals-lead", **d}
    r = M.orchestra("POST", "/api/bot/drafts", body)
    code, data = r if isinstance(r, tuple) else (200, r)
    did = (data or {}).get("draft", data or {}).get("id") if isinstance(data, dict) else None
    print(code, d["topic"], d["to_email"], "→ draft", did, "" if code == 200 else str(data)[:200])
    if did: ids.append(did)
print("created:", ids)
