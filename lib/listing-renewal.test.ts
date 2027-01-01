import assert from "node:assert/strict"
import {
  LISTING_DAYS,
  daysLeft,
  inReminderWindow,
  listingExpiry,
  listingRemindersEnabled,
  planReminders,
  renewPath,
  renewToken,
  verifyRenewParams,
} from "./listing-renewal"
import { buildListingExpiryReminderEmail } from "./listing-expiry-email"

// Run: node_modules/.bin/tsx lib/listing-renewal.test.ts  (no DB, no RESEND_API_KEY — pure builders)
process.env.AUTH_URL = "https://www.lompoclocals.com"
process.env.AUTH_SECRET = "test-secret-for-listing-renewal"

const DAY = 24 * 60 * 60 * 1000
const now = new Date("2027-01-01T18:00:00Z")
const expires = new Date(now.getTime() + 7 * DAY - 60_000)

// ── flag: only the exact word "on" turns sending on ──
assert.equal(listingRemindersEnabled({}), false, "unset = off")
assert.equal(listingRemindersEnabled({ LISTING_EXPIRY_REMINDERS: "off" }), false)
assert.equal(listingRemindersEnabled({ LISTING_EXPIRY_REMINDERS: "true" }), false, "'true' is not 'on'")
assert.equal(listingRemindersEnabled({ LISTING_EXPIRY_REMINDERS: " ON " }), true)

// ── lifetime + window ──
assert.equal(listingExpiry(now).getTime() - now.getTime(), LISTING_DAYS * DAY)
assert.equal(daysLeft(expires, now), 7)
assert.ok(inReminderWindow(expires, now), "6d 23h59m left is inside the 7-day window")
assert.ok(!inReminderWindow(new Date(now.getTime() + 8 * DAY), now), "8 days out is too early")
assert.ok(!inReminderWindow(new Date(now.getTime() - 1000), now), "already expired is outside")

// ── signed renew link ──
const path = renewPath(42, expires, "en")
const q = new URL(path, "https://x.test").searchParams
const ok = verifyRenewParams({ l: q.get("l"), x: q.get("x"), t: q.get("t") }, now)
assert.deepEqual(ok, { ok: true, listingId: 42, expiresAtMs: expires.getTime() })
assert.equal(q.get("t"), renewToken(42, expires))
assert.equal(verifyRenewParams({ l: "43", x: q.get("x"), t: q.get("t") }, now).ok, false, "token is bound to the listing")
assert.equal(
  verifyRenewParams({ l: "42", x: String(expires.getTime() + 1), t: q.get("t") }, now).ok,
  false,
  "token is bound to the exact expiry (so it renews once per cycle)"
)
assert.deepEqual(verifyRenewParams({ l: "42", x: q.get("x"), t: "nope" }, now), { ok: false, reason: "bad-signature" })
assert.deepEqual(verifyRenewParams({ l: "abc", x: q.get("x"), t: q.get("t") }, now), { ok: false, reason: "malformed" })
assert.deepEqual(
  verifyRenewParams({ l: "42", x: q.get("x"), t: q.get("t") }, new Date(expires.getTime() + 31 * DAY)),
  { ok: false, reason: "too-old" }
)
assert.deepEqual(verifyRenewParams({ l: "42", x: q.get("x"), t: q.get("t") }, now, ""), { ok: false, reason: "no-secret" })
assert.equal(verifyRenewParams({ l: "42", x: q.get("x"), t: q.get("t") }, now, "other-secret").ok, false, "other secret fails")
assert.ok(renewPath(42, expires, "es").includes("lang=es"))

// ── planning: once per listing per expiry, owner first, suppressions respected ──
const base = { expiresAt: expires, alreadySent: false, ownerEmail: null as string | null, businessEmail: null as string | null }
const plan = planReminders(
  [
    { ...base, listingId: 1, ownerEmail: "Agent@Example.com", businessEmail: "office@example.com" },
    { ...base, listingId: 2, ownerEmail: "agent@example.com", alreadySent: true },
    { ...base, listingId: 3, businessEmail: "office@example.com" },
    { ...base, listingId: 4 },
    { ...base, listingId: 5, ownerEmail: "system@lompocdeals.test" },
    { ...base, listingId: 6, ownerEmail: "gone@example.com" },
    { ...base, listingId: 7, ownerEmail: "agent@example.com", expiresAt: new Date(now.getTime() + 20 * DAY) },
  ],
  { suppressed: new Set(["gone@example.com"]), now }
)
const by = Object.fromEntries(plan.map((p) => [p.listingId, p]))
assert.equal(by[1].action, "send")
assert.equal(by[1].to, "agent@example.com", "owner login email wins, lower-cased")
assert.equal(by[2].reason, "already-sent")
assert.equal(by[3].to, "office@example.com", "business email is the fallback")
assert.equal(by[3].action, "send")
assert.equal(by[4].reason, "no-email")
assert.equal(by[5].reason, "placeholder")
assert.equal(by[6].reason, "suppressed")
assert.equal(by[7].reason, "outside-window")

// ── the email ──
const listing = {
  id: 53,
  title: "3 bd house on W Olive Ave <tour>",
  type: "for-sale" as const,
  priceCents: 61_500_000,
  beds: 3,
  baths: 2,
  sqft: 1420,
  address: "412 W Olive Ave, Lompoc, CA 93436",
  imageUrl: "https://example.public.blob.vercel-storage.com/homes/53/cover.jpg",
  expiresAt: expires,
}
const en = buildListingExpiryReminderEmail({ locale: "en", agentName: "Dana", listing, leads: 4 })
assert.equal(en.subject, "Your home listing expires in 7 days: 412 W Olive Ave")
assert.ok(en.renewUrl.startsWith("https://www.lompoclocals.com/api/listings/renew?l=53&x="), "absolute renew link")
const rq = new URL(en.renewUrl).searchParams
assert.equal(verifyRenewParams({ l: rq.get("l"), x: rq.get("x"), t: rq.get("t") }, now).ok, true, "email link verifies")
assert.ok(en.html.includes(`href="${en.renewUrl}"`), "button carries the renew link")
assert.ok(en.html.includes("Renew for 60 days"))
assert.ok(en.html.includes("$615,000"), "price shown")
assert.ok(en.html.includes("&lt;tour&gt;") && !en.html.includes("<tour>"), "title is escaped")
assert.ok(en.html.includes("#650C75") && en.html.includes("#0B992F") && en.html.includes("#EFC618"), "brand colors")
assert.ok(en.html.includes("lompoc-locals-logo-color"), "logo")
assert.ok(en.html.includes("The Lompoc Locals team"), "signed by the team")
assert.ok(en.html.includes("4 buyers have reached out"), "leads shown when above zero")
assert.ok(en.html.includes("https://www.lompoclocals.com/listings/53"), "card links to the listing")
assert.ok(en.html.includes("https://www.lompoclocals.com/dashboard/properties"), "dashboard fallback")
assert.ok(en.text.includes(en.renewUrl) && en.text.includes("The Lompoc Locals team"), "plain-text twin")
assert.ok(!/\bfree\b/i.test(en.html + en.text), "never 'free'")
assert.ok(!/\bAndres\b|\bAmador\b/.test(en.html + en.text), "no owner name")

const quiet = buildListingExpiryReminderEmail({ locale: "en", listing: { ...listing, imageUrl: null }, leads: 0 })
assert.ok(!quiet.html.includes("reached out"), "zero leads are never showcased")
assert.ok(quiet.html.includes("Hi there,"), "no name → neutral greeting")
assert.ok(!quiet.html.includes("<img src=\"https://example"), "no photo → no broken image")

const es = buildListingExpiryReminderEmail({ locale: "es", agentName: "Dana", listing: { ...listing, type: "for-rent", priceCents: 285_000 }, leads: 1 })
assert.ok(es.subject.startsWith("Tu anuncio vence en 7 días"))
assert.ok(es.renewUrl.includes("lang=es"))
assert.ok(es.html.includes("https://www.lompoclocals.com/es/listings/53"), "Spanish links go to /es")
assert.ok(es.html.includes("$2,850/mes"))
assert.ok(es.html.includes("El equipo de Lompoc Locals"))
assert.ok(es.html.includes("1 persona te ha contactado"))
assert.ok(!/\bgratis\b|\bfree\b/i.test(es.html + es.text))

console.log("listing-renewal: all assertions passed")
