/**
 * "What are you looking for?" — the pure half of the search suggestions.
 * No DB, no React, no I/O: picks which real searches are safe to show as
 * "Popular this week", and packs / unpacks the few opening hours the browser
 * needs to say who is open right now. Unit-tested in suggest.test.ts.
 */
import { fold, type SearchIndex, type IndexBiz } from "./instant"
export type { IndexSuggest } from "./instant"
import { DAY_KEYS, emptyHours, isOpenNow, parseHours, type Hours } from "@/lib/hours"

// Words that make a query read like a sentence or a request rather than a thing to look for.
const SENTENCE_WORDS = new Set(
  "i me my you your we is are was can could do does did what where who whom how why when which please need want looking find the a an for to with near que donde como quien cual cuando yo mi mis tu necesito quiero busco buscando hay el la los las un una para con cerca".split(" ")
)
// Anything with a digit or an address/email/URL character is never shown.
const UNSAFE_CHARS = /[0-9@.:/\\_#$%*+=<>()[\]{}|~^"!?;,]/

/**
 * Tidy one typed query for display, or null when it should never be shown:
 * 2–30 characters, at most three plain words, no digits (phones, addresses),
 * no email/URL characters, no sentence words.
 */
export function cleanQuery(raw: string): string | null {
  let q = raw.toLowerCase().replace(/\s+/g, " ").trim()
  // "window screens lompoc" and "window screens in lompoc ca" are the same need.
  q = q.replace(/ (in |en )?lompoc( ca| california)?$/, "").trim()
  if (q.length < 2 || q.length > 30) return null
  if (UNSAFE_CHARS.test(q)) return null
  const words = fold(q).split(" ").filter(Boolean)
  if (words.length < 1 || words.length > 3) return null
  if (words.some((w) => SENTENCE_WORDS.has(w))) return null
  return q
}

/** Same need, different spelling: accents and a trailing plural "s" do not make a new chip. */
export function queryKey(q: string): string {
  return fold(q)
    .split(" ")
    .map((w) => (w.length > 3 && w.endsWith("s") ? w.slice(0, -1) : w))
    .join(" ")
}

/**
 * Rank real searches by how many different visitors ran them.
 * `pairs` are (query, session) rows of searches that returned results.
 * A query needs `minSessions` different visitors — one person's search is
 * never "popular", and that also keeps one-off names and private text out.
 * `accept` is a final vocabulary check (does the directory know this word?).
 */
export function rankPopularQueries(
  pairs: { q: string | null; s: string | null }[],
  opts: { max?: number; minSessions?: number; accept?: (q: string) => boolean } = {}
): string[] {
  const { max = 8, minSessions = 2, accept } = opts
  const groups = new Map<string, { sessions: Set<string>; spellings: Map<string, number> }>()
  for (const p of pairs) {
    if (!p.q || !p.s) continue // no session = a bot or a health check
    const q = cleanQuery(p.q)
    if (!q) continue
    const key = queryKey(q)
    let g = groups.get(key)
    if (!g) { g = { sessions: new Set(), spellings: new Map() }; groups.set(key, g) }
    g.sessions.add(p.s)
    g.spellings.set(q, (g.spellings.get(q) ?? 0) + 1)
  }
  const ranked = Array.from(groups.values())
    .filter((g) => g.sessions.size >= minSessions)
    .map((g) => ({
      n: g.sessions.size,
      // the spelling most people typed
      q: Array.from(g.spellings.entries()).sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0][0],
    }))
    .sort((a, b) => b.n - a.n || a.q.localeCompare(b.q))
  const out: string[] = []
  for (const r of ranked) {
    if (accept && !accept(r.q)) continue
    out.push(r.q)
    if (out.length >= max) break
  }
  return out
}

/**
 * The chips to show: real queries first; when fewer than `minReal` exist, the
 * curated everyday words fill the row up to `fillTo`. Never a duplicate.
 */
export function withFallback(real: string[], curated: string[], minReal = 4, fillTo = 6, max = 8): string[] {
  const out = real.slice(0, max)
  if (out.length >= minReal) return out
  const seen = new Set(out.map(queryKey))
  for (const c of curated) {
    if (out.length >= fillTo) break
    const k = queryKey(c)
    if (seen.has(k)) continue
    seen.add(k)
    out.push(c)
  }
  return out
}

// ─── Open now ────────────────────────────────────────────────────────────────

/** hours_json → seven short strings (Mon..Sun), or null when no day has usable hours. */
export function packHours(hoursJson: unknown): string[] | null {
  const hours = parseHours(hoursJson)
  let any = false
  const out = DAY_KEYS.map((k) => {
    const d = hours[k]
    if (!d) return ""
    const ranges = "open" in d ? [d] : d.ranges ?? []
    if (ranges.length) any = true
    return ranges.map((r) => `${r.open}-${r.close}`).join(",")
  })
  return any ? out : null
}

export function unpackHours(h: string[]): Hours {
  const out = emptyHours()
  DAY_KEYS.forEach((k, n) => {
    const ranges = (h[n] ?? "")
      .split(",")
      .map((r) => r.split("-"))
      .filter((r) => r.length === 2 && r[0] && r[1])
      .map(([open, close]) => ({ open, close }))
    if (ranges.length === 1) out[k] = ranges[0]
    else if (ranges.length > 1) out[k] = { raw: "", ranges }
  })
  return out
}

/** Businesses from the index that are open at this moment (Lompoc time), in candidate order. */
export function openNowFromIndex(index: SearchIndex, limit = 4): IndexBiz[] {
  const candidates = index.sg?.o ?? []
  if (!candidates.length) return []
  const byId = new Map<number, IndexBiz>()
  for (const b of index.b) byId.set(b.i, b)
  const out: IndexBiz[] = []
  for (const c of candidates) {
    const b = byId.get(c.i)
    if (!b || !isOpenNow(unpackHours(c.h))) continue
    out.push(b)
    if (out.length >= limit) break
  }
  return out
}

/** Most-liked businesses resolved against the index. */
export function mostLikedFromIndex(index: SearchIndex, limit = 4): (IndexBiz & { likes: number })[] {
  const liked = index.sg?.l ?? []
  if (!liked.length) return []
  const byId = new Map<number, IndexBiz>()
  for (const b of index.b) byId.set(b.i, b)
  const out: (IndexBiz & { likes: number })[] = []
  for (const l of liked) {
    const b = byId.get(l.i)
    if (!b) continue
    out.push({ ...b, likes: l.n })
    if (out.length >= limit) break
  }
  return out
}
