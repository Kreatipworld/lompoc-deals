import { createHash } from "node:crypto"
import { NextResponse, type NextRequest } from "next/server"
import { and, eq, gt, sql } from "drizzle-orm"
import { db } from "@/db/client"
import { searchRequests } from "@/db/schema"
import { track } from "@/lib/analytics/track"
import { getSessionId } from "@/lib/analytics/session"

/**
 * POST /api/search-requests — "Can't find it? Ask Lompoc".
 * A search came back empty (or thin) and the person asked us to find it, in one tap.
 * No account, no required fields beyond the query itself. Rows land in search_requests
 * (admin → Requests). Nobody is emailed from here.
 *
 * Abuse guards: honeypot field, 5 rows per visitor per hour, and the same visitor asking
 * for the same thing within 24h is not stored twice. The visitor is a salted hash of the
 * IP — the raw IP is never stored.
 */
export const runtime = "nodejs"

interface Body {
  query?: unknown
  locale?: unknown
  contact?: unknown
  website?: unknown
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX_PER_HOUR = 5

function hashIp(req: NextRequest): string {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown"
  return createHash("sha256")
    .update(`${ip}:${process.env.AUTH_SECRET ?? ""}`)
    .digest("hex")
}

export async function POST(req: NextRequest) {
  let body: Body
  try {
    body = (await req.json()) as Body
  } catch {
    return NextResponse.json({ ok: false, error: "bad_json" }, { status: 400 })
  }

  // Honeypot: a real person never sees this field. Answer ok so a bot learns nothing.
  if (typeof body.website === "string" && body.website.trim() !== "") {
    return NextResponse.json({ ok: true })
  }

  const query = typeof body.query === "string" ? body.query.replace(/\s+/g, " ").trim() : ""
  if (query.length < 2 || query.length > 120) {
    return NextResponse.json({ ok: false, error: "bad_query" }, { status: 400 })
  }
  const locale = body.locale === "es" ? "es" : "en"

  let contact: string | null = null
  if (typeof body.contact === "string" && body.contact.trim() !== "") {
    contact = body.contact.trim()
    if (contact.length > 200 || !EMAIL_RE.test(contact)) {
      return NextResponse.json({ ok: false, error: "bad_email" }, { status: 400 })
    }
  }

  const ipHash = hashIp(req)
  const sid = getSessionId()
  const sessionId = sid && sid.length <= 36 ? sid : null

  try {
    // Same visitor, same ask, within a day: nothing new to store. If they came back to
    // leave an email (the optional second step), attach it to the row they already made.
    const [existing] = await db
      .select({ id: searchRequests.id, contact: searchRequests.contact })
      .from(searchRequests)
      .where(
        and(
          eq(searchRequests.ipHash, ipHash),
          sql`lower(${searchRequests.query}) = ${query.toLowerCase()}`,
          gt(searchRequests.createdAt, sql`now() - interval '24 hours'`)
        )
      )
      .limit(1)
    if (existing) {
      if (contact && existing.contact !== contact) {
        await db.update(searchRequests).set({ contact }).where(eq(searchRequests.id, existing.id))
      }
      return NextResponse.json({ ok: true })
    }

    const [recent] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(searchRequests)
      .where(and(eq(searchRequests.ipHash, ipHash), gt(searchRequests.createdAt, sql`now() - interval '1 hour'`)))
    if ((recent?.n ?? 0) >= MAX_PER_HOUR) {
      return NextResponse.json({ ok: false, error: "too_many" }, { status: 429 })
    }

    await db.insert(searchRequests).values({ query, locale, contact, sessionId, ipHash })
  } catch {
    return NextResponse.json({ ok: false, error: "server" }, { status: 500 })
  }

  await track("search_request", {
    sessionId,
    targetType: "search",
    props: { query, locale },
  })

  return NextResponse.json({ ok: true })
}
