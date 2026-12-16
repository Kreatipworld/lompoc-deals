# 5 people who made Lompoc · History Channel version (built Mon Dec 14 2026)

**Ask (Andres, Dec 14 9:48 AM PT):** "Today 5 important history Lompoc people be very accurate" + "adding the new paying member for
this week at the end" → 10:00 "Change the format", "add Maressa and Arthur", "Members", "History Channel version", "Amazing drone",
"For people" → 10:02 "Run it". Credits became a standing yes at 10:20 (Joda relay: "allow them").

**The five (two sources each, details in `content/social/video/out/history-five-dec14-v2/notes.txt`):**
1. 1813 · Father Mariano Payeras (1769–1823): after the Dec 1812 earthquake moved Mission La Purísima to its present site (Apr 23 1813); Father-President of the missions from 1815.
2. 1824 · Pacomio (José Pacomio Poqui, b. c. 1794): baptized at La Purísima 1803, carpenter; led ~400 Chumash at the mission in the 1824 revolt; Monterey police commissioner 1836. Death year disputed (1840/1844) so not stated.
3. 1874 · William Wallace Broughton: Santa Cruz newspaperman; led the temperance colony (Lompoc Land Company, Aug 1874); first Lompoc Record Apr 10 1875.
4. 1909 · W. Atlee Burpee (1858–1915): 40 acres bought 1908, Floradale Farm 1909 (sweet peas), start of the seed fields / Valley of Flowers.
5. 1910 · Mary Ryon: farmed here with Harry N. Ryon from 1874; will left 7.5 acres as Ryon Memorial Park (city received 1910); 22.5 acres today.
Left out: Gen. Vandenberg (never lived here), W.C. Fields (visited only).

**10:32 AM change (Andres: 'I want illustrations', 'Not aerial shot', 'That's just for the route', 'Is there any real pictures of them, just so we are real'):** the satellite flights are for Route videos only. Chapters now run on 6 engraved-style scene illustrations + 5 portraits (GPT Image, one style: 19th-century copperplate etching, sepia ink on aged paper), all upscaled to 4K (Bytedance). Every portrait is labeled ARTIST'S IMPRESSION on the chapter card; Burpee's chapter uses the real photograph c. 1900 (en.wikipedia File:W_a_burpee_lg.jpg, PD-US) labeled PHOTOGRAPH, C. 1900. No photo or authenticated portrait exists for Payeras or Pacomio; none verified online for Broughton or Mary Ryon.

**Concept (new, not repeated):** History Channel documentary. Letterbox bars (gold rule, "THE PEOPLE WHO MADE LOMPOC"), dark warm grade
+ grain + horizon haze, drone-style flights = CSS 3D rotateX 38–54° + dolly over 3×3 Mapbox satellite-v9 grids (mission z16, Old Town
z17, west fields z15, Ryon Park z17), black chapter cards with the year in Playfair 330px, lower-third name + role + one fact + place,
then "The people building it now": Live & Love Dance Productions (NEW THIS WEEK, biz 694), Maressa the Realtor (biz 675, Plus),
Arthur A. Wise, Inc. (biz 676), then the purple end card with the positioning line and the credits (Mapbox/OSM/Maxar + sources).
Cover = frame 0: valley satellite, "5 people who made Lompoc", the five years. No portraits (none we own). Fonts Playfair Display + Plus Jakarta.

**Voice/music:** Holden (3c9d6053…), take.txt 128 words, 66.96 s raw → atempo 1.08 per line; 60 s sonilo "epic documentary" bed looped
+ ducked under the voice. Credits: Voiceover 2.70 + Text to Music 3.75 + 11 illustrations (GPT Image, 1 each) 11 + 11 upscales (2 each) 22 = **39.45**; balance after voice/bed 729.21 (final balance in the Orchestra note). Higgsfield credits are a standing yes since Dec 14.
Transcript check (whisper): all names read right; "Ryon" = "RYE-on" as locals say it.

**Build:** `content/social/video/out/history-five-dec14-v2/` (build.py, index.tmpl.html, split.py with a fixed first-word list because
respelled names don't match whisper, render.mjs 2× = 2,185 frames, mux.sh). v1 (archive cards, Maeve script) kept in `history-five-dec14/`
(not voiced). Timeline 72.83 s: intro 4.2, chapters at 4.2 / 14.9 / 25.8 / 37.2 / 47.2, members 58.4, end card 65.7.

**Posted Dec 14 12:01 PM PT on Andres's "Post" / "It" (12:01), after his 👌 was confirmed as a go.** Post Bridge 746f458e; all three succeeded 12:05 PM:
- IG Reel https://www.instagram.com/reel/Dg8RPFZBWqe/ (18121765757013648; user tags livelovedanceproductions, dr._maressa_realtor_, arthurwise1; AI-info label on)
- FB https://facebook.com/1898952607093480/videos/2514399486033869 (first-comment link to Live & Love's page, ?src=lompoc-locals-w51)
- TikTok https://www.tiktok.com/@lompoclocals (v_pub_file~v2-1.7719253029438736398; AIGC label on)
- IG Story a0ec9ee8 (cover image, 18039676271854713); Andres adds the link sticker.
Saved to Dropbox Media/Posts/2026-12-14 5 people who made Lompoc (History Channel cut). Cover fix before posting: the big 5 sat on the title ("The entrance has the number over the letters"); intro moved up, frames 0-130 re-rendered.
Final media ids (exact sizes): video 785f9bf9-5023-4a89-9946-ffffb5993a95, cover 42a9fa86-c74a-4369-8226-1eae58bb5871.

**Status (superseded):** rendering (started 10:32 AM PT). Then mux → volumedetect + whisper on preview.mp4 → preview to Andres → his "post it" →
Post Bridge IG Reel (tag @livelovedanceproductions, @maressatherealtor if tags allowed) + FB (first-comment link) + TikTok + IG Story (cover image,
over 60 s) → save-post.sh.

**Caption:** `content/social/video/out/history-five-dec14-v2/caption.txt` (links lompoclocals.com/biz/live-love-dance-productions?src=lompoc-locals-w51).

**Blog twin (Dec 15 10:05 PM PT, Andres: "blog for the 5 people", "use the graphic we have"):** /blog/five-people-who-made-lompoc (post 262, EN/ES, the video's scenes + portraits, sources, member links). Script scripts/blog/five-people-who-made-lompoc.mjs; web-size figures in history-five-dec14-v2/web/.
