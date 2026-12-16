# Backlinks & SEO push — Lompoc Trails story + Five People (Dec 15 2026)

Andres: "Make all the SEO possible", "And back links", "And start building it".

## Done on-page (DB only, scripts/seo/trails-and-five-people-seo.mjs)
- Both stories: EN + ES, meta descriptions, excerpts, tags, `sources`, alt text on every figure, own cover images.
- FAQ sections (visible) + FAQPage JSON-LD inside the article HTML; Event JSON-LD on the trails story (date, place, geo, free).
- Internal links INTO the new stories from 8 older posts (history, mission ×2, flower fields, hidden gems, top 10, free things, the Dec 15 news item) in both languages; the new stories link back to those and to the member pages.
- Sitemap already lists both URLs (app/sitemap.ts reads blog_posts).

## Backlink targets (external links we do not control; each needs Andres's yes before any message goes out)
| # | Who | Why they would link | The ask (one short email from hello@, Orchestra draft) | Status |
|---|-----|---------------------|---------------------------------------------------------|--------|
| 1 | Lompoc Trails / Lompoc Valley Parks, Recreation & Pool Foundation (lompochikeandbike.com, IG @lompoc_trails) | We made a 3D flyover + a bilingual story about their opening | "Feel free to embed the video and link the story from your news page; happy to send the 4K file" | awaiting yes |
| 2 | Supervisor Joan Hartmann's office (3rd District newsletter / site) | Their office funded it; they post event recaps | Same ask + offer the Spanish version | awaiting yes |
| 3 | Noozhawk community / Lompoc Record | Community-contributed content with a local angle (3D terrain video of the new trails) | Offer the video + story as a community contribution, link back to lompoclocals.com | awaiting yes |
| 4 | Lompoc Valley Historical Society (lompochistory.org) | The Five People story credits them | "We credited you; a link from your resources page would help locals find it" | awaiting yes |
| 5 | City of Lompoc (Ryon Park page / Parks & Rec news) | Ryon Park history + the trails opening (County, but city residents) | Low odds; ask only if 1–4 land | later |
| 6 | Kreatip Design site (our own agency site) | Case study: "How Lompoc Locals built a 3D terrain flyover + bilingual local blog" | Internal: Kreatip leader adds a case-study page linking the two stories + lompoclocals.com | logged for Kreatip |

Links we already control: IG/TikTok/FB bios, the reel captions (link in bio), FB first comments, the weekly digest (Monday Dec 21 edition should carry both stories), the event row #421 on /events.

## Andres's 1-minute taps
- Google Search Console → URL inspection → Request indexing for both URLs (the seo-reader service account is read-only, so this needs his login):
  - https://www.lompoclocals.com/blog/lompoc-trails-grand-opening-bodger-trail-2026
  - https://www.lompoclocals.com/blog/five-people-who-made-lompoc
- Google Business Profile for Lompoc Locals (if it exists): add an Update post with the trails story link.

## Measure
Weekly scoreboard (scripts/scoreboard.mjs): GSC clicks/impressions for both URLs; referring domains from GSC Links report; `?src=lompoc-locals-w51` sessions.

## The four notes (Andres sends these from his own email or as an IG/FB DM; hello@ is limited to business emails)

**1. Lompoc Trails** (info@ via lompochikeandbike.com contact form, or IG @lompoc_trails DM)
> Subject: A 3D flyover of the new trails, yours to use
> Hi Lompoc Trails team. Congratulations on Saturday. Lompoc Locals made a 30-second 3D flyover of the Bodger Trail network from the real elevation data, plus a bilingual story with the opening details and how to volunteer: lompoclocals.com/blog/lompoc-trails-grand-opening-bodger-trail-2026. Feel free to embed the video and link the story from your site or newsletter; I can send the 4K file. See you at the ribbon cutting. — Andres, Lompoc Locals

**2. Supervisor Hartmann's office** (Third District office email / newsletter editor)
> Subject: Lompoc Trails opening: a story and video for the District newsletter
> Hello. Lompoc Locals, the local directory and events site for Lompoc, published a bilingual story on Saturday's Bodger Trail grand opening, with a 3D flyover of the new trails: lompoclocals.com/blog/lompoc-trails-grand-opening-bodger-trail-2026 (Spanish: lompoclocals.com/es/blog/…). If it is useful for the District newsletter or site, please link or embed it; happy to provide the video file. Thank you for backing the project. — Andres, Lompoc Locals

**3. Noozhawk / Lompoc Record** (community contributions desk)
> Subject: Community video: the new Lompoc trails in 3D
> Hi. For your Lompoc Trails coverage: Lompoc Locals built a 30-second 3D flyover of the expanded Bodger Trail network from public elevation and trail data, and a story with the climb numbers and the volunteer history: lompoclocals.com/blog/lompoc-trails-grand-opening-bodger-trail-2026. You are welcome to embed or link it with credit to Lompoc Locals; the 4K file is available. — Andres, Lompoc Locals

**4. Lompoc Valley Historical Society** (lompochistory.org contact)
> Subject: We credited you in "Five People Who Made Lompoc"
> Hello. Lompoc Locals published a bilingual piece on five people who shaped the town (Payeras, Pacomio, Broughton, Burpee, Mary Ryon), sourced in part from the Society's materials and credited: lompoclocals.com/blog/five-people-who-made-lompoc. If you keep a page of local history resources, a link would help Lompoc residents find it, and corrections are welcome. — Andres, Lompoc Locals
