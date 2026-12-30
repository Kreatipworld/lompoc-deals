export type CanonicalDayHours = { open: string; close: string }
export type RawDayHours = { raw: string; ranges?: Array<CanonicalDayHours> }
export type DayHours = CanonicalDayHours | RawDayHours | null

export type Hours = {
  mon: DayHours
  tue: DayHours
  wed: DayHours
  thu: DayHours
  fri: DayHours
  sat: DayHours
  sun: DayHours
}

export const DAY_KEYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const
export const DAY_LABELS: Record<keyof Hours, string> = {
  mon: "Mon",
  tue: "Tue",
  wed: "Wed",
  thu: "Thu",
  fri: "Fri",
  sat: "Sat",
  sun: "Sun",
}

export function emptyHours(): Hours {
  return { mon: null, tue: null, wed: null, thu: null, fri: null, sat: null, sun: null }
}

export function isCanonical(d: DayHours): d is CanonicalDayHours {
  return d !== null && "open" in d && "close" in d
}

export function isRaw(d: DayHours): d is RawDayHours {
  return d !== null && "raw" in d
}

/** "09:00" → "9:00 AM"; "17:30" → "5:30 PM" */
export function format12h(hhmm: string): string {
  const [h, m] = hhmm.split(":").map((s) => parseInt(s, 10))
  if (Number.isNaN(h) || Number.isNaN(m)) return hhmm
  const period = h >= 12 ? "PM" : "AM"
  const hr = h % 12 === 0 ? 12 : h % 12
  return `${hr}:${m.toString().padStart(2, "0")} ${period}`
}

/** Optional UI strings so /es pages can render "Lun … Dom" and "Cerrado" (see `hoursUi` messages). */
export type HoursLabels = { days: Record<keyof Hours, string>; closed: string }

/** `closedLabel` defaults to English so existing callers keep working. */
export function formatHoursLine(d: DayHours, closedLabel: string = "Closed"): string {
  if (d === null) return closedLabel
  if (isRaw(d)) return d.raw
  return `${format12h(d.open)} – ${format12h(d.close)}`
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map((s) => parseInt(s, 10))
  if (Number.isNaN(h) || Number.isNaN(m)) return NaN
  return h * 60 + m
}

function rangeCoversMinute(open: number, close: number, cur: number): boolean {
  if (Number.isNaN(open) || Number.isNaN(close)) return false
  if (close > open) return cur >= open && cur < close
  if (close < open) return cur >= open // pre-midnight portion
  return false
}

function rangeWrapsTo(open: number, close: number, cur: number): boolean {
  if (Number.isNaN(open) || Number.isNaN(close)) return false
  return close < open && cur < close // post-midnight portion from previous day
}

/** Lompoc's weekday key, yesterday's key and minute of the day, right now. */
function lompocNow(): { todayKey: keyof Hours; yesterdayKey: keyof Hours; cur: number } | null {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Los_Angeles",
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(new Date())

  const weekday = parts.find((p) => p.type === "weekday")?.value ?? ""
  const hour = parseInt(parts.find((p) => p.type === "hour")?.value ?? "NaN", 10)
  const minute = parseInt(parts.find((p) => p.type === "minute")?.value ?? "NaN", 10)
  if (Number.isNaN(hour) || Number.isNaN(minute)) return null

  const weekdayMap: Record<string, keyof Hours> = {
    Sun: "sun", Mon: "mon", Tue: "tue", Wed: "wed", Thu: "thu", Fri: "fri", Sat: "sat",
  }
  const todayKey = weekdayMap[weekday]
  if (!todayKey) return null
  const todayIdx = DAY_KEYS.indexOf(todayKey)
  const yesterdayKey = DAY_KEYS[(todayIdx + DAY_KEYS.length - 1) % DAY_KEYS.length]
  return { todayKey, yesterdayKey, cur: (hour % 24) * 60 + minute }
}

/** The "HH:MM" closing time of the range open right now, or null when closed or hours are unknown. */
export function openUntil(hours: Hours | null | undefined): string | null {
  if (!hours) return null
  const now = lompocNow()
  if (!now) return null
  for (const r of rangesOf(hours[now.todayKey])) {
    if (rangeCoversMinute(toMinutes(r.open), toMinutes(r.close), now.cur)) return r.close
  }
  for (const r of rangesOf(hours[now.yesterdayKey])) {
    if (rangeWrapsTo(toMinutes(r.open), toMinutes(r.close), now.cur)) return r.close
  }
  return null
}

/** Determine if a business is open right now in Lompoc's timezone. Handles ranges that cross midnight and multi-range days (e.g. pharmacies with lunch breaks). */
export function isOpenNow(hours: Hours | null | undefined): boolean {
  return openUntil(hours) !== null
}

function rangesOf(d: DayHours): Array<CanonicalDayHours> {
  if (d === null) return []
  if (isCanonical(d)) return [d]
  return d.ranges ?? []
}

export function filterOpenNow<T extends { hoursJson: unknown }>(items: T[]): T[] {
  return items.filter((b) => {
    const hours = parseHours(b.hoursJson)
    const anyDay = DAY_KEYS.some((k) => hours[k] !== null)
    // Unknown hours are kept — never falsely claim a business is closed.
    return !anyDay || isOpenNow(hours)
  })
}

/** Coerce unknown JSON into canonical Hours. Accepts the canonical shape AND raw-shape entries (with optional structured ranges). Unknown shapes → null per day. */
export function parseHours(json: unknown): Hours {
  const out = emptyHours()
  if (!json || typeof json !== "object") return out
  const obj = json as Record<string, unknown>
  for (const k of DAY_KEYS) {
    const v = obj[k]
    if (v && typeof v === "object") {
      const vo = v as Record<string, unknown>
      if (typeof vo.open === "string" && typeof vo.close === "string") {
        out[k] = { open: vo.open, close: vo.close }
      } else if (typeof vo.raw === "string") {
        const ranges = Array.isArray(vo.ranges)
          ? vo.ranges
              .filter((r): r is { open: string; close: string } =>
                typeof r === "object" && r !== null &&
                typeof (r as Record<string, unknown>).open === "string" &&
                typeof (r as Record<string, unknown>).close === "string"
              )
              .map((r) => ({ open: r.open, close: r.close }))
          : undefined
        out[k] = ranges && ranges.length > 0 ? { raw: vo.raw, ranges } : { raw: vo.raw }
      }
    }
  }
  return out
}
