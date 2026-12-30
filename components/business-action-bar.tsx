"use client"

import { useEffect, useRef, useState } from "react"
import { Globe, Navigation, Phone, Tag } from "lucide-react"
import { useTranslations } from "next-intl"
import { OutboundLink } from "@/components/outbound-link"
import { DAY_KEYS, format12h, openUntil, parseHours } from "@/lib/hours"
import { cn } from "@/lib/utils"

/**
 * Sticky Call / Directions / Website bar for business pages on phones (Dec 30 2026, 2027 plan quick win #1).
 *
 * Real-world action fell from 1 in 5 page visits (Nov) to 1 in 10 (Dec): the big buttons sit in the header
 * and are gone after one swipe. This bar slides up once the header scrolls away and rides just above the
 * bottom nav, moving with it (same scroll rule as BottomNav). Clicks carry detail "bar" so the scoreboard can
 * tell bar taps from header taps.
 *
 * Open-now is worked out in the visitor's browser: the page is ISR, so a server-side "open" would be up to
 * five minutes stale and would not match after hydration.
 */
export function BusinessActionBar({
  slug,
  businessId,
  category,
  phone,
  address,
  website,
  hoursJson,
  hasLiveDeal,
}: {
  slug: string
  businessId: number
  category?: string | null
  phone: string | null
  address: string | null
  website: string | null
  hoursJson: unknown
  hasLiveDeal: boolean
}) {
  const t = useTranslations("businesses.profile")
  const [shown, setShown] = useState(false)
  const [navUp, setNavUp] = useState(true)
  const [status, setStatus] = useState<{ open: boolean; until: string | null } | null>(null)
  const lastY = useRef(0)

  // Show once the header (marked by the sentinel) has scrolled above the viewport, and mirror BottomNav's
  // show/hide so the bar sits on top of it, never under it. A scroll listener, not an IntersectionObserver:
  // a fast fling jumps the zero-height sentinel past the viewport without ever "intersecting".
  useEffect(() => {
    const sentinel = document.getElementById("biz-action-sentinel")
    const onScroll = () => {
      if (sentinel) setShown(sentinel.getBoundingClientRect().top < 0)
      const y = window.scrollY
      const delta = y - lastY.current
      if (y < 60) setNavUp(true)
      else if (delta > 4) setNavUp(false)
      else if (delta < -4) setNavUp(true)
      lastY.current = y
    }
    onScroll()
    window.addEventListener("scroll", onScroll, { passive: true })
    return () => window.removeEventListener("scroll", onScroll)
  }, [])

  // The chat bubble sits where the bar goes; hide it on phones while the bar is up (CSS in globals.css).
  useEffect(() => {
    const root = document.documentElement
    if (shown) root.dataset.actionBar = "1"
    else delete root.dataset.actionBar
    return () => {
      delete root.dataset.actionBar
    }
  }, [shown])

  useEffect(() => {
    const hours = parseHours(hoursJson)
    if (!DAY_KEYS.some((k) => hours[k] !== null)) return // unknown hours: never claim open or closed
    const until = openUntil(hours)
    setStatus({ open: until !== null, until })
  }, [hoursJson])

  const buttons = [
    phone && (
      <OutboundLink
        key="call"
        action="phone_click"
        detail="bar"
        slug={slug}
        businessId={businessId}
        category={category}
        href={`tel:${phone.replace(/[^0-9+]/g, "")}`}
        className="inline-flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-primary px-1.5 text-[13px] font-semibold text-primary-foreground shadow-sm active:scale-[0.98]"
      >
        <Phone className="h-4 w-4 shrink-0 max-[359px]:hidden" />
        {t("actionCall")}
      </OutboundLink>
    ),
    address && (
      <OutboundLink
        key="directions"
        action="directions_click"
        detail="bar"
        slug={slug}
        businessId={businessId}
        category={category}
        href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gold px-1.5 text-[13px] font-semibold text-gold-foreground shadow-sm active:scale-[0.98]"
      >
        <Navigation className="h-4 w-4 shrink-0 max-[359px]:hidden" />
        {t("actionDirections")}
      </OutboundLink>
    ),
    website && (
      <OutboundLink
        key="website"
        action="website_click"
        detail="bar"
        slug={slug}
        businessId={businessId}
        category={category}
        href={website}
        target="_blank"
        rel="noreferrer"
        className="inline-flex h-11 items-center justify-center gap-1 whitespace-nowrap rounded-xl border bg-card px-1.5 text-[13px] font-semibold text-foreground active:scale-[0.98]"
      >
        <Globe className="h-4 w-4 shrink-0 text-primary max-[359px]:hidden" />
        {t("actionWebsite")}
      </OutboundLink>
    ),
  ].filter(Boolean)

  if (buttons.length === 0) return null

  return (
    <>
      {/* Room at the end of the page so the bar never covers the footer. */}
      <div className="h-24 sm:hidden" aria-hidden="true" />
      <div
        role="region"
        aria-label={t("barLabel")}
        aria-hidden={!shown}
        data-action-bar
        className={cn(
          "fixed inset-x-0 z-40 border-t bg-background/95 px-3 pt-2 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur-sm sm:hidden",
          "transition-[transform,bottom,opacity] duration-300 ease-in-out",
          navUp ? "bottom-[calc(4rem+env(safe-area-inset-bottom,0px))] pb-2" : "bottom-0 pb-[calc(0.5rem+env(safe-area-inset-bottom,0px))]",
          shown ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-[150%] opacity-0"
        )}
      >
        {(status || hasLiveDeal) && (
          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
            {status ? (
              <span className={cn("inline-flex min-w-0 items-center gap-1.5 font-medium", status.open ? "text-green-700" : "text-muted-foreground")}>
                <span className={cn("h-2 w-2 shrink-0 rounded-full", status.open ? "bg-green-600" : "bg-muted-foreground/50")} />
                <span className="truncate">
                  {status.open
                    ? status.until
                      ? t("barOpenUntil", { time: format12h(status.until) })
                      : t("openNow")
                    : t("closedNow")}
                </span>
              </span>
            ) : (
              <span />
            )}
            {hasLiveDeal && (
              <a href="#deals" className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-gold px-2.5 py-0.5 font-semibold text-gold-foreground">
                <Tag className="h-3 w-3" />
                {t("barLiveDeal")}
              </a>
            )}
          </div>
        )}
        <div className={cn("grid gap-2", buttons.length === 3 ? "grid-cols-3" : buttons.length === 2 ? "grid-cols-2" : "grid-cols-1")}>
          {buttons}
        </div>
      </div>
    </>
  )
}
