import { NextResponse } from "next/server"
import { unstable_noStore } from "next/cache"
import { neon } from "@neondatabase/serverless"
import { logCronRun } from "@/lib/cron-log"
import { listingRemindersEnabled, planReminders, REMINDER_DAYS_BEFORE } from "@/lib/listing-renewal"
import { sendListingExpiryReminderEmail } from "@/lib/listing-expiry-email"

export const dynamic = "force-dynamic"
export const maxDuration = 120

const BATCH = 25 // cap per run so we never burst

/**
 * "Your home listing expires in 7 days" — one email per listing per expiry, with a
 * signed one-tap renew link (app/api/listings/renew).
 *
 * Gated on LISTING_EXPIRY_REMINDERS=on. When the flag is anything else — or the
 * request carries ?dry=1 — this is a DRY RUN: it returns the list of listings that
 * would be emailed (and why others are skipped) and sends nothing, writes nothing
 * except the cron_runs log row.
 *
 * Idempotency: listing_expiry_reminders has a unique (listing_id, expires_at). A live
 * run inserts that row BEFORE sending (ON CONFLICT DO NOTHING), so overlapping or
 * retried runs can't double-send; a failed send deletes its row so tomorrow retries.
 * Needs migration 0035 — without it a dry run still works (alreadySent unknown) and a
 * live run refuses with 503.
 *
 * Not in vercel.json yet: add { "path": "/api/cron/listing-expiry-reminders",
 * "schedule": "0 16 * * *" } (+ the admin CRON_REGISTRY row) when turning it on.
 */
export async function GET(request: Request) {
  // Crons must read the live database, never Next's fetch cache.
  unstable_noStore()
  const auth = request.headers.get("authorization")
  if (!process.env.CRON_SECRET || auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }
  const enabled = listingRemindersEnabled()
  const dryRun = !enabled || new URL(request.url).searchParams.get("dry") === "1"
  const sql = neon(process.env.DATABASE_URL!)

  type Row = {
    id: number
    title: string
    type: "for-sale" | "for-rent"
    price_cents: number
    beds: number | null
    baths: number | null
    sqft: number | null
    address: string | null
    image_url: string | null
    expires_ms: string | number
    owner_email: string | null
    owner_name: string | null
    owner_locale: string | null
    business_email: string | null
    business_name: string
    leads: number
    already_sent?: boolean
  }

  const candidates = (withLog: boolean) => sql`
    SELECT pl.id, pl.title, pl.type, pl.price_cents, pl.beds, pl.baths, pl.sqft, pl.address, pl.image_url,
           floor(extract(epoch from pl.expires_at) * 1000)::bigint AS expires_ms,
           u.email AS owner_email, u.name AS owner_name, u.locale AS owner_locale,
           b.email AS business_email, b.name AS business_name,
           (SELECT count(*) FROM listing_leads ll WHERE ll.listing_id = pl.id)::int AS leads
           ${withLog ? sql`, EXISTS (SELECT 1 FROM listing_expiry_reminders r WHERE r.listing_id = pl.id AND r.expires_at = pl.expires_at) AS already_sent` : sql``}
    FROM property_listings pl
    JOIN businesses b ON b.id = pl.business_id
    LEFT JOIN users u ON u.id = b.owner_user_id
    WHERE pl.status = 'active'
      AND pl.zpid IS NULL
      AND pl.expires_at > now()
      AND pl.expires_at <= now() + make_interval(days => ${REMINDER_DAYS_BEFORE})
    ORDER BY pl.expires_at ASC
    LIMIT 200`

  let migrationApplied = true
  let rows: Row[]
  try {
    rows = (await candidates(true)) as Row[]
  } catch (err) {
    // 42P01 = undefined_table: migration 0035 hasn't been applied to this database yet.
    if ((err as { code?: string })?.code !== "42P01") throw err
    migrationApplied = false
    rows = (await candidates(false)) as Row[]
  }

  const suppressedRows = (await sql`SELECT lower(email) AS email FROM email_suppressions`) as { email: string }[]
  const plan = planReminders(
    rows.map((r) => ({
      ...r,
      listingId: r.id,
      expiresAt: new Date(Number(r.expires_ms)),
      ownerEmail: r.owner_email,
      businessEmail: r.business_email,
      alreadySent: r.already_sent === true,
    })),
    { suppressed: new Set(suppressedRows.map((s) => s.email)) }
  )
  const toSend = plan.filter((p) => p.action === "send").slice(0, BATCH)
  const summary = plan.map((p) => ({
    listingId: p.listingId,
    title: p.title,
    business: p.business_name,
    expiresAt: p.expiresAt.toISOString(),
    to: p.to,
    locale: p.owner_locale === "es" ? "es" : "en",
    action: p.action,
    ...(p.reason ? { reason: p.reason } : {}),
  }))

  if (dryRun) {
    const result = {
      dryRun: true,
      enabled,
      migrationApplied,
      wouldSend: toSend.length,
      considered: plan.length,
      listings: summary,
    }
    await logCronRun("listing-expiry-reminders", { dryRun: true, enabled, wouldSend: toSend.length, considered: plan.length })
    return NextResponse.json(result)
  }

  if (!migrationApplied) {
    const result = { error: "listing_expiry_reminders table missing — apply db/migrations/0035_listing_expiry_reminders.sql first", sent: 0 }
    await logCronRun("listing-expiry-reminders", result, false)
    return NextResponse.json(result, { status: 503 })
  }

  let sent = 0
  let raced = 0
  const failures: string[] = []
  for (const p of toSend) {
    const locale = p.owner_locale === "es" ? "es" : "en"
    // Claim this (listing, expiry) first — the unique index makes a second claim a no-op.
    // expires_at is copied from the listing row itself (not rebuilt from ms) so it matches
    // the EXISTS check exactly, microseconds included; and if the agent renewed in the
    // meantime the WHERE finds nothing and we skip.
    const claimed = (await sql`
      INSERT INTO listing_expiry_reminders (listing_id, expires_at, email, locale)
      SELECT pl.id, pl.expires_at, ${p.to}, ${locale}
      FROM property_listings pl
      WHERE pl.id = ${p.listingId}
        AND floor(extract(epoch from pl.expires_at) * 1000)::bigint = ${Number(p.expires_ms)}
      ON CONFLICT (listing_id, expires_at) DO NOTHING
      RETURNING id`) as { id: number }[]
    if (!claimed.length) {
      raced++
      continue
    }
    try {
      const resendId = await sendListingExpiryReminderEmail(p.to!, {
        locale,
        agentName: p.owner_name,
        listing: {
          id: p.listingId,
          title: p.title,
          type: p.type,
          priceCents: p.price_cents,
          beds: p.beds,
          baths: p.baths,
          sqft: p.sqft,
          address: p.address,
          imageUrl: p.image_url,
          expiresAt: p.expiresAt,
        },
        leads: p.leads,
      })
      await sql`UPDATE listing_expiry_reminders SET resend_id = ${resendId} WHERE id = ${claimed[0].id}`
      sent++
    } catch (err) {
      await sql`DELETE FROM listing_expiry_reminders WHERE id = ${claimed[0].id}`
      failures.push(`${p.listingId}: ${err instanceof Error ? err.message : String(err)}`)
    }
    await new Promise((res) => setTimeout(res, 600)) // Resend rate limit: stay well under 2/s
  }

  const result = { dryRun: false, sent, raced, failures, considered: plan.length, skipped: plan.length - toSend.length }
  await logCronRun("listing-expiry-reminders", result, failures.length === 0)
  return NextResponse.json(result)
}
