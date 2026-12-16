import assert from "node:assert/strict"
import { cleanQuery, queryKey, rankPopularQueries, withFallback, packHours, unpackHours, openNowFromIndex, mostLikedFromIndex } from "./suggest"
import type { SearchIndex } from "./instant"

// ── what may be shown as a chip ──
assert.equal(cleanQuery("  Tacos "), "tacos")
assert.equal(cleanQuery("window screens lompoc"), "window screens")
assert.equal(cleanQuery("pizza in Lompoc CA"), "pizza")
assert.equal(cleanQuery("café"), "café")
assert.equal(cleanQuery("a"), null) // too short
assert.equal(cleanQuery("805-555-1234"), null) // phone
assert.equal(cleanQuery("someone@example.com"), null) // email
assert.equal(cleanQuery("123 north h street"), null) // address
assert.equal(cleanQuery("where can i find a plumber"), null) // sentence
assert.equal(cleanQuery("i need tires"), null) // sentence words
assert.equal(cleanQuery("live and love dance productions"), null) // more than three words
assert.equal(cleanQuery("the best restaurant open late tonight"), null) // too long
assert.equal(cleanQuery("lompoc"), "lompoc")
assert.equal(queryKey("Tacos"), queryKey("taco"))
assert.equal(queryKey("café"), queryKey("cafe"))

// ── ranking: distinct visitors, at least two, no session = ignored ──
const pairs = [
  { q: "tacos", s: "a" }, { q: "tacos", s: "b" }, { q: "taco", s: "c" }, { q: "tacos", s: "a" },
  { q: "pizza", s: "a" }, { q: "pizza", s: "d" },
  { q: "john smith", s: "e" }, // one visitor only
  { q: "coffee", s: null }, { q: "coffee", s: null }, // bots
  { q: "mary jones", s: "f" }, { q: "mary jones", s: "g" }, // two visitors, but the directory does not know it
  { q: "805 736 1234", s: "h" }, { q: "805 736 1234", s: "i" },
  { q: null, s: "z" },
]
assert.deepEqual(rankPopularQueries(pairs, { accept: (q) => q !== "mary jones" }), ["tacos", "pizza"])
assert.deepEqual(rankPopularQueries(pairs, { max: 1 }), ["tacos"])
assert.deepEqual(rankPopularQueries([], {}), [])

// ── curated fill ──
const curated = ["tacos", "coffee", "pizza", "haircut", "plumber", "auto repair", "breakfast", "flowers"]
assert.deepEqual(withFallback(["tacos", "pizza"], curated), ["tacos", "pizza", "coffee", "haircut", "plumber", "auto repair"])
assert.deepEqual(withFallback(["a1", "b1", "c1", "d1"], curated), ["a1", "b1", "c1", "d1"]) // four real ones: no filler
assert.deepEqual(withFallback([], curated).length, 6)
assert.equal(withFallback(["one", "two", "three", "four", "five", "six", "seven", "eight", "nine"], curated).length, 8)

// ── hours round trip ──
const hoursJson = {
  mon: { open: "09:00", close: "17:00" },
  tue: { raw: "9-12, 1-5", ranges: [{ open: "09:00", close: "12:00" }, { open: "13:00", close: "17:00" }] },
  wed: { raw: "by appointment" },
  thu: null,
}
const packed = packHours(hoursJson)
assert.deepEqual(packed, ["09:00-17:00", "09:00-12:00,13:00-17:00", "", "", "", "", ""])
const back = unpackHours(packed!)
assert.deepEqual(back.mon, { open: "09:00", close: "17:00" })
assert.deepEqual(back.tue, { raw: "", ranges: [{ open: "09:00", close: "12:00" }, { open: "13:00", close: "17:00" }] })
assert.equal(back.wed, null)
assert.equal(packHours({ wed: { raw: "call us" } }), null) // nothing usable
assert.equal(packHours(null), null)

// ── resolving against the index ──
const allDay = Array.from({ length: 7 }, () => "00:00-23:59")
const never = Array.from({ length: 7 }, () => "")
const index: SearchIndex = {
  v: 1, lb: "https://blob.example/", w: [], c: [],
  b: [
    { i: 1, n: "Always Open Diner", s: "always-open-diner", c: null, l: null, t: 1, k: "" },
    { i: 2, n: "Never Open Shop", s: "never-open-shop", c: null, l: null, t: 0, k: "" },
    { i: 3, n: "Second Diner", s: "second-diner", c: null, l: null, t: 0, k: "" },
  ],
  sg: { q: [], l: [{ i: 3, n: 5 }, { i: 99, n: 4 }, { i: 1, n: 2 }], o: [{ i: 1, h: allDay }, { i: 2, h: never }, { i: 99, h: allDay }, { i: 3, h: allDay }] },
}
// 23:59–00:00 is the one minute "00:00-23:59" does not cover; skip the assertion then.
const hm = new Intl.DateTimeFormat("en-US", { timeZone: "America/Los_Angeles", hour: "2-digit", minute: "2-digit", hour12: false }).format(new Date())
if (!hm.endsWith(":59") || !hm.startsWith("23")) {
  assert.deepEqual(openNowFromIndex(index).map((b) => b.i), [1, 3])
  assert.deepEqual(openNowFromIndex(index, 1).map((b) => b.i), [1])
}
assert.deepEqual(mostLikedFromIndex(index).map((b) => [b.i, b.likes]), [[3, 5], [1, 2]])
assert.deepEqual(openNowFromIndex({ ...index, sg: undefined }), [])
assert.deepEqual(mostLikedFromIndex({ ...index, sg: undefined }), [])

console.log("suggest.test.ts — all assertions passed")
