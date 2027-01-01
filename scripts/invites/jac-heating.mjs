#!/usr/bin/env node
// Claim invite for JAC Heating & Air Conditioning (biz 699, created Jan 1 2027, service-area HVAC, Lompoc).
// Context: the owner tried to list the business himself on Jan 1 and hit the "no public address" signup
// bug (bug report #2, fixed in 08c030e). We built the page from their own site; this hands them the claim link.
// Signed "The Lompoc Locals team" (no owner name), no "free" framing, one CTA, no traffic numbers.
//   node scripts/invites/jac-heating.mjs                  # dry run
//   SEND=1 PREVIEW=1 node scripts/invites/jac-heating.mjs # proof → hello@
//   SEND=1 node scripts/invites/jac-heating.mjs           # send — ONLY on Andres's explicit "send"
import { readFileSync, appendFileSync } from "node:fs"
import crypto from "node:crypto"
const env = readFileSync(new URL("../../.env.local", import.meta.url), "utf8")
const pick = (k) => (env.match(new RegExp(`^${k}\\s*=\\s*"?([^"\\n]+)"?`, "m")) || [])[1]
const key = pick("RESEND_API_KEY"), secret = pick("AUTH_SECRET")
const SEND = process.env.SEND === "1", PREVIEW = process.env.PREVIEW === "1"
const AT = process.env.AT || ""
const P = "#650C75", G = "#0B992F", Y = "#EFC618"
const LOGO = "https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png"
const POSTAL = "Lompoc Locals · PO Box 880, Lompoc, CA 93438"
const unsubToken = (email) => crypto.createHmac("sha256", secret).update(email.trim().toLowerCase()).digest("base64url").slice(0, 24)
const unsubUrl = (email) => `https://www.lompoclocals.com/api/unsubscribe?e=${encodeURIComponent(email)}&t=${unsubToken(email)}`

const TO = process.env.TO || "jacheatingandairconditioning@gmail.com"  // the address on their website + the bug report
const biz = { name: "JAC Heating &amp; Air Conditioning", slug: "jac-heating-air-conditioning" }
const claimUrl = `https://www.lompoclocals.com/signup?claim=${biz.slug}&plan=standard&email=${encodeURIComponent(TO)}`
const profileUrl = `https://www.lompoclocals.com/biz/${biz.slug}`

const html = `
<div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
  <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;">
    <img src="${LOGO}" alt="Lompoc Locals" width="180" height="117" style="display:inline-block;">
  </div>
  <div style="height:6px; background:linear-gradient(90deg,${Y} 0%,${G} 55%,${P} 100%);"></div>
  <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
    <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800; letter-spacing:-0.01em;">Your page is ready.</h1>
    <div style="height:3px; width:52px; background:${Y}; border-radius:2px; margin:0 0 18px;"></div>
    <p style="color:#444; line-height:1.6; margin:0 0 14px;">Thanks for trying to list ${biz.name} today, and sorry the form got stuck on the &ldquo;no public address&rdquo; option. That's fixed. To save you the trouble, we built the page for you: your logo, your own job photos, your services, your number and 24/7 emergency line &mdash; <a href="${profileUrl}" style="color:${P}; font-weight:700;">take a look</a>. Because you work at your customers' homes and businesses, no address is shown.</p>
    <p style="color:#444; line-height:1.6; margin:0 0 20px;">Claim it to make it yours: set a password and you can edit everything, add photos, and post specials.</p>
    <p style="margin:0 0 22px;"><a href="${claimUrl}" style="display:inline-block; background:${P}; color:#ffffff; padding:13px 24px; border-radius:8px; text-decoration:none; font-weight:600;">Claim JAC Heating &amp; Air Conditioning</a></p>
    <p style="color:#444; line-height:1.6; margin:0 0 16px;">Anything you want changed, just reply and we'll fix it the same day.</p>
    <p style="color:#888; margin:16px 0 0;">&mdash; The Lompoc Locals team · hello@lompoclocals.com</p>
    <div style="margin-top:26px; padding-top:18px; border-top:1px solid #eee; text-align:center;">
      <div style="font-size:14px; font-weight:700; color:${P};">lompoclocals.com</div>
      <div style="font-size:12px; color:#999; margin-top:2px;">community &amp; communication for Lompoc, California</div>
      <div style="font-size:11px; color:#aaa; margin-top:12px; line-height:1.5;">You're getting this because you asked to list ${biz.name} on Lompoc Locals. <a href="${unsubUrl(TO)}" style="color:#aaa; text-decoration:underline;">Unsubscribe</a> &mdash; or reply &ldquo;unsubscribe&rdquo;.<br>${POSTAL}</div>
    </div>
  </div>
</div>`

if (/\bfree\b/i.test(html)) { console.error("✗ 'free' found in the email — fix the copy"); process.exit(1) }
if (process.env.DUMP) { const fs = await import("node:fs"); fs.writeFileSync(process.env.DUMP, html); console.log("dumped", process.env.DUMP) }
const subject = `JAC Heating & Air Conditioning is on Lompoc Locals — your claim link`
const to = PREVIEW ? "hello@lompoclocals.com" : TO
if (!SEND) { console.log(`DRY RUN → ${to}\n${subject}\n${claimUrl}`); process.exit(0) }
const res = await fetch("https://api.resend.com/emails", {
  method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
  body: JSON.stringify({ from: "Lompoc Locals <hello@lompoclocals.com>", to, reply_to: "hello@lompoclocals.com", subject: PREVIEW ? `[PROOF] ${subject}` : subject, html,
    ...(AT ? { scheduled_at: AT } : {}),
    headers: { "List-Unsubscribe": `<${unsubUrl(to)}>, <mailto:hello@lompoclocals.com?subject=unsubscribe>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } }),
})
const body = await res.json().catch(() => ({}))
console.log(res.ok ? `✓ ${AT ? `scheduled for ${AT}` : "sent"} → ${to} (${body.id})` : `✗ FAILED ${JSON.stringify(body)}`)
if (res.ok && !PREVIEW) appendFileSync(new URL("../data/campaign-sent.log", import.meta.url), to + "\n")
