"use client"

import { useTranslations } from "next-intl"
import { Link } from "@/i18n/navigation"
import { X, Star, Navigation, ExternalLink } from "lucide-react"
import { OutboundLink } from "@/components/outbound-link"
import type { POI } from "@/lib/map-pois"
import type { Category } from "@/lib/map-categories"
import { formatDistance } from "@/lib/map-utils"
import { SafeImage } from "@/components/safe-image"

interface MapPopupProps {
  poi: POI
  category: Category
  distanceMiles?: number
  onClose: () => void
  /** Phone bottom sheet: fill the sheet width instead of the fixed 18rem card. */
  wide?: boolean
}

export function MapPopup({ poi, category, distanceMiles, onClose, wide = false }: MapPopupProps) {
  const t = useTranslations("mapUi")
  const Icon = category.icon
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${poi.lat},${poi.lng}`
  const width = wide ? "w-full" : "w-72"

  // Home pins: a Zillow-style card — photo, bold price, facts, address, agent, "View home".
  if (poi.kind === "home" && poi.listingId != null) {
    return (
      <div
        className={`relative ${width} overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5`}
        style={{ animation: "popupEnter 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards" }}
      >
        <div className="relative h-32 w-full bg-[#F1E6F4]">
          {poi.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={poi.imageUrl} alt="" className="h-full w-full object-cover" />
          ) : (
            <div className="flex h-full w-full items-center justify-center">
              <Icon className="h-8 w-8 text-[#650C75]/60" />
            </div>
          )}
          <span
            className="absolute left-3 top-3 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-bold tracking-wide text-gray-900 shadow"
            style={{ color: poi.listingType === "for-rent" ? "#0B992F" : "#650C75" }}
          >
            {poi.listingType === "for-rent" ? t("popup.rentTag") : t("popup.forSaleTag")}
          </span>
          <button
            onClick={onClose}
            className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow transition-colors hover:bg-white"
            aria-label={t("popup.close")}
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="p-4">
          <p className="text-xl font-extrabold tabular-nums leading-none text-gray-900">{poi.price}</p>
          {poi.facts && <p className="mt-1.5 text-sm text-gray-600">{poi.facts}</p>}
          {poi.address && <p className="mt-1 text-sm text-gray-500">{poi.address}</p>}
          {poi.agent && (
            <p className="mt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              {t("popup.listedBy", { agent: poi.agent })}
            </p>
          )}
          <div className="mt-4 flex gap-2">
            <a
              href={directionsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Navigation className="h-3.5 w-3.5" />
              {t("popup.directions")}
            </a>
            <Link
              href={`/listings/${poi.listingId}`}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
              style={{ backgroundColor: "#650C75" }}
            >
              <ExternalLink className="h-3.5 w-3.5" />
              {t("popup.viewHome")}
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`relative ${width} overflow-hidden rounded-2xl bg-white shadow-2xl ring-1 ring-black/5`}
      style={{
        animation: "popupEnter 0.2s cubic-bezier(0.16, 1, 0.3, 1) forwards",
      }}
    >
      {/* Cover photo (cover_url, else the first gallery photo); a category tile when there is none or it fails */}
      <div className={`relative w-full ${wide ? "h-28" : "h-32"}`} style={{ backgroundColor: `${category.color}1F` }}>
        <SafeImage
          key={poi.id}
          src={poi.imageUrl ?? undefined}
          alt=""
          optWidth={640}
          loading="eager"
          className="h-full w-full object-cover"
          fallback={
            <div className="flex h-full w-full items-center justify-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: category.color }}>
                <Icon className="h-6 w-6 text-white" />
              </div>
            </div>
          }
        />
        <div className="absolute inset-x-0 bottom-0 h-1.5" style={{ backgroundColor: category.color }} />
        {poi.partner && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-[#650C75] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white shadow">
            <span className="text-[#EFC618]" aria-hidden>★</span>
            {t("popup.member")}
          </span>
        )}
        {/* Close button */}
        <button
          onClick={onClose}
          className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-gray-600 shadow transition-colors hover:bg-white"
          aria-label={t("popup.close")}
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className={wide ? "p-3.5" : "p-4"}>
        {/* Category badge */}
        <div className="flex items-center gap-1.5">
          <div
            className="flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: category.color }}
          >
            <Icon className="h-3 w-3" />
            {t(category.labelKey)}
          </div>
          {poi.rating && (
            <div className="ml-auto flex items-center gap-1">
              <Star className="h-3.5 w-3.5 fill-gold text-gold" />
              <span className="text-sm font-semibold text-gray-700">{poi.rating}</span>
            </div>
          )}
        </div>

        {/* Name */}
        <h3 className="mt-2.5 text-base font-bold leading-tight text-gray-900">
          {poi.name}
        </h3>

        {/* Highlight */}
        <p className="mt-1 line-clamp-2 text-sm leading-snug text-gray-500">{poi.highlight}</p>

        {/* Meta row */}
        <div className="mt-3 flex items-center gap-3 text-sm text-gray-500">
          {poi.price && (
            <span className="font-semibold text-gray-700">{poi.price}</span>
          )}
          {poi.type && (
            <span className="rounded bg-gray-100 px-2 py-0.5 text-xs text-gray-600">
              {poi.type}
            </span>
          )}
          {distanceMiles !== undefined && (
            <span className="ml-auto text-xs text-gray-400">
              {t("popup.fromCenter", { distance: formatDistance(distanceMiles) })}
            </span>
          )}
        </div>

        {/* Action buttons */}
        <div className="mt-3 flex gap-2">
          <OutboundLink
            action="directions_click"
            slug={poi.slug}
            businessId={Number(poi.id) || undefined}
            category={poi.category}
            detail="map"
            href={directionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-gray-200 px-3 py-2.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-gray-50"
          >
            <Navigation className="h-3.5 w-3.5" />
            {t("popup.directions")}
          </OutboundLink>
          <Link
            href={`/biz/${poi.slug}`}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-semibold text-white transition-opacity hover:opacity-90"
            style={{ backgroundColor: category.color }}
          >
            <ExternalLink className="h-3.5 w-3.5" />
            {t("popup.viewListing")}
          </Link>
        </div>
      </div>
    </div>
  )
}
