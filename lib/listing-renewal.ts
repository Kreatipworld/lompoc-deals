/**
 * Home-listing renewal: the 60-day lifetime, the "expires in 7 days" reminder
 * flag, and the signed one-tap renew link used in that reminder.
 *
 * Pure (node:crypto only) so lib/listing-renewal.test.ts can run without a DB.
 *
 * The renew token signs (listing id, the exact expiry it was issued for) with
 * AUTH_SECRET — the same secret/HMAC pattern as the unsubscribe links. Because
 * the expiry is part of the signature, a link works once per cycle: after a
 * renewal expires_at moves and the old link reads "already renewed".
 */
import crypto from "node:crypto"

/** A home stays on /homes this long after it is posted or renewed. */
export const LISTING_DAYS = 60
/** The reminder goes out when a live listing has this many days (or fewer) left. */
export const REMINDER_DAYS_BEFORE = 7
/** A renew link stops working this long after the expiry it was issued for. */
export const RENEW_LINK_GRACE_DAYS = 30

const DAY_MS = 24 * 60 * 60 * 1000

/** Fresh expiry: LISTING_DAYS from `from` (default now). */
export function listingExpiry(from = new Date()): Date {
  return new Date(from.getTime() + LISTING_DAYS * DAY_MS)
}

/** Env flag — reminders send only when LISTING_EXPIRY_REMINDERS is exactly "on". */
export function listingRemindersEnabled(env: Record<string, string | undefined> = process.env): boolean {
  return (env.LISTING_EXPIRY_REMINDERS ?? "").trim().toLowerCase() === "on"
}

/** Whole days left, rounded up (a listing expiring in 6d 2h has "7 days" left). */
export function daysLeft(expiresAt: Date, now = new Date()): number {
  return Math.ceil((expiresAt.getTime() - now.getTime()) / DAY_MS)
}

/** True when a live listing is inside the reminder window (not yet expired, ≤ 7 days left). */
export function inReminderWindow(expiresAt: Date, now = new Date()): boolean {
  const ms = expiresAt.getTime() - now.getTime()
  return ms > 0 && ms <= REMINDER_DAYS_BEFORE * DAY_MS
}

function sign(listingId: number, expiresAtMs: number, secret: string): string {
  return crypto
    .createHmac("sha256", secret)
    .update(`listing-renew:${listingId}:${expiresAtMs}`)
    .digest("base64url")
    .slice(0, 32)
}

export function renewToken(listingId: number, expiresAt: Date, secret = process.env.AUTH_SECRET || ""): string {
  return sign(listingId, expiresAt.getTime(), secret)
}

export type RenewCheck =
  | { ok: true; listingId: number; expiresAtMs: number }
  | { ok: false; reason: "malformed" | "bad-signature" | "too-old" | "no-secret" }

/** Verify the query params of a renew link (l = listing id, x = expiry ms, t = token). */
export function verifyRenewParams(
  params: { l?: string | null; x?: string | null; t?: string | null },
  now = new Date(),
  secret = process.env.AUTH_SECRET || ""
): RenewCheck {
  if (!secret) return { ok: false, reason: "no-secret" }
  const listingId = Number(params.l)
  const expiresAtMs = Number(params.x)
  const token = params.t ?? ""
  if (!Number.isInteger(listingId) || listingId <= 0 || !Number.isInteger(expiresAtMs) || expiresAtMs <= 0 || !token) {
    return { ok: false, reason: "malformed" }
  }
  const want = Buffer.from(sign(listingId, expiresAtMs, secret))
  const got = Buffer.from(token)
  if (want.length !== got.length || !crypto.timingSafeEqual(want, got)) return { ok: false, reason: "bad-signature" }
  if (now.getTime() > expiresAtMs + RENEW_LINK_GRACE_DAYS * DAY_MS) return { ok: false, reason: "too-old" }
  return { ok: true, listingId, expiresAtMs }
}

/** Path (no origin) of the one-tap renew page for a listing's current expiry. */
export function renewPath(listingId: number, expiresAt: Date, locale: "en" | "es" = "en", secret?: string): string {
  const q = new URLSearchParams({
    l: String(listingId),
    x: String(expiresAt.getTime()),
    t: renewToken(listingId, expiresAt, secret),
  })
  if (locale === "es") q.set("lang", "es")
  return `/api/listings/renew?${q.toString()}`
}

// ── reminder planning (pure; the cron feeds it DB rows) ─────────────────────

/** Owner accounts created by our own tooling — never real agents to email. */
export const PLACEHOLDER_EMAILS = [
  "system@lompocdeals.test",
  "scraper@lompocdeals.system",
  "seedowner@lompocdeals.internal",
  "owner@lompocdeals.test",
  "demo-deals@lompoc-locals.local",
]

export type ReminderCandidate = {
  listingId: number
  expiresAt: Date
  ownerEmail: string | null
  businessEmail: string | null
  alreadySent: boolean
}

export type ReminderSkipReason = "already-sent" | "no-email" | "placeholder" | "suppressed" | "outside-window"

export type ReminderPlan<T extends ReminderCandidate> = T & {
  to: string | null
  action: "send" | "skip"
  reason?: ReminderSkipReason
}

/**
 * Decide, per listing, whether the reminder goes out and to whom. The login
 * owner's address wins (they are the one who can renew); the business contact
 * email is the fallback. Addresses in email_suppressions are respected.
 */
export function planReminders<T extends ReminderCandidate>(
  rows: T[],
  opts: { suppressed: Set<string>; now?: Date }
): ReminderPlan<T>[] {
  const now = opts.now ?? new Date()
  return rows.map((r) => {
    const to = (r.ownerEmail || r.businessEmail || "").trim().toLowerCase() || null
    const skip = (reason: ReminderSkipReason): ReminderPlan<T> => ({ ...r, to, action: "skip", reason })
    if (!inReminderWindow(r.expiresAt, now)) return skip("outside-window")
    if (r.alreadySent) return skip("already-sent")
    if (!to) return skip("no-email")
    if (PLACEHOLDER_EMAILS.includes(to)) return skip("placeholder")
    if (opts.suppressed.has(to)) return skip("suppressed")
    return { ...r, to, action: "send" }
  })
}
