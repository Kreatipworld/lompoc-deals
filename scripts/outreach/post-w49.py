#!/usr/bin/env python3
"""POST the week-49 claim batch (scratchpad/w49-drafts.json) to Orchestra as drafts from hello@. Andres approves each one."""
import json, sys
sys.path.insert(0, "/home/orchestra/Projects/Orchestra/scripts")
import matrixlib as M
drafts = json.load(open("/home/orchestra/Projects/lompoc-deals/scratchpad/w49-drafts.json"))
only = set(sys.argv[1:])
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
