#!/usr/bin/env node
/**
 * Replace expired Google place-photo URLs (lh3.googleusercontent.com/place-photos/...) with
 * fresh photos from the SAME business's Google listing, mirrored into Vercel Blob (Nov 18 2026).
 *
 * Why: 21 approved listings had cover_url / photos_json pointing at place-photo URLs that now
 * return HTTP 403, so their pages showed broken images. Blob copies never expire.
 *
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs             # dry run (report only)
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs --apply     # download, upload, UPDATE
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs --ids 484,23 --apply
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs --max 6     # photos per business (default 6)
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs --ids 673 --include-owner --apply
 *                                                 # owner-managed row too (its own Google photos only)
 *   node --env-file=.env.local scripts/refresh-dead-place-photos.mjs --cover 484=2 --apply
 *                                                 # use the 3rd fresh photo as cover for biz 484
 *
 * Rules:
 *   - Only dead place-photo URLs are replaced. Working URLs (owner uploads under biz-photos/,
 *     photos/, any 200 URL) stay exactly where they are in photos_json.
 *   - Rows with hours_source = 'owner' are never touched (owner-managed listing).
 *   - Photos come from the row's own google_place_id (legacy Place Details, fields=photos). The
 *     Places API (New) is not enabled on this key (403), so we use the same endpoint as
 *     scripts/sync-hours.mjs and the enrich-business skill.
 *   - No photos on Google -> cover_url = null (if it was dead) and dead URLs removed, so SafeImage
 *     shows its fallback instead of a broken image.
 *   - Backup of every old row goes to scripts/refresh-place-photos-backup-<ts>.json BEFORE any
 *     UPDATE; UPDATEs are compare-and-swap on photos_json (row changed underneath => skipped).
 *   - Local copies of downloaded photos land in $SCRATCH (or ./out/place-photos) for eyeballing.
 */
import { neon } from "@neondatabase/serverless"
import { put } from "@vercel/blob"
import { createHash } from "node:crypto"
import { mkdirSync, writeFileSync } from "node:fs"
import { join } from "node:path"

const sql = neon(process.env.DATABASE_URL)
const KEY = process.env.GOOGLE_MAPS_API_KEY
if (!KEY) { console.error("GOOGLE_MAPS_API_KEY missing"); process.exit(1) }
if (!process.env.BLOB_READ_WRITE_TOKEN) { console.error("BLOB_READ_WRITE_TOKEN missing"); process.exit(1) }

const args = process.argv.slice(2)
const APPLY = args.includes("--apply")
const ONLY = args.includes("--ids") ? args[args.indexOf("--ids") + 1].split(",").map(Number) : null
const MAX = args.includes("--max") ? Number(args[args.indexOf("--max") + 1]) : 6
// --cover <id>=<index>[,<id>=<index>] : which fresh photo (0-based) becomes the cover
const COVER = Object.fromEntries(
  (args.includes("--cover") ? args[args.indexOf("--cover") + 1].split(",") : [])
    .map((p) => p.split("=").map(Number)),
)
const LOCAL_DIR = process.env.SCRATCH ?? "out/place-photos"

const DEAD_MARKS = ["lh3.googleusercontent.com/place-photos", "lh3.googleusercontent.com/grass-cs"]  // both forms expired (403) by Nov 18 2026
const DEAD_MARK = DEAD_MARKS[0]
const isDead = (u) => typeof u === "string" && DEAD_MARKS.some((m) => u.includes(m))

const rows = await sql`
  SELECT id, name, slug, google_place_id, hours_source, cover_url, photos_json
  FROM businesses
  WHERE status = 'approved'
    AND (cover_url LIKE ${"%" + DEAD_MARKS[0] + "%"} OR photos_json::text LIKE ${"%" + DEAD_MARKS[0] + "%"}
         OR cover_url LIKE ${"%" + DEAD_MARKS[1] + "%"} OR photos_json::text LIKE ${"%" + DEAD_MARKS[1] + "%"})
    AND (${ONLY}::int[] IS NULL OR id = ANY(${ONLY}::int[]))
  ORDER BY id`

console.log(`${rows.length} approved listing(s) with dead place-photo URLs${APPLY ? "" : " (dry run)"}`)

async function placePhotos(placeId) {
  const u = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${placeId}&fields=photos&key=${KEY}`
  const res = await fetch(u, { signal: AbortSignal.timeout(20_000) })
  if (!res.ok) throw new Error(`details http ${res.status}`)
  const j = await res.json()
  if (j.status !== "OK") throw new Error(`details ${j.status}`)
  return j.result?.photos ?? []
}

async function downloadPhoto(ref, attempt = 0) {
  const u = `https://maps.googleapis.com/maps/api/place/photo?maxwidth=1600&photoreference=${ref}&key=${KEY}`
  try {
    const res = await fetch(u, { redirect: "follow", signal: AbortSignal.timeout(30_000) })
    if (!res.ok) throw new Error(`photo http ${res.status}`)
    const type = res.headers.get("content-type") ?? "image/jpeg"
    if (!type.startsWith("image/")) throw new Error(`not an image: ${type}`)
    const buf = Buffer.from(await res.arrayBuffer())
    if (buf.length < 2000) throw new Error(`${buf.length} bytes`)
    return { buf, type }
  } catch (e) {
    if (attempt < 2) {
      await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)))
      return downloadPhoto(ref, attempt + 1)
    }
    throw e
  }
}

const backup = []
const plan = []
const report = { fixed: [], noPhotos: [], skipped: [], errors: [] }

for (const b of rows) {
  const photos = Array.isArray(b.photos_json) ? b.photos_json : []
  const deadCount = photos.filter(isDead).length + (isDead(b.cover_url) ? 1 : 0)
  if (b.hours_source === "owner" && !args.includes("--include-owner")) {
    report.skipped.push(`#${b.id} ${b.slug}: hours_source=owner, left alone (${deadCount} dead URL(s))`)
    continue
  }
  if (!b.google_place_id) {
    report.errors.push(`#${b.id} ${b.slug}: no google_place_id, left alone`)
    continue
  }

  let refs
  try {
    refs = (await placePhotos(b.google_place_id)).slice(0, MAX)
  } catch (e) {
    report.errors.push(`#${b.id} ${b.slug}: ${e.message}, left alone`)
    continue
  }

  // Fresh Blob URLs, in Google's order (most representative first).
  const fresh = []
  if (refs.length && APPLY) {
    const dir = join(LOCAL_DIR, b.slug)
    mkdirSync(dir, { recursive: true })
    for (const [i, p] of refs.entries()) {
      try {
        const { buf, type } = await downloadPhoto(p.photo_reference)
        const hash = createHash("sha1").update(buf).digest("hex").slice(0, 10)
        const key = `biz-photos/${b.slug}/${hash}.jpg`
        writeFileSync(join(dir, `${i}-${hash}.jpg`), buf)
        const blob = await put(key, buf, { access: "public", contentType: type, addRandomSuffix: false, allowOverwrite: true })
        if (!fresh.includes(blob.url)) fresh.push(blob.url)
      } catch (e) {
        console.error(`  FAIL #${b.id} ${b.slug} photo ${i}: ${e.message}`)
      }
    }
  } else if (refs.length) {
    for (let i = 0; i < refs.length; i++) fresh.push(`(dry) biz-photos/${b.slug}/photo-${i}.jpg`)
  }

  // Cover choice: --cover override, else the first fresh photo.
  const coverIx = COVER[b.id] ?? 0
  if (fresh.length && coverIx > 0 && coverIx < fresh.length) fresh.unshift(...fresh.splice(coverIx, 1))

  // Replace dead entries in place; leftover dead entries (not enough fresh photos) are dropped;
  // extra fresh photos are appended. Working URLs keep their position.
  const queue = fresh.slice()
  const newPhotos = []
  for (const u of photos) {
    if (!isDead(u)) { newPhotos.push(u); continue }
    const next = queue.shift()
    if (next) newPhotos.push(next)
  }
  for (const u of queue) if (!newPhotos.includes(u)) newPhotos.push(u)

  let newCover = b.cover_url
  if (isDead(b.cover_url)) newCover = fresh[0] ?? null

  const entry = { id: b.id, slug: b.slug, name: b.name, oldCover: b.cover_url, newCover, oldPhotos: photos, newPhotos, fresh: fresh.length, dead: deadCount }
  plan.push(entry)
  backup.push({ id: b.id, slug: b.slug, cover_url: b.cover_url, photos_json: b.photos_json })
  if (refs.length === 0) report.noPhotos.push(`#${b.id} ${b.name} (/biz/${b.slug})`)
  console.log(`  #${b.id} ${b.slug}: ${deadCount} dead → ${fresh.length} fresh from Google; photos ${photos.length} → ${newPhotos.length}; cover ${isDead(b.cover_url) ? (newCover ? "replaced" : "set to null") : "kept"}`)
}

if (APPLY && plan.length) {
  const file = `scripts/refresh-place-photos-backup-${Date.now()}.json`
  writeFileSync(file, JSON.stringify(backup, null, 2))
  console.log(`backup written: ${file}`)
  for (const p of plan) {
    const res = await sql`
      UPDATE businesses
         SET cover_url = ${p.newCover}, photos_json = ${JSON.stringify(p.newPhotos)}::jsonb
       WHERE id = ${p.id}
         AND photos_json IS NOT DISTINCT FROM ${JSON.stringify(p.oldPhotos)}::jsonb
       RETURNING id`
    if (res.length) report.fixed.push(`#${p.id} ${p.slug}: cover → ${p.newCover ?? "null"}`)
    else report.errors.push(`#${p.id} ${p.slug}: row changed underneath, skipped`)
  }
}

console.log(`\n${APPLY ? "" : "[dry] "}Fixed: ${report.fixed.length}` + (report.fixed.length ? "\n  " + report.fixed.join("\n  ") : ""))
if (report.noPhotos.length) console.log(`No photos on Google (cover → null, dead URLs removed): ${report.noPhotos.length}\n  ${report.noPhotos.join("\n  ")}`)
if (report.skipped.length) console.log(`Skipped: ${report.skipped.length}\n  ${report.skipped.join("\n  ")}`)
if (report.errors.length) console.log(`Errors: ${report.errors.length}\n  ${report.errors.join("\n  ")}`)
if (!APPLY) console.log("\ndry run — re-run with --apply to download, upload to Blob and write")
