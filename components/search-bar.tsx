"use client"

import { useLocale, useTranslations } from "next-intl"
import { useRouter } from "@/i18n/navigation"
import { Search, Building2, Tag, LayoutGrid, BookOpen, Clock, X, Heart } from "lucide-react"
import { SafeImage } from "@/components/safe-image"
import { LikeButton } from "@/components/like-button"
import { useEffect, useRef, useState, useCallback, useMemo } from "react"
import { createPortal } from "react-dom"
import { instantSearch, logoUrl, type SearchIndex, type InstantResults } from "@/lib/search/instant"
import { mostLikedFromIndex, openNowFromIndex, withFallback } from "@/lib/search/suggest"
import { categoryLabel } from "@/lib/category-label"
import { AskLompoc } from "@/components/ask-lompoc"
import { CHIP_IN, CHIP_PRESS, clearRecent, pushRecent, readRecent, trackPick } from "@/lib/search/client"

const INDEX_KEY = "ll_search_index_v1"

type DealHit = { id: number; title: string; discountText: string | null; bizId: number; bizName: string; bizSlug: string }
type Suggestion =
  | { type: "wordPage"; slug: string; label: string }
  | { type: "category"; slug: string; label: string; count: number }
  | { type: "biz"; id: number; slug: string; label: string; sub?: string; logoUrl: string | null; member: boolean }
  | { type: "deal"; slug: string; label: string; sub: string; discount: string | null }

// ─── Index: fetched once per page load, kept for the session ─────────────────
let indexPromise: Promise<SearchIndex | null> | null = null
function loadIndex(): Promise<SearchIndex | null> {
  if (indexPromise) return indexPromise
  indexPromise = (async () => {
    try {
      const cached = sessionStorage.getItem(INDEX_KEY)
      if (cached) {
        const parsed = JSON.parse(cached) as { at: number; index: SearchIndex }
        if (Date.now() - parsed.at < 10 * 60 * 1000 && parsed.index?.v === 1) return parsed.index
      }
    } catch { /* storage unavailable — fetch instead */ }
    try {
      const res = await fetch("/api/search/index")
      if (!res.ok) throw new Error(String(res.status))
      const index = (await res.json()) as SearchIndex
      try { sessionStorage.setItem(INDEX_KEY, JSON.stringify({ at: Date.now(), index })) } catch { /* ignore */ }
      return index
    } catch {
      indexPromise = null // let a later focus retry
      return null
    }
  })()
  return indexPromise
}

function useTypewriter(examples: string[], active: boolean) {
  const [displayed, setDisplayed] = useState("")
  const [exIdx, setExIdx] = useState(0)
  const [phase, setPhase] = useState<"typing" | "pausing" | "erasing">("typing")
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    if (!active) {
      setDisplayed("")
      return
    }
    const current = examples[exIdx]
    if (phase === "typing") {
      if (displayed.length < current.length) {
        timerRef.current = setTimeout(() => setDisplayed(current.slice(0, displayed.length + 1)), 55)
      } else {
        timerRef.current = setTimeout(() => setPhase("pausing"), 1800)
      }
    } else if (phase === "pausing") {
      timerRef.current = setTimeout(() => setPhase("erasing"), 400)
    } else {
      if (displayed.length > 0) {
        timerRef.current = setTimeout(() => setDisplayed(displayed.slice(0, -1)), 30)
      } else {
        setExIdx((i) => (i + 1) % examples.length)
        setPhase("typing")
      }
    }
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [active, displayed, exIdx, phase, examples])

  return displayed
}

export function SearchBar({
  defaultValue = "",
  size = "default",
  autoFocus = false,
  scrim = false,
  onNavigate,
  mobileSheet = false,
  initialPopular,
}: {
  defaultValue?: string
  size?: "default" | "lg"
  /** Focus the input on mount (used by the header search overlay). */
  autoFocus?: boolean
  /** Dim the page behind the suggestions so they read as a floating panel
   *  instead of colliding with content below (used on the inline hero). */
  scrim?: boolean
  /** Called after any navigation, so a wrapping overlay can close itself. */
  onNavigate?: () => void
  /** Full-screen phone mode: the panel renders inline under the input instead of floating. */
  mobileSheet?: boolean
  /** Real popular searches already rendered with the page (homepage hero), so the
   *  empty box shows the same words at once instead of waiting for the index. */
  initialPopular?: string[]
}) {
  const locale = useLocale()
  const t = useTranslations("searchBar")
  const ts = useTranslations("searchSuggest")
  const tl = useTranslations("likes")
  const tcat = useTranslations("categoryLabels")
  const router = useRouter()
  const isLarge = size === "lg"
  const inputRef = useRef<HTMLInputElement>(null)
  const containerRef = useRef<HTMLDivElement>(null)
  const formRef = useRef<HTMLFormElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)

  const [value, setValue] = useState(defaultValue)
  const [focused, setFocused] = useState(false)
  const [index, setIndex] = useState<SearchIndex | null>(null)
  /** True once the index has arrived or failed — until then the suggestions show placeholders. */
  const [indexSettled, setIndexSettled] = useState(false)
  const [local, setLocal] = useState<InstantResults | null>(null)
  const [deals, setDeals] = useState<DealHit[]>([])
  const [recent, setRecent] = useState<string[]>([])
  const [activeIdx, setActiveIdx] = useState(-1)
  const dealTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const dealSeq = useRef(0)

  const [anchor, setAnchor] = useState<{ left: number; top: number; bottom: number; width: number; height: number } | null>(null)
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  const showTypewriter = focused === false && value === ""
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const examples = useMemo(() => ts.raw("examples") as string[], [locale])
  const typedPlaceholder = useTypewriter(examples, showTypewriter)

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus()
  }, [autoFocus])

  // The index arrives once; until then, typing still works (Enter searches the server).
  const ensureIndex = useCallback(() => {
    if (index) return
    void loadIndex().then((ix) => { if (ix) setIndex(ix); setIndexSettled(true) })
  }, [index])

  // Instant local matching on every keystroke — no debounce, no network.
  useEffect(() => {
    if (!index) return
    const q = value.trim()
    setLocal(q.length >= 2 ? instantSearch(index, q, 8) : null)
  }, [index, value])

  // Deals still come from the server (they change hourly); debounced, and never reorder local hits.
  const fetchDeals = useCallback(async (q: string) => {
    const seq = ++dealSeq.current
    try {
      const res = await fetch(`/api/search/autocomplete?q=${encodeURIComponent(q)}&locale=${locale}`)
      const data = (await res.json()) as { deals?: DealHit[] }
      if (seq === dealSeq.current) setDeals((data.deals ?? []).slice(0, 3))
    } catch {
      if (seq === dealSeq.current) setDeals([])
    }
  }, [locale])

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const q = e.target.value
    setValue(q)
    setActiveIdx(-1)
    ensureIndex()
    if (dealTimer.current) clearTimeout(dealTimer.current)
    if (q.trim().length < 2) { setDeals([]); return }
    dealTimer.current = setTimeout(() => fetchDeals(q.trim()), 200)
  }

  const close = () => {
    setLocal(null)
    setDeals([])
    setFocused(false)
    setActiveIdx(-1)
  }

  const go = (href: string) => {
    close()
    router.push(href)
    onNavigate?.()
  }
  const navigateToSearch = (q: string) => {
    const query = q.trim()
    if (!query) return
    pushRecent(query)
    trackPick(query, "query", `/search?q=${query}`)
    setValue(query)
    go(`/search?q=${encodeURIComponent(query)}`)
  }
  const pick = (s: Suggestion) => {
    const q = value.trim()
    if (q) pushRecent(q)
    if (s.type === "biz") { trackPick(q, "business", s.slug); setValue(""); go(`/biz/${s.slug}`) }
    else if (s.type === "category") { trackPick(q, "category", s.slug); setValue(""); go(`/category/${s.slug}`) }
    else if (s.type === "wordPage") { trackPick(q, "wordPage", s.slug); setValue(""); go(`/find/${s.slug}`) }
    else { trackPick(q, "deal", s.slug); setValue(""); go(`/biz/${s.slug}`) }
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (activeIdx >= 0 && suggestions[activeIdx]) pick(suggestions[activeIdx])
    else navigateToSearch(value)
  }

  // Close on outside click (the panel is portalled, so both trees count as inside).
  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node
      if (containerRef.current?.contains(target)) return
      if (panelRef.current?.contains(target)) return
      close()
    }
    document.addEventListener("mousedown", onDown)
    return () => document.removeEventListener("mousedown", onDown)
  }, [])

  const suggestions = useMemo<Suggestion[]>(() => {
    if (!local) return []
    const title = (w: { en: string; es: string }) => (locale === "es" ? w.es : w.en)
    return [
      ...local.wordPages.map((w) => ({ type: "wordPage" as const, slug: w.s, label: title(w) })),
      ...local.categories.map((c) => ({ type: "category" as const, slug: c.s, label: categoryLabel(tcat, c.s, c.n), count: c.c })),
      ...local.businesses.map((b) => ({ type: "biz" as const, id: b.i, slug: b.s, label: b.n, sub: b.c ? categoryLabel(tcat, b.c, index?.c.find((c) => c.s === b.c)?.n) : undefined, logoUrl: b.logoUrl, member: b.t > 0 })),
      ...deals.map((d) => ({ type: "deal" as const, slug: d.bizSlug, label: d.title, sub: d.bizName, discount: d.discountText })),
    ]
  }, [local, deals, locale, index, tcat])

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") { close(); inputRef.current?.blur(); return }
    if (!suggestions.length) return
    if (e.key === "ArrowDown") {
      e.preventDefault()
      setActiveIdx((i) => Math.min(i + 1, suggestions.length - 1))
    } else if (e.key === "ArrowUp") {
      e.preventDefault()
      setActiveIdx((i) => Math.max(i - 1, -1))
    }
  }

  const typed = value.trim().length >= 2
  const hasResults = suggestions.length > 0
  const showDropdown = focused && typed && (hasResults || !!index)
  const showIdle = focused && !typed
  const panelOpen = showDropdown || showIdle

  useEffect(() => {
    if (!panelOpen || mobileSheet) return
    const measure = () => {
      const r = formRef.current?.getBoundingClientRect()
      if (r) setAnchor({ left: r.left, top: r.top, bottom: r.bottom, width: r.width, height: r.height })
    }
    measure()
    window.addEventListener("scroll", measure, true)
    window.addEventListener("resize", measure)
    return () => {
      window.removeEventListener("scroll", measure, true)
      window.removeEventListener("resize", measure)
    }
  }, [panelOpen, mobileSheet])

  // Portal (desktop) or inline sheet (phones). See the earlier note: as an absolute child the panel
  // lost the z-order fight with positioned cards below the hero, so it lives on <body>.
  const portal = (node: React.ReactNode) => {
    if (mobileSheet) return <div ref={panelRef} className="mt-2">{node}</div>
    return mounted && anchor
      ? createPortal(
          <div ref={panelRef} style={{ position: "fixed", left: anchor.left, top: anchor.bottom, width: anchor.width, zIndex: 100 }}>
            {node}
          </div>,
          document.body
        )
      : null
  }

  const panelShell = mobileSheet
    ? "max-h-[calc(100dvh-6rem)] overflow-y-auto overscroll-contain rounded-2xl border border-border bg-background shadow-sm"
    : "max-h-[min(70vh,32rem)] overflow-y-auto rounded-b-2xl border border-t-0 border-border bg-background shadow-xl motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-top-1 motion-safe:duration-150"
  const row = `flex w-full items-center gap-3 px-4 text-left transition-colors hover:bg-accent ${mobileSheet ? "min-h-[48px] py-3" : "min-h-[44px] py-2.5"}`
  const heading = "px-4 pt-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground"
  const iconBox = "flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"

  // ─── "What are you looking for?" — what the empty box offers ───────────────
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const fallbackQueries = useMemo(() => ts.raw("fallbackQueries") as string[], [locale])
  // Words rendered with the page win (no reshuffle when the index lands); otherwise the index's.
  const popularReady = !!initialPopular || indexSettled
  const popularQueries = useMemo(
    () => withFallback(initialPopular ?? index?.sg?.q ?? [], fallbackQueries),
    [initialPopular, index, fallbackQueries]
  )
  // Recomputed on every focus so "open now" is true at the moment of asking.
  const openNow = useMemo(() => (index && focused ? openNowFromIndex(index, 4) : []), [index, focused])
  const mostLiked = useMemo(() => (index ? mostLikedFromIndex(index, 4) : []), [index])
  const catName = (slug: string | null) => (slug ? categoryLabel(tcat, slug, index?.c.find((c) => c.s === slug)?.n) : undefined)

  const chip = `flex min-h-[40px] max-w-full items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 text-sm hover:border-primary hover:bg-accent ${CHIP_PRESS} ${CHIP_IN}`
  const chipRow = "flex flex-wrap gap-2 px-4 pb-3 pt-1"
  /** Stagger: 28 ms per chip across the whole panel, capped so the last group never lags. */
  const delay = (n: number) => ({ animationDelay: `${Math.min(n, 14) * 28}ms` })
  const bizLogo = (l: string | null, name: string) => {
    const src = index ? logoUrl(index, l) : null
    const blank = <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary"><Building2 className="h-3 w-3" /></span>
    return src ? <SafeImage src={src} alt={name} optWidth={64} className="h-6 w-6 flex-shrink-0 rounded-full object-cover" fallback={blank} /> : blank
  }

  return (
    <div ref={containerRef} className={`relative w-full ${panelOpen && !mobileSheet ? "z-[101]" : ""}`}>
      {scrim && panelOpen && !mobileSheet && mounted && anchor &&
        createPortal(
          <div
            aria-hidden
            className="fixed motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-150"
            style={{ zIndex: 99, left: anchor.left, top: anchor.top, width: anchor.width, height: anchor.height, borderRadius: "9999px 9999px 0 0", boxShadow: "0 0 0 9999px rgba(0,0,0,0.34)", pointerEvents: "none" }}
          />,
          document.body
        )}
      <form ref={formRef} onSubmit={handleSubmit} className="relative w-full" role="search">
        <Search className={`pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-muted-foreground ${isLarge ? "h-5 w-5" : "h-4 w-4"}`} />
        {showTypewriter && typedPlaceholder && (
          <span aria-hidden className={`pointer-events-none absolute top-1/2 -translate-y-1/2 select-none text-muted-foreground/60 ${isLarge ? "left-12 text-base" : "left-11 text-sm"}`}>
            {typedPlaceholder}
            <span className="ml-px inline-block w-[2px] animate-pulse bg-muted-foreground/60 align-middle" style={{ height: "1em" }} />
          </span>
        )}
        <input
          ref={inputRef}
          name="q"
          type="search"
          inputMode="search"
          enterKeyHint="search"
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          value={value}
          onChange={handleChange}
          onFocus={() => { setFocused(true); ensureIndex(); setRecent(readRecent()) }}
          onKeyDown={handleKeyDown}
          aria-label={ts("placeholder")}
          placeholder={showTypewriter ? "" : ts("placeholder")}
          className={`w-full rounded-full border border-border bg-background pl-12 pr-10 shadow-sm outline-none [&::-webkit-search-cancel-button]:hidden ring-primary/20 transition focus:border-primary focus:ring-4 ${isLarge ? "h-14 text-base" : "h-11 text-sm"} ${panelOpen && !mobileSheet ? "rounded-b-none rounded-t-full ring-4" : ""}`}
        />
        {value && (
          <button
            type="button"
            aria-label={t("cancel")}
            onMouseDown={(e) => { e.preventDefault(); setValue(""); setLocal(null); setDeals([]); inputRef.current?.focus() }}
            className="absolute right-3 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-accent hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </form>

      {showDropdown && portal(
        <div className={panelShell} role="listbox">
          {(() => {
            let i = -1
            const idx = () => ++i
            const wordPages = suggestions.filter((s) => s.type === "wordPage")
            const cats = suggestions.filter((s) => s.type === "category")
            const bizs = suggestions.filter((s) => s.type === "biz")
            const dealRows = suggestions.filter((s) => s.type === "deal")
            return (
              <>
                {wordPages.length > 0 && (
                  <div>
                    <div className={heading}>{t("pages")}</div>
                    {wordPages.map((s) => { const n = idx(); return (
                      <button key={`w-${s.slug}`} type="button" role="option" aria-selected={activeIdx === n} onMouseDown={() => pick(s)} className={`${row} ${activeIdx === n ? "bg-accent" : ""}`}>
                        <div className={iconBox}><BookOpen className="h-3.5 w-3.5" /></div>
                        <p className="min-w-0 flex-1 truncate text-sm font-medium">{s.label}</p>
                        <span className="text-xs text-muted-foreground">{t("wordPage")}</span>
                      </button>
                    ) })}
                  </div>
                )}
                {cats.length > 0 && (
                  <div>
                    <div className={heading}>{t("categories")}</div>
                    {cats.map((s) => { const n = idx(); return s.type === "category" && (
                      <button key={`c-${s.slug}`} type="button" role="option" aria-selected={activeIdx === n} onMouseDown={() => pick(s)} className={`${row} ${activeIdx === n ? "bg-accent" : ""}`}>
                        <div className={iconBox}><LayoutGrid className="h-3.5 w-3.5" /></div>
                        <p className="min-w-0 flex-1 truncate text-sm font-medium">{s.label}</p>
                        <span className="flex-shrink-0 text-xs text-muted-foreground">{t("placesCount", { count: s.count })}</span>
                      </button>
                    ) })}
                  </div>
                )}
                {bizs.length > 0 && (
                  <div>
                    <div className={heading}>{t("businesses")}</div>
                    {bizs.map((s) => { const n = idx(); return s.type === "biz" && (
                      <div key={`b-${s.slug}`} role="option" aria-selected={activeIdx === n} onMouseDown={() => pick(s)} className={`${row} cursor-pointer ${activeIdx === n ? "bg-accent" : ""}`}>
                        {s.logoUrl ? (
                          <SafeImage src={s.logoUrl} alt={s.label} className="h-8 w-8 flex-shrink-0 rounded-lg object-cover" fallback={<div className={iconBox}><Building2 className="h-3.5 w-3.5" /></div>} />
                        ) : (
                          <div className={iconBox}><Building2 className="h-3.5 w-3.5" /></div>
                        )}
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{s.label}</p>
                          {s.sub && <p className="truncate text-xs text-muted-foreground">{s.sub}</p>}
                        </div>
                        {s.member && <span className="flex-shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[10px] font-bold text-primary">{t("member")}</span>}
                        {/* The heart must not pick the row: rows navigate on mousedown, so swallow it here
                            (preventDefault also keeps the caret in the search field). */}
                        <span className="flex-shrink-0" onMouseDown={(e) => { e.preventDefault(); e.stopPropagation() }}>
                          <LikeButton type="business" id={s.id} variant="inline" />
                        </span>
                      </div>
                    ) })}
                  </div>
                )}
                {dealRows.length > 0 && (
                  <div className={bizs.length > 0 ? "border-t" : ""}>
                    <div className={heading}>{t("deals")}</div>
                    {dealRows.map((s) => { const n = idx(); return s.type === "deal" && (
                      <button key={`d-${s.slug}-${s.label}`} type="button" role="option" aria-selected={activeIdx === n} onMouseDown={() => pick(s)} className={`${row} ${activeIdx === n ? "bg-accent" : ""}`}>
                        <div className={iconBox}><Tag className="h-3.5 w-3.5" /></div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium">{s.label}</p>
                          <p className="truncate text-xs text-muted-foreground">{s.sub}</p>
                        </div>
                        {s.discount && <span className="flex-shrink-0 rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-semibold text-primary">{s.discount}</span>}
                      </button>
                    ) })}
                  </div>
                )}
                {/* ── NO-RESULTS STATE ─────────────────────────────────────────────
                    Shown when the typed query matches nothing in the index (and no deals).
                    `value.trim()` is the query. Add anything else for this state inside
                    this block, e.g. <AskLompoc query={value.trim()} /> under the message. */}
                {!hasResults && (
                  <div data-search-state="no-results">
                    <div className="px-4 py-3 text-sm text-muted-foreground">{t("noMatch")}</div>
                    <div className="px-3 pb-3">
                      <AskLompoc query={value.trim()} variant="quiet" />
                    </div>
                  </div>
                )}
                <div className="border-t px-4 py-2">
                  <button type="button" onMouseDown={() => navigateToSearch(value)} className="flex min-h-[40px] w-full items-center gap-2 text-xs text-muted-foreground transition-colors hover:text-foreground">
                    <Search className="h-3 w-3" />
                    {t("searchFor")} &ldquo;<span className="font-medium text-foreground">{value.trim()}</span>&rdquo;
                  </button>
                </div>
              </>
            )
          })()}
        </div>
      )}

      {/* ── EMPTY BOX: "What are you looking for?" — recent, popular this week, open now, most liked ── */}
      {showIdle && portal(
        <div className={panelShell} data-search-state="suggestions">
          {recent.length > 0 && (
            <div>
              <div className={`${heading} flex items-center justify-between`}>
                <span>{t("recent")}</span>
                <button type="button" onMouseDown={(e) => { e.preventDefault(); clearRecent(); setRecent([]) }} className="normal-case tracking-normal hover:text-foreground">{t("clearRecent")}</button>
              </div>
              {recent.map((q) => (
                <button key={q} type="button" onClick={() => navigateToSearch(q)} className={row}>
                  <div className={iconBox}><Clock className="h-3.5 w-3.5" /></div>
                  <p className="min-w-0 flex-1 truncate text-sm">{q}</p>
                </button>
              ))}
            </div>
          )}

          <div className={heading}>{ts("popularTitle")}</div>
          {popularReady ? (
            <div className={chipRow}>
              {popularQueries.map((q, n) => (
                <button key={q} type="button" onClick={() => navigateToSearch(q)} style={delay(n)} className={chip}>
                  <Search className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                  <span className="truncate">{q}</span>
                </button>
              ))}
            </div>
          ) : (
            // Same height as the real row, so nothing jumps when the words arrive.
            <div className={chipRow} aria-hidden>
              {[72, 88, 64, 96, 80].map((w, n) => (
                <span key={n} className="h-10 rounded-full bg-muted motion-safe:animate-pulse" style={{ width: w }} />
              ))}
            </div>
          )}

          {openNow.length > 0 && (
            <>
              <div className={`${heading} flex items-center gap-1.5`}>
                <span className="relative flex h-2 w-2">
                  <span className="absolute inline-flex h-full w-full rounded-full bg-success opacity-60 motion-safe:animate-ping" />
                  <span className="relative inline-flex h-2 w-2 rounded-full bg-success" />
                </span>
                {ts("openNowTitle")}
              </div>
              <div className={chipRow}>
                {openNow.map((b, n) => (
                  <button key={b.i} type="button" title={catName(b.c)} onClick={() => { trackPick("", "business", b.s); go(`/biz/${b.s}`) }} style={delay(popularQueries.length + n)} className={`${chip} pl-1.5`}>
                    {bizLogo(b.l, b.n)}
                    <span className="truncate">{b.n}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {mostLiked.length > 0 && (
            <>
              <div className={`${heading} flex items-center gap-1.5`}>
                <Heart className="h-3 w-3 fill-rose-500 text-rose-500" />
                {ts("mostLikedTitle")}
              </div>
              <div className={chipRow}>
                {mostLiked.map((b, n) => (
                  <button key={b.i} type="button" title={catName(b.c)} onClick={() => { trackPick("", "business", b.s); go(`/biz/${b.s}`) }} style={delay(popularQueries.length + openNow.length + n)} className={`${chip} pl-1.5`}>
                    {bizLogo(b.l, b.n)}
                    <span className="truncate">{b.n}</span>
                    <span className="flex flex-shrink-0 items-center gap-0.5 text-xs font-semibold tabular-nums text-rose-600" aria-label={tl("likesShort", { count: b.likes })}>
                      <Heart className="h-3 w-3 fill-rose-500 text-rose-500" aria-hidden />
                      {b.likes}
                    </span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* Categories keep the panel useful while the two groups above are still empty. */}
          {index && openNow.length === 0 && mostLiked.length === 0 && (
            <>
              <div className={heading}>{t("discover")}</div>
              <div className={chipRow}>
                {index.c.filter((c) => c.c > 0 && c.s !== "other").sort((a, b) => b.c - a.c).slice(0, 6).map((c, n) => (
                  <button key={c.s} type="button" onClick={() => { trackPick("", "category", c.s); go(`/category/${c.s}`) }} style={delay(popularQueries.length + n)} className={chip}>
                    <LayoutGrid className="h-3.5 w-3.5 flex-shrink-0 text-primary" />
                    <span className="truncate">{categoryLabel(tcat, c.s, c.n)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
