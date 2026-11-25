# Eddie's Grill — Thanksgiving free turkey sandwich giveaway (Nov 24 2026)

Inbound: member Eddie's Grill (biz 55, Growth, owner user 62) sent Andres their flyer + a video (IMG_3525.MOV, 53 MB, over the
Telegram bot cap, original requested via Dropbox Inbox/eddies-thanksgiving). Andres: "new event and post from our member",
"Curated the announcement for the community".

Site: event 394 (Thu Nov 26, 9 AM–1 PM, 1325 N H St, category food, source business, EN+ES, flyer as cover) +
announcement 195 on the listing (expires Nov 27). scripts/event-eddies-thanksgiving.mjs. Thanksgiving snapshot
(content/holiday/thanksgiving-2026.json) marks Eddie's Grill confirmed open 0900–1300.

Files: flyer-original.png, flyer.jpg, ig-feed.jpg (2160x2700, flyer on a blurred warm frame of itself), ig-story.jpg (2160x3840),
caption.txt. No credits. Post waits for Andres's "post" (standing rule since Nov 22: he approves every final before it posts).

## Video (posted Nov 24, 9:35 PM PT)

Andres: "I want a video" → "4K and curated the audio" → "We need commercial" → "So we hype the event" → ok to a 1.88 cr Higgsfield
music bed (sonilo, job 8a819caa) → "cut the intro voice and don't add the lettering" → "do the cover and add the video" → "make as a
announcement" → "is Dani and just cut the male intro not her intro" → "Share it at tag Eddie's" / "Post it".

**Cut v3:** 26.8 s, 2160x3840. Cover card (frame 0: "1,000 FREE TURKEY SANDWICHES", Eddie's logo, Thursday Nov 26 pill) →
Dani's full clip (iPhone 4K HLG → bt709 tonemap, slow zoom-out from the storefront), the cameraman's count-in muted, no lettering
over her, LOMPOC LOCALS · ANNOUNCEMENT bar → flyer board with the event link → sign-off → members card (Eddie's, Don Tacho,
In&Out Tires, The Garden Shoppe). Voice chain: highpass/lowpass, afftdn, compressor, loudnorm -16; bed ducked under her.
Sound check: whisper transcript starts "Hello everyone, this is Dani from Eddie's Grill…", mean -23.4 dB, max -3.1 dB.

**Posted (Post Bridge 80287c87 + story d54c5098):** IG Reel (cover 367a542c, user tag eddiesgrill), Facebook (first comment →
event 394 w48 link), TikTok (cover frame 0), IG Story = 20 Mbps copy (49 MB; Andres adds the link sticker to the event page).
Live: IG https://www.instagram.com/reel/DgJy23HhDvo/ · FB https://facebook.com/1898952607093480/videos/4662817650652723 ·
TikTok https://www.tiktok.com/@lompoclocals/video/7711978789273701646 · IG Story 17972732865197699.

**Build:** `content/social/video/out/eddies-tg-nov24/` (index.tmpl, build.py v3 + build.v1/v2.py kept, render.mjs PNG alpha,
mux.sh, raw/danny.mov original from Dropbox Inbox/eddies-thanksgiving, danny-words.json). Finished files in that folder (mirrored
nightly to Dropbox) + video-cover.jpg / caption-video.txt here.

**Lessons:** Telegram bot cap is 20 MB → originals via Dropbox Inbox (create the folder first). at("word") needs the occurrence
index when the word repeats. tpad stop_duration must reach TOTAL or the footage ends early. A `grep` with no match (exit 1) inside
a chained check halts the chain → verify separately. Ask which voice before cutting an "intro": the owner meant the cameraman,
not the speaker.
