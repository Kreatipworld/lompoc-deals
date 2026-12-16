import { createHash } from "crypto"
import { and, desc, eq, gte, sql } from "drizzle-orm"
import { db } from "@/db/client"
import { businesses, categories, deals, likes } from "@/db/schema"

export type LikeTarget = "business" | "deal"

/** Every like count on the site as one small document: { b: { [businessId]: n }, d: { [dealId]: n } }. */
export type LikeCounts = { v: 1; b: Record<string, number>; d: Record<string, number> }

export function isLikeTarget(v: unknown): v is LikeTarget {
  return v === "business" || v === "deal"
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
export function isDeviceId(v: unknown): v is string {
  return typeof v === "string" && UUID.test(v)
}

/** One-way hash of the caller's IP — only ever used to rate-limit. */
export function hashIp(ip: string): string {
  return createHash("sha256").update(`${process.env.AUTH_SECRET ?? ""}:${ip}`).digest("hex")
}

export async function getLikeCounts(): Promise<LikeCounts> {
  const rows = await db
    .select({ type: likes.targetType, id: likes.targetId, n: sql<number>`count(*)::int` })
    .from(likes)
    .groupBy(likes.targetType, likes.targetId)
  const out: LikeCounts = { v: 1, b: {}, d: {} }
  for (const r of rows) {
    if (r.type === "business") out.b[String(r.id)] = r.n
    else if (r.type === "deal") out.d[String(r.id)] = r.n
  }
  return out
}

export async function countLikes(type: LikeTarget, id: number): Promise<number> {
  const [row] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(likes)
    .where(and(eq(likes.targetType, type), eq(likes.targetId, id)))
  return row?.n ?? 0
}

/** True when the thing being liked is something a neighbor can actually see. */
export async function likeTargetExists(type: LikeTarget, id: number): Promise<boolean> {
  if (type === "business") {
    const [row] = await db
      .select({ id: businesses.id })
      .from(businesses)
      .where(and(eq(businesses.id, id), eq(businesses.status, "approved")))
      .limit(1)
    return Boolean(row)
  }
  const [row] = await db.select({ id: deals.id }).from(deals).where(eq(deals.id, id)).limit(1)
  return Boolean(row)
}

export type LikedBusiness = {
  id: number
  name: string
  slug: string
  logoUrl: string | null
  photoUrl: string | null
  categoryName: string | null
  categorySlug: string | null
  likes: number
}

/**
 * Approved businesses with the most likes in the last `days` days, most liked
 * first. Returns [] until neighbors have liked something — callers hide the
 * section when it is empty rather than showing a gap.
 */
export async function getMostLikedBusinesses(days = 7, limit = 8): Promise<LikedBusiness[]> {
  const since = new Date(Date.now() - days * 86_400_000)
  const n = sql<number>`count(${likes.id})::int`
  return db
    .select({
      id: businesses.id,
      name: businesses.name,
      slug: businesses.slug,
      logoUrl: businesses.logoUrl,
      photoUrl: sql<string | null>`coalesce(${businesses.coverUrl}, ${businesses.photosJson}->>0)`,
      categoryName: categories.name,
      categorySlug: categories.slug,
      likes: n,
    })
    .from(likes)
    .innerJoin(businesses, eq(businesses.id, likes.targetId))
    .leftJoin(categories, eq(businesses.categoryId, categories.id))
    .where(and(eq(likes.targetType, "business"), gte(likes.createdAt, since), eq(businesses.status, "approved")))
    .groupBy(businesses.id, categories.name, categories.slug)
    .orderBy(desc(n), desc(sql`max(${likes.createdAt})`))
    .limit(limit)
}
