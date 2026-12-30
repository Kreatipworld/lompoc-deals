# Lompoc Locals: 2027 revamp plan

_Written Dec 29 2026 from live data. Andres asked for three things that day: "grow the real-world action and make sure things are working well", "make sure the directory is bringing the SEO and network we need", and "revamp our site for 2027 and our project"._

Sources: Google Search Console API (seo-reader, `sc-domain:lompoclocals.com`, data runs Aug 5 to Dec 27), `analytics_events` counted with engaged sessions only (2+ events in a session), the live site over HTTP, and the homepages of member businesses. Nothing was changed while collecting it.

---

## 1. Where we stand (the numbers)

### Search (GSC)
| | Last 90 days (Sep 29 to Dec 27) | Prior period (Aug 5 to Sep 28, 55 days of data) |
|---|---|---|
| Clicks | **839** | 266 |
| Impressions | **89,048** | 22,265 |
| Avg position | **11.1** | 15.7 |
| CTR | 0.94% | 1.19% |

- **The trend has turned down.** Weekly clicks peaked at **121** (week of Nov 2). The last two weeks were **44 and 39**. Average position slipped from **8.4** (week of Oct 26) to **16.4** (week of Dec 21). Impressions are still about 7,000 a week, so Google shows us but ranks us lower, and fewer people click.
- **News spikes fade.** Blog clicks fell from **131 to 64** between Nov 2 to 29 and Nov 30 to Dec 27. The largest single loss was the Panadería Don Tacho opening story (**41 clicks to 1**). Stories like that bring a burst of clicks that does not last.
- **Clicks by page type, last 90 days:** /biz **294** (52,310 imps, pos 9.2, CTR 0.56%) · /blog **270** (CTR 2.4%) · /events **148** · home **45** (pos 32) · /find **29** (7,466 imps) · /football **15** · /category **6** (4,364 imps, pos 28) · /news **2** · /map **1**.
- **Business pages are shown but rarely clicked.** /biz pages ranking 6 to 11 got **39,822 impressions and 0.43% CTR**. Pages ranking 11 to 20 got **0.18%**. **1,026 of 1,305** pages with impressions got **zero clicks** (33,924 impressions).
- **Paying members are on the zero-click list.** Hangar 7 (753 imps, 0 clicks), Eddie's Grill (581), Sweet Baking Co. (535), Wm. Rieck Plumbing (498), Taquería Don Tacho (484), The Morning Stop (448), Lompoc Valley Florist (323).
- **Category pages are getting worse.** Their average position dropped from **22.7 to 37.8** between the two 4-week windows, with **0 clicks** in the last 4 weeks.
- **Head terms are still beyond page 2:** "lompoc events" #22, "events in lompoc" #30, "things to do in lompoc" #35, "lompoc restaurants" #30, "lompoc hotels" #56, "plumber lompoc" #60, "electrician lompoc" #46.
- **Spanish pages:** 318 pages with impressions brought **23 clicks** from 3,069 impressions.

**Quick wins: "Lompoc + category" searches where we already rank 5 to 20** (95 such queries had 20+ impressions):
| Query | Imps (90d) | Pos | Our page |
|---|---|---|---|
| lompoc christmas parade (all variants) | ~1,540 | 6.7 to 9.7 | /events/318 (seasonal; set up for Dec 2027 now) |
| breakfast near me / breakfast lompoc / lompoc breakfast | 301 + 50 + 48 | 9.9 / 13.7 / 18.5 | /blog/best-breakfast-lompoc (not /find/breakfast) |
| lompoc football / score / score tonight | 132 + 124 + 152 | 9 to 10 | /football |
| stores in lompoc / lompoc stores | 94 + 90 | 12.5 / 15.9 | /find/shopping |
| grocery store lompoc / near me / lompoc grocery stores | 80 + 72 + 74 | 7 to 11 | /find/grocery |
| burgers lompoc ca | 81 | 16.3 | /find/burgers |
| oil change near me | 55 | 12.2 | /find/tires-and-oil-change (1,124 imps, 0 clicks) |
| lompoc events today | 51 | 14.3 | /events |
| lompoc news | 97 | 16.0 | /news |
| lompoc flower fields | 167 | 10.9 | /activities/lompoc-flower-fields |

People also search for a business by name plus "menu", for example "fatte's pizza lompoc menu" (68 imps, pos 11) and "coffee time lompoc menu" (56, pos 9.7). The name searches for Fatte's Pizza, in all spellings, total about **540 impressions at position 8 to 9 with 0 clicks**.

### Real-world action (taps on call, website, directions and map)
| Month | Engaged /biz views | Phone | Website | Directions | Map | **Actions** | On paying members |
|---|---|---|---|---|---|---|---|
| Aug | 1,919* | 4 | 11 | 2 | 2 | **19** | 5 |
| Sep | 4,232* | 9 | 23 | 6 | 1 | **39** | 10 |
| Oct | 1,164* | 12 | 24 | 8 | 2 | **46** | 12 |
| Nov | 325 | 41 | 15 | 4 | 5 | **65** | 30 |
| Dec (to 29th) | 341 | 18 | 12 | 3 | 1 | **34** | 7 |

\* Until Oct 17, /biz views were counted on the server, which included crawlers. Since then a browser beacon counts them, so views from before Oct 17 cannot be compared with later ones. The action counts were browser clicks the whole time and can be compared.

- **Action rate halved.** In the last 30 days, **35 actions on 353** engaged business-page views (**9.9%**). In the 30 days before, **64 on 323** (**19.8%**). Views held steady and actions fell.
- **Members get little.** In the last 30 days, the **23 paying listings** got **7 actions (0.3 per member)** and **107 engaged views**. Seven members had **0 to 1 views** in 30 days. Live Love Dance had **30 views and 0 actions** in 90 days.
- **Some taps are not tracked.** `social_click` and `reviews_click` are defined in `lib/analytics/events.ts`, but `components/business-social-links.tsx` renders plain links, so **0** of those taps have ever been recorded. Action events also do not record which page or section they came from, so we cannot say which surface produces the calls.
- **The Deals section is almost empty.** **3 live deals from 3 businesses**, **1 new deal in 30 days**, and **10 in 90 days**. That is too thin for a feed with "Deals" in the main nav.
- **What people visit (engaged views, last 90 days):** home 878, events 581, blog 384, listings 203, for-businesses 163, category 163, homes 139, deals 127, this-week 118, map 110, news 74.

### Network (links and referrals)
- **0 of 24 member websites link to us** (homepages checked Dec 29; one site did not answer). The "Find us on Lompoc Locals" badge already goes out in member emails (`lib/email.ts`), so the badge alone has not been enough to get links.
- **Other websites barely send visitors.** In 90 days, sites other than search engines and social media sent about **20 sessions** (Nextdoor 7, KSBY 3, Bizapedia 2, Bizprofile 2, and a few single visits). For comparison: Google **964 sessions**, Facebook (all domains) **~1,000**, Instagram **~350**, DuckDuckGo **201**, Bing **200**, Yahoo **126**.
- **AI answers are a new source.** **64 sessions** arrived tagged `chatgpt.com`, and a few came from Gemini and Perplexity.
- The GSC API has no Links report, so referring-domain counts need Andres's GSC login. The Dec 15 backlink targets in `docs/seo/backlinks-dec15.md` are still waiting for his approval.

### Site health (Dec 29)
- **Skipped `scripts/check-production.mjs`** because it writes a probe row to `analytics_events` and then deletes it, so it is not read-only. Instead, 22 key URLs were checked over HTTP. **All returned 200**, and an unknown /biz page correctly returned 404. Response times were 0.1 to 0.4 s, and 1.0 s for a cold `/`.
- **The homepage is heavy:** **700 KB of HTML** (/es: 717 KB) before images. The /directory page is 484 KB.
- **Sitemap:** 840 URLs (458 /biz, 239 /blog, 31 /find, 29 /activities, **25 /events**, 10 /category), with 1,204 hreflang tags. Google read it on Dec 29 with no errors. Past events drop out of the sitemap even though GSC shows **238 event pages** with impressions.

---

## 2. What it means (in one paragraph)

Google is showing us 4 times more than in the summer. Few of those impressions turn into clicks, and fewer of those visits turn into calls or trips. Members, the people paying $39.99, got 0.3 actions each last month. No one outside search and social links to us, and that includes our own members. Paid upgrades went from 10 to 11 a month in Aug and Sep to 1 in Oct, 1 in Nov and 3 in Dec. MRR is **$939.78** from **22 active paid plans** (21 Growth, 1 Plus), plus 1 past due. The revamp should do three things, in this order: (a) make every business page produce calls and visits, (b) turn the directory into pages that rank and stay ranked, and (c) make each member page bring them proof they can see.

---

## 3. Three quick wins (one week, one build)

**1. Action bar and full tracking on every /biz page** (impact: real-world action)
- **What:** A sticky bar on phones with Call, Directions and Website buttons, an "Open now / Closes at" line, and the live deal if there is one.
- **Tracking fixes:** Wire `social_click` and `reviews_click` in `business-social-links.tsx` (0 recorded ever). Add a `from` prop to every action (sticky bar, header, map card, search result).
- **Why:** The action rate fell from 19.8% to 9.9% while views held steady. We cannot fix what we cannot see by surface.
- **Build note:** The page stays ISR. The bar is a client island and reads no cookies.
- **Goal:** Back to 20%+ actions per engaged view within 30 days, and members above 1 action each a month.

**2. Rewrite titles and descriptions for zero-click /biz pages, members first** (impact: SEO, then action)
- **Who:** Start with the 7 members on the zero-click list (3,622 impressions, 0 clicks). Then do the top 100 /biz pages ranking 6 to 11 (39,822 impressions at 0.43% CTR).
- **What:** Lead with what the searcher wants: "Menu, Hours & Phone", "Open today until 8", or the live deal. "Menu" searches already appear for Fatte's Pizza and Coffee Time.
- **Alcohol rule:** Keep alcohol out of titles and descriptions. For Hangar 7, lead with food and events.
- **How:** Data-only change through `seo_descriptor` where possible, so most of it needs no build.
- **Goal:** /biz CTR at position 6 to 11 from 0.43% to 1%+. That is about 230 more clicks per 90 days at today's impressions.

**3. Point the "Lompoc + category" quick-win queries at the best page** (impact: SEO)
- **Breakfast:** Link /find/breakfast from the breakfast blog, and the blog from the hub. Google ranks the blog (301 imps) and not the hub, so let the blog carry members.
- **Find hubs:** Give /find/grocery, /find/shopping, /find/burgers and /find/tires-and-oil-change (1,124 imps, 0 clicks) a short answer at the top: count, open now, and members first. Add internal links from the homepage and the related blog posts.
- **Football:** Add "Score tonight" to the /football title (396 imps at position 9 to 10).
- **Goal:** Move 5 of these 10 queries into the top 5 within 6 weeks. Measure in the weekly scoreboard.

---

## 4. The 2027 revamp, in phases

Ranked by impact on (a) real-world actions for businesses, (b) SEO/discovery, (c) members/revenue. Every phase follows the standing rules: pages stay ISR, no cookies in shared server components, one push per finished phase, a local `npm run build` before any push, and shipping only after Andres says yes.

### Phase 1 (January): business pages that produce visits (a, c)
- Ship quick wins 1 and 2. Then rebuild the /biz layout around the action: photos, open now, Call/Directions/Website, menu or services, and the deal or latest announcement.
- **Member dashboard and the automatic monthly report** show calls, directions and website taps as the main number. Growth is sold on that proof. Measured: 0.3 actions per member per month today.
- **Members first everywhere a listing appears:** search, /find, /category, map cards.
- **Data at 10x:** every count is computed per business from events, never typed by hand.

### Phase 2 (February to March): the directory as the SEO engine (b)
- **One hub per Lompoc search.** Today /category, /find and /activities split the same intent. /category sits at position 37.8 with 0 clicks in 4 weeks. Pick one canonical hub per "Lompoc + word". Redirect or noindex the duplicates. Generate hubs from the data, so 10x more businesses means more and better hubs with no hand work.
- **Evergreen over spikes.** Blog clicks halved once news stories aged. Every news story links into a lasting hub: the business page, the category hub, the event series. Recurring events (parade, farmers market at position 30, pumpkin patch, flower fields) get one permanent page per series that keeps its rank year to year. The parade alone had about 1,540 impressions.
- **Events archive.** Keep past events reachable and linked from their series page, instead of dropping out of the sitemap (25 in the sitemap, 238 with impressions).
- **Head terms:** "things to do in lompoc" (#35), "lompoc restaurants" (#30), "lompoc events" (#22). Each one gets one strong page with members on top.
- **Spanish:** 23 clicks from 318 pages. Keep /es as is and measure it. Do not grow it until the English hubs rank.

### Phase 3 (March to April): the network (b, c)
- **Give members a reason to link.** 0 of 24 link back, even with the badge in their emails. Offer an embeddable "Find us on Lompoc Locals" card that shows their live hours, latest deal and a link. It works like a widget on their site, so it earns a real link from every member.
- **Start with sites we can change ourselves:** GL Painting and Valley Embroidery are Kreatip or Andres sites. Add the link this week. It costs no build here.
- **Citations:** Google Business Profile for Lompoc Locals, Bing Webmaster Tools, Chamber of Commerce listing, Nextdoor business page. Nextdoor already sends 7 sessions in 90 days without trying.
- **Backlink asks:** the four Dec 15 targets (Lompoc Trails, Supervisor Hartmann, Noozhawk/Lompoc Record, Historical Society) go out only on Andres's yes.
- **AI answers:** 64 sessions from chatgpt.com. Keep clear facts and FAQ blocks on hubs so AI answers cite us.

### Phase 4 (Q2): the 2027 homepage and the member offer (c, a)
- **Rebuild the homepage** on Mockup A, "Lompoc, live" (`docs/revamp/README.md`, Nov 19). Show what is open now, this week's events, and the members front row. It is the most visited page (878 engaged views in 90 days), but it ranks at position 32 and is 700 KB. Target under 250 KB of HTML.
- **Change the Deals nav.** With 3 live deals, a "Deals" tab shows a gap. Fold deals into one "What's new from members" stream (deals plus announcements) until supply grows. This follows the rule to show only what we have.
- **Growth pitch:** "people tapped Call on your page N times this month" plus the embed. The member report and the action numbers from Phase 1 give the proof. Never framed as free.

### How we measure (weekly, `scripts/scoreboard.mjs`)
| Metric | Today | End of Q1 2027 goal |
|---|---|---|
| Google clicks/week | 39 | 120+ (back above the Nov 2 peak) |
| Action rate per engaged /biz view | 9.9% | 20% |
| Actions per paying member/month | 0.3 | 2+ |
| Member sites linking to us | 0 of 24 | 8+ |
| Category/hub clicks (4 weeks) | 0 | 50+ |

---

## Notes and limits
- The "prior 90 days" window has only 55 days of GSC data (the property data starts Aug 5). The growth numbers are real but the windows are not equal.
- Query-level GSC rows leave out anonymized queries, so query clicks add up to less than the 839 total.
- The member link check read homepage HTML only. A site built in JavaScript could have a link the check missed.
- No alcohol promotion anywhere in this plan. Liquor-store and bar pages keep their listings but are never featured.
