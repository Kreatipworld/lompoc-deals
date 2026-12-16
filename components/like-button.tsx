"use client"

import { Heart } from "lucide-react"
import { useState, useSyncExternalStore } from "react"
import { useTranslations } from "next-intl"
import { cn } from "@/lib/utils"
import { likesVersion, readLike, setLike, subscribeLikes, type LikeTarget } from "@/lib/likes-client"

type Props = {
  type: LikeTarget
  id: number
  /**
   * "overlay": round white chip for the corner of a photo card.
   * "pill": bordered pill with the count spelled out, for a page header.
   * "inline": bare heart + number for dense rows (search results, lists).
   */
  variant?: "overlay" | "pill" | "inline"
  className?: string
}

/**
 * One-tap like for a business or a deal — no account. Safe inside a card that
 * is itself a link: the tap is swallowed here and never navigates.
 */
export function LikeButton({ type, id, variant = "overlay", className }: Props) {
  const t = useTranslations("likes")
  // Server and first client render agree on "not liked, no count"; the real
  // state arrives right after hydration from the browser's own store.
  useSyncExternalStore(subscribeLikes, likesVersion, () => 0)
  const { liked, count } = readLike(type, id)
  const [pop, setPop] = useState(false)
  const n = count ?? 0

  function onClick(e: React.MouseEvent) {
    e.preventDefault()
    e.stopPropagation()
    if (!liked) {
      setPop(true)
      window.setTimeout(() => setPop(false), 320)
    }
    void setLike(type, id, !liked)
  }

  const heart = (size: string) => (
    <Heart
      className={cn(
        size,
        "[transition:transform_220ms_cubic-bezier(0.34,1.56,0.64,1),color_160ms]",
        liked ? "fill-rose-500 text-rose-500" : "text-muted-foreground",
        pop && "scale-125"
      )}
      aria-hidden
    />
  )
  const label = liked ? t("unlike") : t("like")

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={liked}
        data-like={`${type}:${id}`}
        aria-label={label}
        className={cn(
          "inline-flex h-9 items-center gap-1.5 rounded-full border bg-background px-3.5 text-sm font-medium shadow-sm transition-colors hover:bg-accent active:scale-[0.97]",
          liked && "border-rose-200 bg-rose-50 text-rose-700 hover:bg-rose-50",
          className
        )}
      >
        {heart("h-4 w-4")}
        <span className="tabular-nums">{n > 0 ? t("count", { count: n }) : t("beFirst")}</span>
      </button>
    )
  }

  if (variant === "inline") {
    return (
      <button
        type="button"
        onClick={onClick}
        aria-pressed={liked}
        data-like={`${type}:${id}`}
        aria-label={label}
        className={cn(
          "inline-flex h-8 min-w-8 shrink-0 items-center justify-center gap-1 rounded-full px-2 text-xs font-semibold text-muted-foreground transition-colors hover:bg-accent active:scale-95",
          className
        )}
      >
        {heart("h-4 w-4")}
        {n > 0 && <span className={cn("tabular-nums", liked && "text-rose-600")}>{n}</span>}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={liked}
      data-like={`${type}:${id}`}
      aria-label={label}
      className={cn(
        "inline-flex h-8 min-w-8 items-center justify-center gap-1 rounded-full bg-background/95 px-2 text-xs font-semibold shadow [transition:transform_160ms_cubic-bezier(0.23,1,0.32,1)] hover:scale-110 active:scale-95",
        className
      )}
    >
      {heart("h-3.5 w-3.5")}
      {n > 0 && <span className={cn("tabular-nums", liked ? "text-rose-600" : "text-foreground/70")}>{n}</span>}
    </button>
  )
}
