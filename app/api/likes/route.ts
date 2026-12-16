import { NextResponse } from "next/server"
import { unstable_noStore } from "next/cache"
import { and, eq, gte, sql } from "drizzle-orm"
import { db } from "@/db/client"
import { likes } from "@/db/schema"
import { countLikes, getLikeCounts, hashIp, isDeviceId, isLikeTarget, likeTargetExists } from "@/lib/likes"
import { track } from "@/lib/analytics/track"
import { getSessionId } from "@/lib/analytics/session"

export const dynamic = "force-dynamic"

/** Most likes one network address may add in an hour — generous for a household, tight for a script. */
const MAX_PER_HOUR = 120

/**
 * Every like count as one small JSON document, the same for every visitor, so
 * the CDN serves it and hearts cost no function call per page view. A like you
 * just gave shows instantly from the browser's own copy (components/like-button).
 */
export async function GET() {
  unstable_noStore()
  const counts = await getLikeCounts()
  return NextResponse.json(counts, {
    headers: { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=600" },
  })
}

/** Set (on: true) or remove (on: false) this device's like. Idempotent. */
export async function POST(request: Request) {
  let body: { type?: unknown; id?: unknown; deviceId?: unknown; on?: unknown }
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: "Invalid body" }, { status: 400 })
  }
  const id = typeof body.id === "number" ? body.id : NaN
  if (!isLikeTarget(body.type) || !Number.isInteger(id) || id <= 0 || !isDeviceId(body.deviceId)) {
    return NextResponse.json({ error: "Invalid like" }, { status: 400 })
  }
  const type = body.type
  const deviceId = body.deviceId.toLowerCase()
  const on = body.on !== false

  if (!on) {
    await db
      .delete(likes)
      .where(and(eq(likes.targetType, type), eq(likes.targetId, id), eq(likes.deviceId, deviceId)))
    return NextResponse.json({ liked: false, count: await countLikes(type, id) })
  }

  const ip = (request.headers.get("x-forwarded-for") ?? "").split(",")[0].trim()
  const ipHash = ip ? hashIp(ip) : null
  if (ipHash) {
    const [recent] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(likes)
      .where(and(eq(likes.ipHash, ipHash), gte(likes.createdAt, new Date(Date.now() - 3_600_000))))
    if ((recent?.n ?? 0) >= MAX_PER_HOUR) {
      return NextResponse.json({ error: "Too many likes, try again later" }, { status: 429 })
    }
  }
  if (!(await likeTargetExists(type, id))) {
    return NextResponse.json({ error: "Not found" }, { status: 404 })
  }

  const inserted = await db
    .insert(likes)
    .values({ targetType: type, targetId: id, deviceId, ipHash })
    .onConflictDoNothing()
    .returning({ id: likes.id })
  if (inserted.length > 0) {
    await track("like_added", { sessionId: getSessionId(), targetType: type, targetId: id, props: {} })
  }
  return NextResponse.json({ liked: true, count: await countLikes(type, id) })
}
