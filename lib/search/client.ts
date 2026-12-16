/**
 * Small browser helpers shared by the search box and the suggestion chips:
 * the recent-searches list and the fire-and-forget `search_pick` event.
 */
export const RECENT_KEY = "ll_recent_searches"

export function readRecent(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_KEY)
    const arr = raw ? (JSON.parse(raw) as unknown) : []
    return Array.isArray(arr) ? arr.filter((x): x is string => typeof x === "string").slice(0, 5) : []
  } catch { return [] }
}

export function pushRecent(q: string) {
  try {
    const next = [q, ...readRecent().filter((x) => x.toLowerCase() !== q.toLowerCase())].slice(0, 5)
    localStorage.setItem(RECENT_KEY, JSON.stringify(next))
  } catch { /* ignore */ }
}

export function clearRecent() {
  try { localStorage.removeItem(RECENT_KEY) } catch { /* ignore */ }
}

/** Fire-and-forget: which suggestion a person picked for which query. */
export function trackPick(query: string, kind: "business" | "category" | "wordPage" | "deal" | "query", target: string) {
  try {
    const body = JSON.stringify({ name: "search_pick", props: { query: query.slice(0, 120), kind, target: target.slice(0, 200) } })
    if (typeof navigator !== "undefined" && navigator.sendBeacon) {
      navigator.sendBeacon("/api/track/event", new Blob([body], { type: "application/json" }))
    } else {
      void fetch("/api/track/event", { method: "POST", headers: { "content-type": "application/json" }, body, keepalive: true }).catch(() => {})
    }
  } catch { /* analytics never breaks search */ }
}

/** Entrance for one suggestion chip; pair with an inline `animationDelay` to stagger a row.
 *  `backwards` (not `both`) so the finished animation lets go of `transform` and the press scale works. */
export const CHIP_IN = "motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-1 motion-safe:duration-300 motion-safe:fill-mode-backwards"
/** Press feedback shared by every chip. */
export const CHIP_PRESS = "[transition:transform_120ms_cubic-bezier(0.23,1,0.32,1),background-color_160ms_ease,border-color_160ms_ease] active:scale-95"
