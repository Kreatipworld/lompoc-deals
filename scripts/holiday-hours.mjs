#!/usr/bin/env node
/**
 * Holiday hours snapshot from Google Place Details (current_opening_hours covers the next 7 days,
 * so Thanksgiving Thu Nov 26 2026 is visible from Nov 20 on). Writes content/holiday/<slug>.json;
 * never touches the DB. Pre-build for the "who is open on Thanksgiving in Lompoc" page (decision 1317, move 2).
 *
 *   node --env-file=.env.local scripts/holiday-hours.mjs --date 2026-11-26 --slug thanksgiving-2026 [--limit N] [--cats food-drink,retail,...]
 *
 * Confidence per business:
 *   confirmed  — Google lists a special day for the date (owner/Google set holiday hours) → open hours or closed
 *   regular    — no special day; the dated period for that weekday is the regular schedule (NOT confirmed for the holiday)
 *   closed-weekday — regularly closed on that weekday
 *   unknown    — no hours on Google
 * Cost: Place Details Contact data, ~$3 per 1,000 calls (same budget as scripts/sync-hours.mjs).
 */
import { neon } from "@neondatabase/serverless"
import { mkdirSync, writeFileSync } from "node:fs"

const sql = neon(process.env.DATABASE_URL)
const KEY = process.env.GOOGLE_MAPS_API_KEY
const arg = (k, d) => { const i = process.argv.indexOf(`--${k}`); return i > -1 ? process.argv[i + 1] : d }
const DATE = arg("date", "2026-11-26")
const SLUG = arg("slug", "thanksgiving-2026")
const LIMIT = Number(arg("limit", "0"))
const CATS = arg("cats", "food-drink,retail,services,auto,other,entertainment,health-beauty,wineries").split(",")
if (!KEY) { console.error("GOOGLE_MAPS_API_KEY missing"); process.exit(1) }

const rows = await sql.query(
  `select b.id, b.name, b.slug, b.google_place_id, b.hours_json, c.slug as category, b.plan_override,
          exists(select 1 from subscriptions s where s.user_id=b.owner_user_id and s.status in ('active','trialing') and s.tier in ('standard','premium')) as paying
     from businesses b join categories c on c.id=b.category_id
    where b.status='approved' and b.google_place_id is not null and c.slug = any($1)
    order by b.id`, [CATS])
const list = LIMIT ? rows.slice(0, LIMIT) : rows
const weekday = new Date(DATE + "T12:00:00Z").getUTCDay() // 0=Sun … 4=Thu
const out = []
let calls = 0
for (const b of list) {
  const u = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${b.google_place_id}&fields=business_status,current_opening_hours&key=${KEY}`
  let d
  try { d = await (await fetch(u)).json() } catch (e) { out.push({ id: b.id, slug: b.slug, name: b.name, category: b.category, member: b.paying || !!b.plan_override, confidence: "unknown", error: String(e) }); continue }
  calls++
  const r = d.result || {}
  const co = r.current_opening_hours || {}
  const special = (co.special_days || []).find((s) => s.date === DATE)
  const periods = (co.periods || []).filter((p) => p.open?.date === DATE)
  let confidence, open = null
  if (r.business_status && r.business_status !== "OPERATIONAL") { confidence = "not-operational" }
  else if (!co.periods && !co.weekday_text) { confidence = "unknown" }
  else if (special) { confidence = "confirmed"; open = periods.length ? periods.map((p) => [p.open.time, p.close?.time ?? null]) : [] }
  else if (periods.length) { confidence = "regular"; open = periods.map((p) => [p.open.time, p.close?.time ?? null]) }
  else { confidence = "closed-weekday" }
  out.push({ id: b.id, slug: b.slug, name: b.name, category: b.category, member: b.paying || !!b.plan_override, confidence, open, special: special ? { exceptional_hours: special.exceptional_hours ?? null } : null, status: r.business_status ?? null })
  if (calls % 50 === 0) console.error("…", calls, "calls")
}
mkdirSync("content/holiday", { recursive: true })
const summary = out.reduce((m, r) => ((m[r.confidence] = (m[r.confidence] || 0) + 1), m), {})
writeFileSync(`content/holiday/${SLUG}.json`, JSON.stringify({ date: DATE, weekday, fetched_at: new Date().toISOString(), calls, summary, businesses: out }, null, 1))
console.log(JSON.stringify({ calls, summary }, null, 1))
