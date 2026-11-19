# Website revamp (Nov 2026)

Andres, Nov 18 2026: "I need the website to be revamp" + "bring more hot ideas to bring people / attention".
Context: engaged visits 163/wk (Oct 12) → 47/wk (Nov 9); ~20 Google clicks/wk.

Directions offered: A "Lompoc, live" homepage (recommended), B look & feel refresh, C full rebuild.
Attention ideas: Holiday Gift Guide, Holiday Lights Map, "Open right now" nightly Story, Best of Lompoc bracket, Wind Report.

## Mockup A (Nov 19)
- Artifact (private link): https://claude.ai/artifact/5K7EA1rhVC1vuTnmx56MeA
- `2026-11-19-mockup-a-lompoc-live.html`: the published page (real data pulled Nov 19, images embedded as data URIs because artifacts block outside images).
- `mockup-a-pull.mjs` (run from scripts/ with `node --env-file=.env.local`), `mockup-a-build.py`, `mockup-a.tmpl.html`: rebuild chain.
- Open-now is computed client-side from hours_json (same logic as lib/hours.ts isOpenNow).
- Nothing deployed. Decision in Orchestra: activity 1317.
