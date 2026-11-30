// Week 49 claim-invite batch (Joda's Monday routine, Nov 30 2026): 7 invites + 1 follow-up.
// Builds the branded HTML + plain text for each draft and writes scratchpad/w49-drafts.json;
// post-w49.py then POSTs them to Orchestra (/api/bot/drafts) where Andres approves each one.
//   node --env-file=.env.local scripts/outreach/claim-batch-w49.mjs
import crypto from "node:crypto"
import fs from "node:fs"

const WEEK = "lompoc-locals-w49"
const unsub = (e) => crypto.createHmac("sha256", process.env.AUTH_SECRET || "").update(e.trim().toLowerCase()).digest("base64url").slice(0, 24)
const utm = (c) => `utm_source=${WEEK}&utm_medium=email&utm_campaign=${c}`
const B = "https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com"
const LOGO = `${B}/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png`
const MEMBERS = "Santa Robin, Panadería Don Tacho, Clark Builders and Vargas Jewelers"

const INVITES = [
  { slug: "altered-aesthetics-beauty-lounge", name: "Altered Aesthetics Beauty Lounge", email: "alteredaestheticsbeautylounge@gmail.com",
    photo: `${B}/biz-photos/altered-aesthetics-beauty-lounge/467e0ed530.jpg`, kind: "a beauty studio",
    onpage: "your brow and semi-permanent makeup work, your lash services, your address on East Ocean Avenue, your phone and your Instagram",
    search: "microblading, brows, lashes or permanent makeup", spot: "your studio photos", news: "new services, openings in your book and seasonal specials" },
  { slug: "surf-connection", name: "Surf Connection", email: "info@surfconnection.net",
    photo: `${B}/covers/1776640842942-mdaui7.jpeg`, kind: "a surf and skate shop",
    onpage: "your story since 1986, your surf and skate gear, your hours, your address on North H Street, your phone and your website",
    search: "surf shop, skate shop, skateboards or wetsuits", spot: "your shop photos", news: "new boards, brand drops and holiday specials" },
  { slug: "plus-property-management-lompoc", name: "Plus Property Management", email: "lompocoffice@plusmanagement.net",
    photo: `${B}/biz-photos/plus-property-management-lompoc/1f37ddfc46.jpg`, kind: "a property management office",
    onpage: "your rental management since 1983, your Lompoc office on North H Street, your phone and your website",
    search: "rentals, apartments for rent or property management", spot: "your office and property photos", news: "new rentals, open houses and owner news" },
  { slug: "california-west", name: "California-West", email: "lompoc@california-west.com",
    photo: null, kind: "a rentals and management office",
    onpage: "your apartments and rental homes since 1975, your Lompoc office on East Walnut Avenue, your phone and your website",
    search: "apartments, rental homes or property management", spot: "your property photos", news: "new rentals, open houses and owner news" },
  { slug: "vtc-enterprises", name: "VTC Enterprises", email: "vtcinfo@vtc-sm.org",
    photo: `${B}/biz-photos/vtc-enterprises/34670c5082.jpg`, kind: "a nonprofit like yours",
    onpage: "your mission, your Lompoc location on North I Street, your phone and your website",
    search: "disability services, job programs, lawn care or janitorial services", spot: "your program photos", news: "fundraisers, hiring days and the services your crews offer" },
  { slug: "achievement-house", name: "Achievement House", email: "info@achievementhouse.org",
    photo: `${B}/covers/1776639987201-bh50v0.jpeg`, kind: "a nonprofit like yours",
    onpage: "your mission, your Lompoc location on East Chestnut Avenue, your phone and your website",
    search: "disability services, job training or community programs", spot: "your program photos", news: "fundraisers, events and the services you offer" },
  { slug: "st-mary-s-episcopal-church", name: "St. Mary's Episcopal Church", email: "churchoffice@stmaryslompoc.org",
    photo: `${B}/biz-photos/st-mary-s-episcopal-church/146a53dba2.jpg`, kind: "a parish",
    onpage: "your Sunday services, your address on Harris Grade Road, your phone and your website. This Saturday's Holiday Crafts Bazaar at St. Mary's is on the site too: https://www.lompoclocals.com/events/392",
    search: "church, Sunday service or holiday events", spot: "your church photos", news: "services, concerts, bazaars and community meals" },
]

function invite(b) {
  const page = `https://www.lompoclocals.com/biz/${b.slug}?${utm("claim-invite")}`
  const claim = `https://www.lompoclocals.com/signup?claim=${b.slug}&plan=standard&email=${encodeURIComponent(b.email)}&${utm("claim-invite")}`
  const guide = `https://www.lompoclocals.com/partners?${utm("claim-invite")}`
  const un = `https://www.lompoclocals.com/api/unsubscribe?e=${encodeURIComponent(b.email)}&t=${unsub(b.email)}`
  const onpageHtml = b.onpage.replace(/https:\/\/\S+/g, (u) => `<a href="${u}" style="color:#650C75; font-weight:700;">${u.replace("https://www.", "")}</a>`)
  const html = `<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
  <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;"><img src="${LOGO}" alt="Lompoc Locals" width="180" height="117" style="display:inline-block;"></div>
  <div style="height:6px; background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
  <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
    <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800;">${b.name} is on Lompoc Locals.</h1>
    <div style="height:3px; width:52px; background:#EFC618; border-radius:2px; margin:0 0 18px;"></div>
    ${b.photo ? `<a href="${page}" style="display:block; margin:0 0 16px;"><img src="${b.photo}" alt="${b.name} on Lompoc Locals" width="510" style="display:block; width:100%; max-width:510px; height:auto; border-radius:12px;"></a>` : ""}
    <p style="color:#444; line-height:1.6; margin:0 0 14px;">We built you a page on <strong>Lompoc Locals</strong>, the #1 local hub in Lompoc, where neighbors find local businesses, read local news and see what's happening in town each week. Your page is live now with ${onpageHtml}. <a href="${page}" style="color:#650C75; font-weight:700;">Take a look</a>. Anything you want changed, just reply and we'll fix it the same day.</p>
    <p style="color:#444; line-height:1.6; margin:0 0 18px;">Local businesses like <strong>${MEMBERS}</strong> are already members, with the partner badge, a spot in the homepage member rail, and their business in front of neighbors every week.</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 22px; border-collapse:separate; border-spacing:8px;">
      <tr><td style="background:linear-gradient(135deg,#650C75 0%,#8a1aa0 100%); background-color:#650C75; border-radius:12px; padding:20px; text-align:center;"><div style="font-size:40px; font-weight:800; color:#EFC618; line-height:1;">250,000+</div><div style="font-size:14px; color:#fff; line-height:1.4; margin-top:6px;">views on Lompoc Locals posts since launch<br><span style="color:#e8d9ee; font-size:12px;">Instagram · Facebook · TikTok</span></div></td></tr>
      <tr><td style="background:#0B992F; border-radius:12px; padding:16px; text-align:center;"><div style="font-size:30px; font-weight:800; color:#fff;">22</div><div style="font-size:13px; color:#e3f5e8; line-height:1.4;">Lompoc businesses are members today</div></td></tr>
    </table>
    <div style="background:#F7F3E9; border:1px solid #E9DFC2; border-radius:12px; padding:20px 22px; margin:0 0 22px;">
      <div style="font-size:12px; font-weight:700; letter-spacing:0.06em; text-transform:uppercase; color:#650C75; margin:0 0 8px;">Growth membership, built for ${b.kind}</div>
      <ul style="color:#444; line-height:1.7; margin:0 0 14px; padding-left:20px;">
<li style="margin-bottom:6px;"><strong>Show up first</strong> when neighbors in Lompoc and Vandenberg Village search ${b.search}.</li>
<li style="margin-bottom:6px;"><strong>A Member Spotlight video</strong> made from ${b.spot}, on our Instagram, TikTok and Facebook.</li>
<li style="margin-bottom:6px;"><strong>Your news, town-wide.</strong> Post ${b.news} and it lands in the deals feed <em>and</em> the Monday email.</li>
<li style="margin-bottom:6px;"><strong>The Official Partner badge</strong> on your page.</li>
<li style="margin-bottom:0px;"><strong>See your numbers:</strong> page visits, calls and website clicks every week.</li>
</ul>
      <p style="color:#1a1a1a; line-height:1.6; margin:0 0 12px; font-size:14px;"><strong style="font-size:19px; color:#650C75;">$39.99</strong>/month, cancel anytime. Claim the page, set a password, add a card: about three minutes.</p>
      <p style="margin:0;"><a href="${claim}" style="display:inline-block; background:#650C75; color:#ffffff; padding:13px 24px; border-radius:8px; text-decoration:none; font-weight:600;">Claim your page &amp; become a member</a></p>
    </div>
    <p style="color:#444; line-height:1.6; margin:0 0 16px;"><strong>Week one, once you're in:</strong> your Member Spotlight video from ${b.spot}, and your first post in the Monday email. Just reply and we'll set it up with you.</p>
    <p style="color:#444; line-height:1.6; margin:0 0 16px;">Everything the platform does for ${b.kind} is in the <a href="${guide}" style="color:#650C75; font-weight:700;">partner guide</a>.</p>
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

Local businesses like ${MEMBERS} are already members.

250,000+ views on Lompoc Locals posts since launch (Instagram, Facebook, TikTok). 22 Lompoc businesses are members today.

Growth membership, built for ${b.kind}:
- Show up first when neighbors in Lompoc and Vandenberg Village search ${b.search}.
- A Member Spotlight video made from ${b.spot}, on our Instagram, TikTok and Facebook.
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

// Follow-up: Vandenberg Village Lions Club (reply sent Nov 23, 4 opens, page still unclaimed; bazaar is Saturday).
function lionsFollowup() {
  const email = "rghormley27@icloud.com"
  const claim = `https://www.lompoclocals.com/signup?claim=vandenberg-village-lions-club&email=${encodeURIComponent(email)}&${utm("claim-followup")}`
  const ev = `https://www.lompoclocals.com/events/392?${utm("claim-followup")}`
  const page = `https://www.lompoclocals.com/biz/vandenberg-village-lions-club?${utm("claim-followup")}`
  const un = `https://www.lompoclocals.com/api/unsubscribe?e=${encodeURIComponent(email)}&t=${unsub(email)}`
  const p = (s) => `<p style="color:#444; line-height:1.6; margin:0 0 14px;">${s}</p>`
  const html = `<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
  <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;"><img src="${LOGO}" alt="Lompoc Locals" width="180" height="117" style="display:inline-block;"></div>
  <div style="height:6px; background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
  <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
    <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800;">The bazaar is Saturday. Your club page is ready to take over.</h1>
    <div style="height:3px; width:52px; background:#EFC618; border-radius:2px; margin:0 0 18px;"></div>
    ${p(`Hi Robin, quick one before the weekend. The Holiday Crafts Bazaar is live on Lompoc Locals and went out in our holiday calendar video this morning, so neighbors are seeing it all week: <a href="${ev}" style="color:#650C75; font-weight:700;">lompoclocals.com/events/392</a>.`)}
    ${p(`The <a href="${page}" style="color:#650C75; font-weight:700;">Vandenberg Village Lions Club page</a> is still waiting for the club to claim it. Claiming takes about two minutes and lets you add photos, future fundraisers and meeting notes yourselves:`)}
    <p style="margin:0 0 18px;"><a href="${claim}" style="display:inline-block; background:#650C75; color:#ffffff; padding:13px 24px; border-radius:8px; text-decoration:none; font-weight:600;">Claim the club page</a></p>
    ${p(`If Saturday goes well and you'd like photos from the bazaar on the page afterwards, just reply with a few and we'll add them the same day. Good luck with the sale.`)}
    <p style="color:#888; margin:16px 0 0;">&mdash; The Lompoc Locals team · hello@lompoclocals.com</p>
    <div style="margin-top:26px; padding-top:18px; border-top:1px solid #eee; text-align:center;">
      <div style="font-size:14px; font-weight:700; color:#650C75;">lompoclocals.com</div>
      <div style="font-size:11px; color:#aaa; margin-top:12px; line-height:1.5;"><a href="${un}" style="color:#aaa; text-decoration:underline;">Unsubscribe</a> &mdash; or reply &ldquo;unsubscribe&rdquo;.<br>Lompoc Locals · PO Box 880, Lompoc, CA 93438</div>
    </div>
  </div>
</div>`
  const text = `Hi Robin, quick one before the weekend. The Holiday Crafts Bazaar is live on Lompoc Locals and went out in our holiday calendar video this morning, so neighbors are seeing it all week: ${ev}

The Vandenberg Village Lions Club page is still waiting for the club to claim it. Claiming takes about two minutes and lets you add photos, future fundraisers and meeting notes yourselves: ${claim}

If Saturday goes well and you'd like photos from the bazaar on the page afterwards, just reply with a few and we'll add them the same day. Good luck with the sale.

The Lompoc Locals team · hello@lompoclocals.com
Unsubscribe: ${un}`
  return { topic: "claim_followup", to_email: email, subject: "Re: Holiday Craft Bazaar - December 5", body_html: html, body_text: text, inbox_item_id: 363 }
}

const drafts = [...INVITES.map(invite), lionsFollowup()]
fs.writeFileSync("scratchpad/w49-drafts.json", JSON.stringify(drafts, null, 1))
console.log(drafts.length, "drafts written:", drafts.map((d) => `${d.topic} → ${d.to_email}`).join("\n"))
