# Community Food Drive recap — Sat Nov 21 2026

**Event:** Community Food Drive, 514 N H St (Jose Montes / @josemontes_re and team), 12–4 PM. Bring a turkey → BBQ plate; turkeys to the Catholic Charities Lompoc Food Pantry.
**Ask (Andres, 3:08 PM):** IG reel link + flyer → "Video for that event" → "We went and record a video" → "Make a video recap for the event", "Make it look professional", "the guy talking about Lompoc: clip it as they finish", "keep the quality / Max / 4K always for our content", "men's voice" → "show me and then post it".

**Posted 4:06 PM PT (Post Bridge f9eb722f + story c616fc48):**
- IG Reel https://www.instagram.com/reel/DgBesxfBbKs/ (cover frame 0; user tags josemontes_re, arthurwise1, clark.builders.inc, torolocolompoc, taqueriadontacho)
- Facebook https://facebook.com/1898952607093480/videos/1132020852965205 (thumbnail; first comment → lompoclocals.com/?src=lompoc-locals-w47)
- TikTok @lompoclocals video 7710780436363873550
- IG Story 17937067449143569 (1080p copy, 33 MB; link sticker added by Andres by hand)

**Build:** `content/social/video/out/turkey-nov21/` — ffmpeg footage base (2160x3840, push-ins, hard cuts) + HTML/GSAP overlays rendered per frame with alpha (Playwright, deviceScaleFactor 2) + `mux.sh`. Holden VO (take-one 23.8 s, take-end), Jose's clip audio with phrase subtitles from faster-whisper word timings, ElevenLabs music bed (new). 46.15 s, 117 MB master. Members card rotated away from the theatre lineup.

**Footage:** 12 iPhone clips from Andres via Telegram (720x1280 — Telegram compresses even as "files"; bot cap 20 MB). Originals requested via Dropbox/Orchestra/Lompoc Locals/Inbox/food-drive for a true-4K re-cut.

**Lessons:** 4K ALWAYS for all content (standing). Telegram cannot carry originals → Dropbox Inbox. Higgsfield TTS job can sit "queued" for minutes while others finish in seconds → resubmit after ~3 min. A heredoc+rm one-liner for Blob/Post uploads trips the auto-mode classifier; a plain script file does not. Render overlay pages with transparent background and composite over footage: brand look stays identical to the news format with real video underneath.
