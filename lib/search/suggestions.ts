import { and, eq, gte, isNotNull, sql } from "drizzle-orm"
import { db } from "@/db/client"
import { analyticsEvents } from "@/db/schema"
import { getMostLikedBusinesses } from "@/lib/likes"
import { instantSearch, type IndexSuggest, type SearchIndex } from "./instant"
import { packHours, rankPopularQueries } from "./suggest"

/**
 * Server half of the "What are you looking for?" suggestions. The result rides
 * inside the CDN-cached search index (index.sg) — the same document for every
 * visitor, no extra request. Every part fails soft: a missing table or a bad
 * row yields an empty group, never a broken index.
 */

/** (query, session) pairs of the last `days` days of searches that returned something. */
async function recentSearchPairs(days: number): Promise<{ q: string | null; s: string | null }[]> {
  const since = new Date(Date.now() - days * 86_400_000)
  const q = sql<string | null>`lower(btrim(${analyticsEvents.props}->>'query'))`
  return db
    .selectDistinct({ q, s: analyticsEvents.sessionId })
    .from(analyticsEvents)
    .where(
      and(
        eq(analyticsEvents.eventName, "search_run"),
        gte(analyticsEvents.createdAt, since),
        isNotNull(analyticsEvents.sessionId),
        // resultCount > 0, without a cast that could throw on an odd row
        sql`coalesce(nullif(regexp_replace(${analyticsEvents.props}->>'resultCount', '[^0-9]', '', 'g'), ''), '0')::bigint > 0`,
        sql`char_length(btrim(${analyticsEvents.props}->>'query')) between 2 and 40`
      )
    )
    .limit(5000)
}

/** Real popular searches: short everyday words that at least two different visitors ran. */
export async function getPopularQueries(index: SearchIndex, days = 14, max = 8): Promise<string[]> {
  try {
    const pairs = await recentSearchPairs(days)
    return rankPopularQueries(pairs, {
      max,
      // The directory has to know the word as a guide page, a category, or several
      // places — a query that only finds one listing is a name, not a need.
      accept: (q) => {
        const r = instantSearch(index, q, 3)
        return r.wordPages.length > 0 || r.categories.length > 0 || r.businesses.length >= 2
      },
    })
  } catch {
    return []
  }
}

export type HoursRow = { id: number; tier: number; categorySlug: string | null; hasLogo: boolean; hoursJson: unknown }

/**
 * Who the browser may call "open now": every paying member with known hours,
 * then food & drink places with a logo (food is what people look for at odd
 * hours). The filler is shuffled on each build so no listing owns the slot.
 */
export function openNowCandidates(rows: HoursRow[], maxMembers = 30, maxFiller = 30): IndexSuggest["o"] {
  const pack = (r: HoursRow) => {
    const h = packHours(r.hoursJson)
    return h ? { i: r.id, h } : null
  }
  const members = rows
    .filter((r) => r.tier > 0)
    .sort((a, b) => b.tier - a.tier)
    .map(pack)
    .filter((x): x is { i: number; h: string[] } => x !== null)
    .slice(0, maxMembers)
  const filler = rows
    .filter((r) => r.tier === 0 && r.categorySlug === "food-drink" && r.hasLogo)
    .map((r) => ({ r, k: Math.random() }))
    .sort((a, b) => a.k - b.k)
    .map(({ r }) => pack(r))
    .filter((x): x is { i: number; h: string[] } => x !== null)
    .slice(0, maxFiller)
  return [...members, ...filler]
}

export async function buildSuggest(index: SearchIndex, hoursRows: HoursRow[]): Promise<IndexSuggest> {
  const [q, liked] = await Promise.all([
    getPopularQueries(index),
    // The likes table may not exist yet, or be empty: both mean "no group".
    getMostLikedBusinesses(7, 6).catch(() => []),
  ])
  let o: IndexSuggest["o"] = []
  try { o = openNowCandidates(hoursRows) } catch { /* no open-now group */ }
  return { q, l: liked.map((b) => ({ i: b.id, n: b.likes })), o }
}
