# Lompoc Trails grand opening · event promo (built Tue Dec 15 2026)

**Ask (Andres, Dec 15 10:52 AM PT):** host flyer photo + Supervisor Hartmann's IG text → "Content" / "For a video".

**Facts (two sources each, details in `content/social/video/out/trails-opening-dec15/notes.txt`):** ribbon cutting Sat Dec 19 2026 10 AM, Lompoc Trails
parking lot (base of Bodger Trail, top of South Z St); expanded Bodger Trail network, 4+ miles of new hiking and biking trails (Hartmann IG + lompochikeandbike.com);
seven years of volunteer work (Dave Baker, Lompoc Trails committee, Noozhawk Dec 14 2026); partners SB County Parks, Hartmann's office, Rotary Club of Lompoc,
Santa Barbara Foundation, donors; free, everyone welcome. Trail names from the flyer map (names only, no lines drawn). Event row 421 live on /events (added same morning).

**Concept (new):** outdoor/satellite event promo in the host's green-teal look. Frame-0 cover "4+ mi of new trails" over the tilted satellite of the hills above
South Z St → drone-style CSS 3D flight (Mapbox satellite-v9 z16 3x3) with a pulsing trailhead pin + projected label, date lower third, 7 trail-name pills →
wide pull-up (z15) with "7 years of volunteers" + partners → white poster card (when/where/free + the host's trail-map inset) → purple sign-off "See you on the trails."
Maeve (5 short lines, atempo 1.1), new 30 s acoustic adventure bed, 4K 27.6 s. Credits: VO 2 takes + bed (balance before 446.11; final in the Orchestra note).

**Build:** `content/social/video/out/trails-opening-dec15/` (tiles.py, build.py, index.tmpl.html, split.py, render.mjs, mux.sh, caption.txt, notes.txt).

**V2 (Andres 11:27 AM PT: 'Curated. Nice info, better animations and production'):** continuous wide→hills dive with blur-ramped crossfade + live coordinates, pin drop with ripple rings, clip-path reveals, trail names flipping in, zoom-blur whips, '7' stamp with shock ring + flash, 3D tilt-in poster card with shine, end-card pulse; SFX track (4 whooshes, 2 pops, wind+birds ambience, Epidemic Sound via Higgsfield). v1 kept in raw/v1/. Details + gotchas: notes.txt.

**V3 (Andres 3:17 PM PT: 'Can we be more creative'):** new concept, "Lompoc's new backyard" — a real 3D drone flight over the true terrain
(Mapbox Terrain-RGB elevation + satellite, three.js in headless Chromium): moonlit pre-dawn over town → sunrise sweeps the real relief → trailhead beacon +
the OSM-mapped Bodger Trail draws itself → high drift with date / 4+ miles / 7 names → the host's poster stands up at the trailhead → golden sign-off.
New script (Maeve, natural pace), new cinematic sunrise bed, 4 Epidemic SFX. Build: `v3/` (fetch.py, build.py, index.tmpl.html, render.mjs ×3 workers, notes.txt).

**V4 (Andres 4:24 PM PT: 'I don't like the drone aspect only' / 'and the sounds of it'):** mixed looks: real topographic contour opener → one 3D sunrise shot with the
trail → "The climb" (real elevation profile of the mapped Bodger section, +427 ft) with date / 4+ miles / names → the official poster as a tilted card → golden 3D sign-off.
Drone pass-by SFX replaced with a clean cinematic whoosh. Build: `v4/`.

**V5 (Andres 5:06 PM PT: 'Too much effect, I like more combination' / 'of less aerial'):** same mix, calmed: no flashes/rings/counters, crossfades instead of whips,
slower camera; aerial cut to one 5.7 s sunrise shot; sign-off over the topo map; sound = voice + score + birds + one soft whoosh. Build: `v5/`.

**V6 (Andres 6:33 PM PT: contour map 'confusing, make it clearer'):** the topo contours become a flat labelled satellite map (Lompoc, Trailhead pin, gold Bodger Trail),
sharp at start, blurred behind the graphic/poster/sign-off scenes. Build: `v6/`.

**Published (Andres Dec 15 7:06 PM PT: "Post and collaborate with Lompoc Trails"):** v6 posted Dec 15 7:08 PM PT via Post Bridge, post f8c4b07d (IG Reel 106585 with
collaborator invite @lompoc_trails + designed cover, TikTok 106584 cover frame 0, FB 106000 with cover thumbnail + first-comment link) and IG Story 1479db8b (cover image,
IG media 18122344928102316, succeeded). Saved to Dropbox/Orchestra/Lompoc Locals/Media/Posts/2026-12-15 Lompoc Trails grand opening promo. Live: IG reel https://www.instagram.com/reel/Dg_mozVMyQr/ · FB https://facebook.com/1898952607093480/videos/1145429794769278 · TikTok @lompoclocals (v_pub_file~v2-1.7719733527700424717). All three succeeded 7:11 PM PT.

**Status:** published; v2–v5 kept in the build folder as alternates. Watch replies/collab acceptance; report views in the Monday scoreboard (src=lompoc-locals-w51).
(cover, link sticker to lompoclocals.com/events?src=lompoc-locals-w51). Planned slot: Thu Dec 17 6 PM PT unless Andres wants it sooner.
(cover, link sticker to lompoclocals.com/events?src=lompoc-locals-w51). Planned slot: Thu Dec 17 6 PM PT unless Andres wants it sooner.
(cover, link sticker to lompoclocals.com/events?src=lompoc-locals-w51). Planned slot: Thu Dec 17 6 PM PT unless Andres wants it sooner.
(cover, link sticker to lompoclocals.com/events?src=lompoc-locals-w51). Planned slot: Thu Dec 17 6 PM PT unless Andres wants it sooner.

**Blog twin (Dec 15 8:40 PM PT):** /blog/lompoc-trails-grand-opening-bodger-trail-2026 (post 261, EN/ES, own 3D cover, lead box). Script scripts/blog/lompoc-trails-grand-opening-2026.mjs.
