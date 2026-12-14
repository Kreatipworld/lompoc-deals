// Week 51 (Dec 14 2026): short "you were in this weekend's Route video" notes to the non-member stops that have an
// email (Andres, Dec 9: weekly claim batch stopped; video first, a short note only to businesses we just featured).
// Same shape as draft #160 (Velvet Movement). Skipped: Glaze's (declined), La Botte / Central Coast Collectibles /
// Jupiter's Spark (no email, email-only rule).
//   node --env-file=.env.local scripts/outreach/featured-notes-w51.mjs   → scratchpad/w51-notes.json
//   python3 scripts/outreach/post-drafts.py scratchpad/w51-notes.json    → Orchestra drafts (Andres approves each)
import crypto from "node:crypto"
import fs from "node:fs"

const WEEK = "lompoc-locals-w51"
const unsub = (e) => crypto.createHmac("sha256", process.env.AUTH_SECRET || "").update(e.trim().toLowerCase()).digest("base64url").slice(0, 24)
const utm = (c) => `utm_source=${WEEK}&utm_medium=email&utm_campaign=${c}`
const B = "https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com"
const LOGO = `${B}/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png`
const DINNER = { name: "Weekend Dinner Route", reel: "https://www.instagram.com/reel/Dg3ZfYWMYvS/", page: "https://www.lompoclocals.com/find/weekend-dinner-route",
  reach: "passed <strong>2,100 views</strong> and drew 11 comments over the weekend", reachText: "passed 2,100 views and drew 11 comments over the weekend" }
const SHOP = { name: "Weekend Shopping Route", reel: "https://www.instagram.com/reel/Dg3YB7-Ba5p/", page: "https://www.lompoclocals.com/find/weekend-shopping-route",
  reach: "went out Saturday on our Instagram, Facebook and TikTok", reachText: "went out Saturday on our Instagram, Facebook and TikTok" }

const NOTES = [
  { slug: "dong-hae-sushi", name: "Dong Hae Sushi", team: "Dong Hae team", email: "donghae600@yahoo.com", route: DINNER, stop: "stop 4 of 8",
    photo: `${B}/covers/1776641217978-2pulgt.jpeg`, onpage: "your rolls and teriyaki, your hours, your North H Street address, your phone and your website",
    own: "post specials and holiday hours yourself, see your weekly numbers, carry the Official Partner badge" },
  { slug: "valle-eatery-bar", name: "Valle Eatery & Bar", team: "Valle Eatery team", email: "valle@hiltongardeninnlompoc.com", route: DINNER, stop: "stop 2 of 8",
    photo: `${B}/biz-photos/valle-eatery-bar/e87a0ae690.jpg`, onpage: "your seasonal menu and patio, your hours, your North H Street address, your phone, your website and your socials",
    own: "post your menu changes and events yourself, see your weekly numbers, carry the Official Partner badge" },
  { slug: "rdl-clothing", name: "RDL Clothing", team: "RDL team", email: "rdlts567@gmail.com", route: SHOP, stop: "stop 3 of 6",
    photo: `${B}/biz-photos/rdl-clothing/d7ad94c220.jpg`, onpage: "your custom streetwear, screen printing and embroidery, your hours, your North H Street address, your phone, your website and your socials",
    own: "post new drops and holiday hours yourself, see your weekly numbers, carry the Official Partner badge" },
]

function note(b) {
  const page = `https://www.lompoclocals.com/biz/${b.slug}?${utm("featured-note")}`
  const claim = `https://www.lompoclocals.com/signup?claim=${b.slug}&plan=standard&email=${encodeURIComponent(b.email)}&${utm("featured-note")}`
  const route = `${b.route.page}?${utm("featured-note")}`
  const un = `https://www.lompoclocals.com/api/unsubscribe?e=${encodeURIComponent(b.email)}&t=${unsub(b.email)}`
  const P = (s) => `<p style="color:#444; line-height:1.6; margin:0 0 14px;">${s}</p>`
  const BTN = (href, label) => `<p style="margin:0 0 18px;"><a href="${href}" style="display:inline-block; background:#650C75; color:#ffffff; font-weight:700; padding:12px 20px; border-radius:10px; text-decoration:none;">${label}</a></p>`
  const html = `<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
  <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;"><img src="${LOGO}" alt="Lompoc Locals" width="180" height="117" style="display:inline-block;"></div>
  <div style="height:6px; background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
  <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
    <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800;">${b.name} is in this weekend's ${b.route.name}.</h1>
    <div style="height:3px; width:52px; background:#EFC618; border-radius:2px; margin:0 0 18px;"></div>
    ${P(`Hi ${b.team},`)}
    ${P(`We featured <strong>${b.name}</strong> on Lompoc Locals this weekend as ${b.stop} on our ${b.route.name} video, a satellite drive down H Street with each stop's photo and hours. It ${b.route.reach}.`)}
    ${BTN(b.route.reel, "Watch the video")}
    <a href="${page}" style="display:block; margin:0 0 16px;"><img src="${b.photo}" alt="${b.name} on Lompoc Locals" width="510" style="display:block; width:100%; max-width:510px; height:auto; border-radius:12px;"></a>
    ${P(`Your <a href="${page}" style="color:#650C75; font-weight:700;">page is live</a> with ${b.onpage}, and the <a href="${route}" style="color:#650C75; font-weight:700;">Route page</a> links to it. If anything on it should change, just reply and we fix it the same day.`)}
    ${P(`If you want the page to be yours (${b.own}), you can claim it in about three minutes. Growth membership is $39.99 a month, cancel anytime. No pressure either way; the video and the page stay up.`)}
    ${BTN(claim, "Claim your page")}
    <p style="color:#888; margin:16px 0 0;">&mdash; The Lompoc Locals team · hello@lompoclocals.com</p>
    <div style="margin-top:26px; padding-top:18px; border-top:1px solid #eee; text-align:center;">
      <div style="font-size:14px; font-weight:700; color:#650C75;">lompoclocals.com</div>
      <div style="font-size:12px; color:#999; margin-top:2px;">community &amp; communication for Lompoc, California</div>
      <div style="font-size:11px; color:#aaa; margin-top:12px; line-height:1.5;">You're getting this because ${b.name} is listed on Lompoc Locals. <a href="${un}" style="color:#aaa; text-decoration:underline;">Unsubscribe</a> &mdash; or reply &ldquo;unsubscribe&rdquo;.<br>Lompoc Locals · PO Box 880, Lompoc, CA 93438</div>
    </div>
  </div>
</div>`
  const text = `${b.name} is in this weekend's ${b.route.name}.

Hi ${b.team},

We featured ${b.name} on Lompoc Locals this weekend as ${b.stop} on our ${b.route.name} video, a satellite drive down H Street with each stop's photo and hours. It ${b.route.reachText}: ${b.route.reel}

Your page is live with ${b.onpage}: ${page}
The Route page links to it: ${route}
If anything on it should change, just reply and we fix it the same day.

If you want the page to be yours (${b.own}), you can claim it in about three minutes: ${claim}
Growth membership is $39.99 a month, cancel anytime. No pressure either way; the video and the page stay up.

The Lompoc Locals team · hello@lompoclocals.com
Unsubscribe: ${un}
Lompoc Locals · PO Box 880, Lompoc, CA 93438`
  return { topic: "claim_followup", to_email: b.email, subject: `${b.name} is in this weekend's ${b.route.name}`, body_html: html, body_text: text }
}

const drafts = NOTES.map(note)
fs.mkdirSync("scratchpad", { recursive: true })
fs.writeFileSync("scratchpad/w51-notes.json", JSON.stringify(drafts, null, 1))
console.log(drafts.length, "notes written:", drafts.map((d) => `${d.topic} → ${d.to_email}`).join("\n"))
