"use client"

import { useState, useRef, useEffect } from "react"
import { useTranslations } from "next-intl"
import { Play, X, ChevronRight } from "lucide-react"
import type { MapRef } from "react-map-gl/mapbox"

// Labels live in messages/*.json under mapUi.tour.stops.<key>.{label,sublabel}
const TOUR_STOPS = [
  {
    center: [-120.4579, 34.6391] as [number, number],
    zoom: 13,
    pitch: 0,
    bearing: 0,
    key: "welcome",
  },
  {
    // H St & Ocean Ave. (Was the Wine Ghetto stop; we do not promote alcohol.)
    center: [-120.4579, 34.6391] as [number, number],
    zoom: 16,
    pitch: 60,
    bearing: 30,
    key: "oldTown",
  },
  {
    center: [-120.419, 34.6689] as [number, number],
    zoom: 15,
    pitch: 50,
    bearing: -20,
    key: "mission",
  },
  {
    center: [-120.44, 34.65] as [number, number],
    zoom: 14,
    pitch: 45,
    bearing: 10,
    key: "flowerFields",
  },
  {
    center: [-120.5004, 34.5108] as [number, number],
    zoom: 14,
    pitch: 55,
    bearing: -30,
    key: "jalama",
  },
  {
    center: [-120.4579, 34.6391] as [number, number],
    zoom: 12.5,
    pitch: 45,
    bearing: -15,
    key: "explore",
  },
]

interface TourButtonProps {
  mapRef: React.RefObject<MapRef | null>
}

// Set once the visitor starts or dismisses the tour.
const SEEN_KEY = "ll:map-tour-seen"

function readSeen(): boolean {
  try {
    return window.localStorage.getItem(SEEN_KEY) === "1"
  } catch {
    return false
  }
}

function markSeen() {
  try {
    window.localStorage.setItem(SEEN_KEY, "1")
  } catch {
    // Private mode / blocked storage: the pill simply shows again next visit.
  }
}

/**
 * Phones: a small pill on the first visit only; once started or dismissed it
 * never comes back (the map is the screen, nothing should sit on the pins).
 * Desktop: a small corner button that stays available.
 */
export function TourButton({ mapRef }: TourButtonProps) {
  const t = useTranslations("mapUi")
  const [active, setActive] = useState(false)
  const [step, setStep] = useState(0)
  // null until mounted, so nothing flashes before localStorage is read.
  const [seen, setSeen] = useState<boolean | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setSeen(readSeen())
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  function clearTimer() {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function goToStep(index: number) {
    const map = mapRef.current?.getMap()
    if (!map) return
    const stop = TOUR_STOPS[index]
    map.flyTo({
      center: stop.center,
      zoom: stop.zoom,
      pitch: stop.pitch,
      bearing: stop.bearing,
      duration: 3000,
      essential: true,
    })
    setStep(index)
    if (index < TOUR_STOPS.length - 1) {
      timerRef.current = setTimeout(() => goToStep(index + 1), 5000)
    } else {
      timerRef.current = setTimeout(() => {
        setActive(false)
        setStep(0)
      }, 4000)
    }
  }

  function startTour() {
    markSeen()
    setSeen(true)
    setActive(true)
    setStep(0)
    goToStep(0)
  }

  function stopTour() {
    clearTimer()
    setActive(false)
    setStep(0)
  }

  function dismiss() {
    markSeen()
    setSeen(true)
  }

  if (!active) {
    if (seen === null) return null
    return (
      <div className={`items-center rounded-full bg-purple-700 text-white shadow-md ${seen ? "hidden sm:inline-flex" : "inline-flex"}`}>
        <button
          onClick={startTour}
          className="flex items-center gap-1.5 rounded-full py-1.5 pl-3 pr-2 text-xs font-semibold transition-colors hover:bg-purple-800 active:scale-95"
        >
          <Play className="h-3 w-3 fill-white" />
          {t("tour.start")}
        </button>
        {!seen && (
          <button
            onClick={dismiss}
            aria-label={t("tour.exit")}
            className="mr-1 flex h-6 w-6 items-center justify-center rounded-full text-white/80 hover:bg-white/15 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    )
  }

  const current = TOUR_STOPS[step]
  const progress = ((step + 1) / TOUR_STOPS.length) * 100

  return (
    <div className="flex items-center gap-3 rounded-2xl bg-gray-900/90 px-3 py-2.5 text-white shadow-2xl">
      <div className="min-w-0">
        <div className="text-sm font-bold">{t(`tour.stops.${current.key}.label`)}</div>
        <div className="text-xs text-gray-400">{t(`tour.stops.${current.key}.sublabel`)}</div>
        {/* Progress bar */}
        <div className="mt-2 h-1 w-32 overflow-hidden sm:w-40 rounded-full bg-white/20">
          <div
            className="h-full rounded-full bg-purple-400 transition-all duration-1000"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 text-[10px] text-gray-500">
          {step + 1} / {TOUR_STOPS.length}
        </div>
      </div>
      <div className="flex flex-col gap-1">
        {step < TOUR_STOPS.length - 1 && (
          <button
            onClick={() => {
              clearTimer()
              goToStep(step + 1)
            }}
            className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-medium hover:bg-white/20"
          >
            {t("tour.skip")} <ChevronRight className="h-3 w-3" />
          </button>
        )}
        <button
          onClick={stopTour}
          className="flex items-center gap-1 rounded-lg bg-white/10 px-2 py-1 text-xs font-medium hover:bg-white/20"
        >
          <X className="h-3 w-3" /> {t("tour.exit")}
        </button>
      </div>
    </div>
  )
}
