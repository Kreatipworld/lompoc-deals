"use client"

/**
 * Browser side of likes. Three small pieces of state:
 *  - a random device id (localStorage) — the "who" of a like, no account;
 *  - the set of things this device liked (localStorage) — so the heart is
 *    filled the moment a page opens, with no request;
 *  - every count on the site, fetched once per page load from the CDN-cached
 *    GET /api/likes and shared by every heart on the page.
 * A count the server just returned for our own tap outranks the cached
 * document for a few minutes, so a like never appears to "un-count" itself.
 */
export type LikeTarget = "business" | "deal"

type Counts = { b: Record<string, number>; d: Record<string, number> }
type Override = { n: number; t: number }

const DEVICE_KEY = "ll_device"
const LIKED_KEY = "ll_likes"
const OVERRIDE_KEY = "ll_like_counts"
const OVERRIDE_TTL = 5 * 60_000

let liked: Set<string> | null = null
let overrides: Record<string, Override> = {}
let counts: Counts | null = null
let countsPromise: Promise<void> | null = null
let version = 0
const listeners = new Set<() => void>()

const key = (type: LikeTarget, id: number) => `${type === "business" ? "b" : "d"}:${id}`

function emit() {
  version++
  listeners.forEach((l) => l())
}

function readJson<T>(k: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(k)
    return raw ? (JSON.parse(raw) as T) : fallback
  } catch {
    return fallback
  }
}

function writeJson(k: string, v: unknown) {
  try {
    window.localStorage.setItem(k, JSON.stringify(v))
  } catch {
    // private mode / storage full — likes still work for this page view
  }
}

function uuid(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID()
  // RFC 4122 v4 from getRandomValues, for older Safari on plain http previews
  const b = new Uint8Array(16)
  crypto.getRandomValues(b)
  b[6] = (b[6] & 0x0f) | 0x40
  b[8] = (b[8] & 0x3f) | 0x80
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("")
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`
}

function deviceId(): string {
  let id = ""
  try {
    id = window.localStorage.getItem(DEVICE_KEY) ?? ""
  } catch {}
  if (!id) {
    id = uuid()
    try {
      window.localStorage.setItem(DEVICE_KEY, id)
    } catch {}
  }
  return id
}

function ensureLoaded() {
  if (liked) return
  liked = new Set(readJson<string[]>(LIKED_KEY, []))
  const now = Date.now()
  const stored = readJson<Record<string, Override>>(OVERRIDE_KEY, {})
  overrides = {}
  for (const k of Object.keys(stored)) {
    if (now - stored[k].t < OVERRIDE_TTL) overrides[k] = stored[k]
  }
}

function loadCounts() {
  if (countsPromise) return
  countsPromise = fetch("/api/likes")
    .then((r) => (r.ok ? r.json() : null))
    .then((d: Counts | null) => {
      counts = d && d.b && d.d ? { b: d.b, d: d.d } : { b: {}, d: {} }
      emit()
    })
    .catch(() => {
      counts = { b: {}, d: {} }
      emit()
    })
}

export function subscribeLikes(listener: () => void): () => void {
  listeners.add(listener)
  ensureLoaded()
  loadCounts()
  return () => {
    listeners.delete(listener)
  }
}

export function likesVersion(): number {
  return version
}

export function readLike(type: LikeTarget, id: number): { liked: boolean; count: number | null } {
  if (!liked) return { liked: false, count: null }
  const k = key(type, id)
  const isLiked = liked.has(k)
  const o = overrides[k]
  if (o && Date.now() - o.t < OVERRIDE_TTL) return { liked: isLiked, count: o.n }
  if (!counts) return { liked: isLiked, count: null }
  const n = (type === "business" ? counts.b : counts.d)[String(id)] ?? 0
  // The cached document can trail our own like by a minute; never show 0 next to a filled heart.
  return { liked: isLiked, count: isLiked ? Math.max(n, 1) : n }
}

export async function setLike(type: LikeTarget, id: number, on: boolean): Promise<void> {
  ensureLoaded()
  const k = key(type, id)
  const before = readLike(type, id)
  const guess = Math.max(0, (before.count ?? 0) + (on ? 1 : -1) * (before.liked === on ? 0 : 1))
  const apply = (isOn: boolean, n: number) => {
    if (isOn) liked!.add(k)
    else liked!.delete(k)
    overrides[k] = { n, t: Date.now() }
    writeJson(LIKED_KEY, Array.from(liked!))
    writeJson(OVERRIDE_KEY, overrides)
    emit()
  }
  apply(on, guess) // optimistic: the heart answers the tap immediately
  try {
    const res = await fetch("/api/likes", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ type, id, deviceId: deviceId(), on }),
    })
    if (!res.ok) throw new Error(String(res.status))
    const data = (await res.json()) as { liked: boolean; count: number }
    apply(data.liked, data.count)
  } catch {
    apply(before.liked, before.count ?? 0) // put it back; the tap did not land
  }
}
