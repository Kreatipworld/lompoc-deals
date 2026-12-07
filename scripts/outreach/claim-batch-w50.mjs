// Week 50 claim-invite batch (Joda's Monday routine, Dec 7 2026): 8 invites, no follow-ups
// (last week's 8 drafts were all rejected, the only sent thread, the Lions Club, had its follow-up rejected too).
// New hook this week: the "New on Lompoc Locals" announcement video, which converted a member on Dec 6.
//   node --env-file=.env.local scripts/outreach/claim-batch-w50.mjs   → scratchpad/w50-drafts.json
//   python3 scripts/outreach/post-drafts.py scratchpad/w50-drafts.json → Orchestra drafts (Andres approves each)
import crypto from "node:crypto"
import fs from "node:fs"

const WEEK = "lompoc-locals-w50"
const unsub = (e) => crypto.createHmac("sha256", process.env.AUTH_SECRET || "").update(e.trim().toLowerCase()).digest("base64url").slice(0, 24)
const utm = (c) => `utm_source=${WEEK}&utm_medium=email&utm_campaign=${c}`
const B = "https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com"
const LOGO = `${B}/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png`
const MEMBERS = "Eddie's Grill, Taqueria Don Tacho, Vargas Jewelers and Hangar 7 Social House"
const MEMBER_COUNT = 23

const INVITES = [
  { slug: "velvet-movement-academy", name: "Velvet Movement Dance & Cheer Academy", email: "velvetmovement805@gmail.com",
    photo: `${B}/biz-photos/velvet-movement-academy/team-navy-wall-XJ2WYnHGxcqQcNbsDhYZlfXl1QEwDd.jpg`, kind: "a dance and cheer academy",
    onpage: "your classes from Tiny Movers to adult, your all-star cheer teams, your Winter Recital on Dec 19 and 20, your Old Town address on West Ocean Avenue, your Instagram and your Facebook",
    search: "dance classes, cheer, ballet or hip hop for kids", spot: "your studio and stage photos", news: "recital tickets, spring registration and summer camps",
    extra: `Your announcement video went out Saturday on our Instagram, Facebook and TikTok and passed <strong>2,200 views</strong> over the weekend: <a href="https://www.instagram.com/reel/DgnmHmgzl2Y/" style="color:#650C75; font-weight:700;">watch it here</a>.`,
    extraText: "Your announcement video went out Saturday on our Instagram, Facebook and TikTok and passed 2,200 views over the weekend: https://www.instagram.com/reel/DgnmHmgzl2Y/" },
  { slug: "lompoc-concert-association", name: "Lompoc Concert Association", email: "lompocconcertinfo@gmail.com",
    photo: `${B}/biz-photos/lompoc-concert-association/shelby-means.jpg`, kind: "a concert series like yours",
    onpage: "your 75-year story, your 2026–27 season, your concerts at First United Methodist Church, your phone and your website",
    search: "concerts, live music or things to do this weekend", spot: "your concert photos", news: "each concert, tickets and season memberships" },
  { slug: "hodges-automotive", name: "Hodges Automotive", email: "hodges807@gmail.com",
    photo: `${B}/biz-photos/hodges-automotive/8748c24a3e.jpg`, kind: "an auto repair shop",
    onpage: "your AAA-approved shop serving Lompoc since 1970, your address on East Chestnut Avenue, your phone, your website and your Facebook",
    search: "auto repair, mechanic, brakes or check engine light", spot: "your shop photos", news: "seasonal service specials and shop news" },
  { slug: "mikes-trains-hobbies", name: "Mike's Trains and Hobbies", email: "marplemike946@yahoo.com",
    photo: `${B}/covers/1776638737423-73r73y.jpeg`, kind: "a hobby shop",
    onpage: "your model-train parts and hobby stock, your address on South H Street, your phone, your website and your Facebook",
    search: "model trains, hobby shop or train parts", spot: "your shop photos", news: "new arrivals, holiday hours and train shows" },
  { slug: "old-town-kitchen-bar", name: "Old Town Kitchen & Bar", email: "vegas_1107@yahoo.com",
    photo: `${B}/biz-photos/old-town-kitchen-bar/c6478341c2.jpg`, kind: "a family restaurant",
    onpage: "your menu highlights, your seven-day hours, your address on East Ocean Avenue, your phone, your website and your Instagram",
    search: "dinner, lunch or restaurants in Old Town", spot: "your dish and dining-room photos", news: "specials, holiday menus and live-music nights" },
  { slug: "glazes-smokehouse-bbq", name: "Glaze's Smokehouse and BBQ", email: "glazebbq@gmail.com",
    photo: `${B}/biz-photos/glazes-smokehouse-bbq/bb31e2a53e.jpg`, kind: "a barbecue smokehouse",
    onpage: "your brisket, pulled pork, ribs and tri-tip, your address on North H Street, your phone, your website, your Instagram and your Facebook",
    search: "BBQ, brisket, catering or lunch downtown", spot: "your smoker and plate photos", news: "daily specials, sell-outs and catering for holiday parties" },
  { slug: "florianos-mexican-food", name: "Floriano's Mexican Food", email: "florianos805@gmail.com",
    photo: `${B}/biz-photos/florianos-mexican-food/6ba5de8e1a.jpg`, kind: "a restaurant and carnicería",
    onpage: "your tacos, burritos and carnicería counter, your address on North H Street, your phone and your website",
    search: "tacos, Mexican food or carnicería", spot: "your food photos", news: "specials, holiday orders and tamales season" },
  { slug: "lompoc-theatre", name: "Lompoc Theatre Project", email: "info@lompoctheatre.org",
    photo: `${B}/biz-photos/lompoc-theatre/theatre_2-SHhfMIq9KrZeG9UreqT1lzt54UBmH6.jpg`, kind: "a nonprofit like yours",
    onpage: "the restoration story of the 1927 theatre, your address on North H Street, your phone, your website and your Facebook",
    search: "the Lompoc Theatre, events downtown or ways to donate", spot: "your theatre and restoration photos", news: "fundraisers, tours, milestones and volunteer days" },
]

function invite(b) {
  const page = `https://www.lompoclocals.com/biz/${b.slug}?${utm("claim-invite")}`
  const claim = `https://www.lompoclocals.com/signup?claim=${b.slug}&plan=standard&email=${encodeURIComponent(b.email)}&${utm("claim-invite")}`
  const guide = `https://www.lompoclocals.com/partners?${utm("claim-invite")}`
  const un = `https://www.lompoclocals.com/api/unsubscribe?e=${encodeURIComponent(b.email)}&t=${unsub(b.email)}`
  const P = (s) => `<p style="color:#444; line-height:1.6; margin:0 0 14px;">${s}</p>`
  const html = `<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
  <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;"><img src="${LOGO}" alt="Lompoc Locals" width="180" height="117" style="display:inline-block;"></div>
  <div style="height:6px; background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
  <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
    <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800;">${b.name} is on Lompoc Locals.</h1>
    <div style="height:3px; width:52px; background:#EFC618; border-radius:2px; margin:0 0 18px;"></div>
    ${b.photo ? `<a href="${page}" style="display:block; margin:0 0 16px;"><img src="${b.photo}" alt="${b.name} on Lompoc Locals" width="510" style="display:block; width:100%; max-width:510px; height:auto; border-radius:12px;"></a>` : ""}
    ${P(`We built you a page on <strong>Lompoc Locals</strong>, the #1 local hub in Lompoc, where neighbors find local businesses, read local news and see what's happening in town each week. Your page is live now with ${b.onpage}. <a href="${page}" style="color:#650C75; font-weight:700;">Take a look</a>. Anything you want changed, just reply and we'll fix it the same day.`)}
    ${b.extra ? P(b.extra) : ""}
    ${P(`Local businesses like <strong>${MEMBERS}</strong> are already members, with the partner badge, a spot in the homepage member rail, and their business in front of neighbors every week.`)}
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px; border-collapse:separate; border-spacing:8px;">
      <tr><td style="background:linear-gradient(135deg,#650C75 0%,#8a1aa0 100%); background-color:#650C75; border-radius:12px; padding:20px; text-align:center;"><div style="font-size:40px; font-weight:800; color:#EFC618; line-height:1;">250,000+</div><div style="font-size:14px; color:#fff; line-height:1.4; margin-top:6px;">views on Lompoc Locals posts since launch<br><span style="color:#e8d9ee; font-size:12px;">Instagram · Facebook · TikTok</span></div></td></tr>
      <tr><td style="background:#0B992F; border-radius:12px; padding:16px; text-align:center;"><div style="font-size:30px; font-weight:800; color:#fff;">${MEMBER_COUNT}</div><div style="font-size:13px; color:#e3f5e8; line-height:1.4;">Lompoc businesses are members today</div></td></tr>
    </table>
    <div style="background:#F7F3E9; border:1px solid #E9DFC2; border-radius:12px; padding:20px 22px; margin:0 0 22px;">
      <div style="font-size:12px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#650C75; margin:0 0 8px;">Growth membership, built for ${b.kind}</div>
      <ul style="color:#444; line-height:1.7; margin:0 0 14px; padding-left:20px;">
<li style="margin-bottom:6px;"><strong>A "New on Lompoc Locals" announcement video</strong> about your business the week you join, made from ${b.spot}, on our Instagram, TikTok and Facebook.</li>
<li style="margin-bottom:6px;"><strong>Show up first</strong> when neighbors in Lompoc and Vandenberg Village search ${b.search}.</li>
<li style="margin-bottom:6px;"><strong>Your news, town-wide.</strong> Post ${b.news} and it lands in the deals feed <em>and</em> the Monday email.</li>
<li style="margin-bottom:6px;"><strong>The Official Partner badge</strong> on your page.</li>
<li style="margin-bottom:0px;"><strong>See your numbers:</strong> page visits, calls and website clicks every week.</li>
</ul>
      <p style="color:#1a1a1a; line-height:1.6; margin:0 0 12px; font-size:14px;"><strong style="font-size:19px; color:#650C75;">$39.99</strong>/month, cancel anytime. Claim the page, set a password, add a card: about three minutes.</p>
      <p style="margin:0;"><a href="${claim}" style="display:inline-block; background:#650C75; color:#ffffff; padding:13px 24px; border-radius:8px; text-decoration:none; font-weight:600;">Claim your page &amp; become a member</a></p>
    </div>
    ${P(`Everything the platform does for ${b.kind} is in the <a href="${guide}" style="color:#650C75; font-weight:700;">partner guide</a>.`)}
    <p style="color:#888; margin:16px 0 0;">&mdash; The Lompoc Locals team · hello@lompoclocals.com</p>
    <div style="margin-top:26px; padding-top:18px; border-top:1px solid #eee; text-align:center;">
      <div style="font-size:14px; font-weight:700; color:#650C75;">lompoclocals.com</div>
      <div style="font-size:12px; color:#999; margin-top:2px;">community &amp; communication for Lompoc, California</div>
      <div style="font-size:11px; color:#aaa; margin-top:12px; line-height:1.5;">You're getting this because ${b.name} is listed on Lompoc Locals. <a href="${un}" style="color:#aaa; text-decoration:underline;">Unsubscribe</a> &mdash; or reply &ldquo;unsubscribe&rdquo;.<br>Lompoc Locals · PO Box 880, Lompoc, CA 93438</div>
    </div>
  </div>
</div>`
  const text = `${b.name} is on Lompoc Locals.

We built you a page on Lompoc Locals, the #1 local hub in Lompoc. It's live now with ${b.onpage}: ${page}
Anything you want changed, just reply and we'll fix it the same day.
${b.extraText ? "\n" + b.extraText + "\n" : ""}
Local businesses like ${MEMBERS} are already members.

250,000+ views on Lompoc Locals posts since launch (Instagram, Facebook, TikTok). ${MEMBER_COUNT} Lompoc businesses are members today.

Growth membership, built for ${b.kind}:
- A "New on Lompoc Locals" announcement video about your business the week you join, made from ${b.spot}, on our Instagram, TikTok and Facebook.
- Show up first when neighbors in Lompoc and Vandenberg Village search ${b.search}.
- Your news, town-wide. Post ${b.news} and it lands in the deals feed and the Monday email.
- The Official Partner badge on your page.
- See your numbers: page visits, calls and website clicks every week.

$39.99/month, cancel anytime. Claim your page and become a member (about three minutes): ${claim}

Partner guide: ${guide}

The Lompoc Locals team · hello@lompoclocals.com
Unsubscribe: ${un}
Lompoc Locals · PO Box 880, Lompoc, CA 93438`
  return { topic: "claim_invite", to_email: b.email, subject: `${b.name} is on Lompoc Locals`, body_html: html, body_text: text }
}

const drafts = INVITES.map(invite)
fs.mkdirSync("scratchpad", { recursive: true })
fs.writeFileSync("scratchpad/w50-drafts.json", JSON.stringify(drafts, null, 1))
console.log(drafts.length, "drafts written:", drafts.map((d) => `${d.topic} → ${d.to_email}`).join("\n"))
