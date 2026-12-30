"use client"

import {
  useState,
  useCallback,
  useRef,
  useMemo,
  useEffect,
} from "react"
import { useLocale, useTranslations } from "next-intl"
import MapGL, { Marker, Popup, Source, Layer, NavigationControl } from "react-map-gl/mapbox"
import type { MapRef, MapMouseEvent, LayerProps } from "react-map-gl/mapbox"
import type { GeoJSONSource } from "mapbox-gl"
import { Compass, LocateFixed, Sun, Moon, Share2, LayoutList, Map as MapIcon } from "lucide-react"

import type { POI } from "@/lib/map-pois"
import { CATEGORIES, CATEGORY_MAP } from "@/lib/map-categories"
import { distanceMiles, LOMPOC_CENTER } from "@/lib/map-utils"
import { useMapFilter } from "@/hooks/useMapFilter"
import { useGeolocation } from "@/hooks/useGeolocation"
import { usePhone } from "@/lib/use-phone"

import { MapPopup } from "./MapPopup"
import { CategoryFilter } from "./CategoryFilter"
import { SearchBox } from "./SearchBox"
import { Sidebar } from "./Sidebar"
import { TourButton } from "./TourButton"
import { buildPinImages, PIN_RATIO, type PinImage } from "./pin-images"

const MAPBOX_TOKEN = process.env.NEXT_PUBLIC_MAPBOX_TOKEN
const DAY_STYLE = "mapbox://styles/mapbox/outdoors-v12"
const NIGHT_STYLE = "mapbox://styles/mapbox/navigation-night-v1"

const BOUNDS: [[number, number], [number, number]] = [
  [-120.65, 34.45],
  [-120.25, 34.80],
]
const DEFAULT_VIEW = { longitude: LOMPOC_CENTER.lng, latitude: LOMPOC_CENTER.lat, zoom: 12.5, pitch: 45, bearing: -15 }

// Pins cluster up to this zoom; from CLUSTER_MAX_ZOOM + 1 every pin stands alone.
const CLUSTER_MAX_ZOOM = 15
const LABEL_FONT = ["DIN Pro Bold", "Arial Unicode MS Bold"]
const INTERACTIVE_LAYERS = ["poi-clusters", "poi-pins", "poi-members", "poi-focus"]

/**
 * `/map?lat=34.64&lng=-120.46&zoom=16&poi=689` (what the share button copies)
 * opens that exact view with that pin selected. Anything out of range is ignored.
 */
function readViewParams() {
  try {
    const q = new URLSearchParams(window.location.search)
    const lat = Number(q.get("lat"))
    const lng = Number(q.get("lng"))
    const zoom = Number(q.get("zoom"))
    const poi = q.get("poi")
    const hasCenter =
      q.has("lat") && q.has("lng") &&
      Number.isFinite(lat) && Number.isFinite(lng) &&
      lng >= BOUNDS[0][0] && lng <= BOUNDS[1][0] && lat >= BOUNDS[0][1] && lat <= BOUNDS[1][1]
    const hasZoom = q.has("zoom") && Number.isFinite(zoom) && zoom >= 9 && zoom <= 20
    return {
      view: {
        ...DEFAULT_VIEW,
        ...(hasCenter ? { latitude: lat, longitude: lng } : {}),
        ...(hasZoom ? { zoom } : {}),
      },
      hasCenter,
      poi: poi && /^[\w-]{1,40}$/.test(poi) ? poi : null,
    }
  } catch {
    return { view: DEFAULT_VIEW, hasCenter: false, poi: null }
  }
}

/**
 * Businesses that share a building (same or near-same coordinates) would stack
 * into one pin forever. Fan each such group out on a small ring (~10 m) so every
 * pin is reachable at street zoom. Deterministic: same data, same layout.
 */
function spreadCoincident(list: POI[]): Map<string, [number, number]> {
  const out = new Map<string, [number, number]>()
  const groups = new Map<string, POI[]>()
  for (const p of list) {
    // ~6 m grid
    const key = `${Math.round(p.lat / 0.00006)}:${Math.round(p.lng / 0.00006)}`
    const g = groups.get(key)
    if (g) g.push(p)
    else groups.set(key, [p])
  }
  for (const g of Array.from(groups.values())) {
    if (g.length === 1) {
      out.set(g[0].id, [g[0].lng, g[0].lat])
      continue
    }
    const r = 0.00009 // ~10 m
    g.forEach((p, i) => {
      const a = (2 * Math.PI * i) / g.length
      out.set(p.id, [p.lng + (r * Math.cos(a)) / Math.cos((p.lat * Math.PI) / 180), p.lat + r * Math.sin(a)])
    })
  }
  return out
}

function toFeature(p: POI, coords?: [number, number]) {
  return {
    type: "Feature" as const,
    geometry: { type: "Point" as const, coordinates: coords ?? [p.lng, p.lat] },
    properties: {
      id: p.id,
      cat: p.category,
      partner: Boolean(p.partner),
      // Alcohol businesses keep their pin but never get a name label by default.
      label: p.alcohol ? "" : p.name,
      name: p.name,
      color: CATEGORY_MAP[p.category]?.color ?? "#6B7280",
    },
  }
}

// ── Native pin layers ──────────────────────────────────────────────────────
// Symbol collision does the label work: a name shows only where it fits, and
// members (upper layer) are placed before everyone else. Dense areas cluster
// into a count bubble below zoom 15; a tap zooms into the cluster.

const clusterLayer: LayerProps = {
  id: "poi-clusters",
  type: "circle",
  source: "pois",
  filter: ["has", "point_count"],
  paint: {
    "circle-color": "#650C75",
    "circle-radius": ["step", ["get", "point_count"], 17, 10, 21, 30, 26, 100, 31],
    "circle-stroke-width": 3,
    // Gold ring = at least one member inside.
    "circle-stroke-color": ["case", [">", ["get", "partners"], 0], "#EFC618", "#ffffff"],
    "circle-opacity": 0.92,
  },
}

const clusterCountLayer: LayerProps = {
  id: "poi-cluster-count",
  type: "symbol",
  source: "pois",
  filter: ["has", "point_count"],
  layout: {
    "text-field": ["get", "point_count_abbreviated"],
    "text-font": LABEL_FONT,
    "text-size": 14,
    "text-allow-overlap": true,
    "text-ignore-placement": true,
  },
  paint: { "text-color": "#ffffff" },
}

function pinLayer(member: boolean, excludeId: string): LayerProps {
  return {
    id: member ? "poi-members" : "poi-pins",
    type: "symbol",
    source: "pois",
    filter: [
      "all",
      ["!", ["has", "point_count"]],
      ["==", ["get", "partner"], member],
      ["!=", ["get", "id"], excludeId],
    ],
    layout: {
      "icon-image": ["concat", member ? "pin-p-" : "pin-n-", ["get", "cat"]],
      // Smaller pins just past the cluster break, full size at street level.
      "icon-size": member
        ? ["interpolate", ["linear"], ["zoom"], 15, 0.85, 17, 1]
        : ["interpolate", ["linear"], ["zoom"], 15, 0.7, 17.5, 1],
      // Pins never pile up: a pin that would cover another waits for the next
      // zoom step (members sit in the upper layer, so they are placed first).
      "icon-allow-overlap": false,
      "icon-padding": 0,
      // Members are labelled as soon as they stand alone; everyone else from
      // street level, and only where the name fits.
      "text-field": member ? ["get", "label"] : ["step", ["zoom"], "", 15, ["get", "label"]],
      "text-font": LABEL_FONT,
      "text-size": member ? 12.5 : 11.5,
      "text-max-width": 8,
      "text-optional": true,
      "text-padding": 3,
      "text-variable-anchor": ["top", "bottom", "right", "left"],
      "text-radial-offset": member ? 1.55 : 1.25,
      "text-justify": "auto",
    },
    paint: {
      "text-color": member ? "#650C75" : "#1F2937",
      "text-halo-color": "#ffffff",
      "text-halo-width": 1.6,
    },
  }
}

const focusHaloLayer: LayerProps = {
  id: "poi-focus-halo",
  type: "circle",
  source: "poi-focus",
  paint: {
    "circle-radius": 28,
    "circle-color": ["get", "color"],
    "circle-opacity": 0.22,
    "circle-stroke-width": 2,
    "circle-stroke-color": ["get", "color"],
    "circle-pitch-alignment": "map",
  },
}

// The selected (or hovered) pin: drawn on top, label always on.
const focusLayer: LayerProps = {
  id: "poi-focus",
  type: "symbol",
  source: "poi-focus",
  layout: {
    "icon-image": ["concat", ["case", ["get", "partner"], "pin-p-", "pin-n-"], ["get", "cat"]],
    "icon-size": 1.15,
    "icon-allow-overlap": true,
    "icon-ignore-placement": true,
    "text-field": ["get", "name"],
    "text-font": LABEL_FONT,
    "text-size": 13,
    "text-max-width": 10,
    "text-anchor": "top",
    "text-offset": [0, 1.9],
    "text-allow-overlap": true,
    "text-ignore-placement": true,
  },
  paint: {
    "text-color": "#111827",
    "text-halo-color": "#ffffff",
    "text-halo-width": 2,
  },
}

/** A pin tap is the first real-world signal on the map; counted per business like the old map did. */
function trackPinClick(poi: POI) {
  const id = Number(poi.id)
  if (poi.kind === "home" || !id) return
  try {
    const body = JSON.stringify({ name: "map_pin_clicked", targetType: "business", targetId: id, props: { from: "map" } })
    fetch("/api/track/event", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {})
  } catch {
    // best-effort
  }
}

export function LompocInteractiveMap() {
  const t = useTranslations("mapUi")
  const locale = useLocale()
  const mapRef = useRef<MapRef | null>(null)
  const [urlView] = useState(readViewParams)
  const [selectedPoi, setSelectedPoi] = useState<POI | null>(null)
  const [hoveredPoi, setHoveredPoi] = useState<POI | null>(null)
  const [nightMode, setNightMode] = useState(false)
  const [showListView, setShowListView] = useState(false)
  const [pois, setPois] = useState<POI[]>([])
  const [cursor, setCursor] = useState<string>("")
  // Phones get the info card as a sheet at the bottom of the map instead of a
  // floating popup: a popup above a pin collides with the category chips and the
  // search box and gets clipped at the top edge. Owner (Sep 15 2026): "in all the
  // maps, when we click the pin we can see the information."
  const isPhone = usePhone()

  // Pin bitmaps, painted once from the hidden lucide icons below and re-added
  // whenever a style switch (day/night) drops them.
  const iconsRef = useRef<HTMLDivElement | null>(null)
  const pinImagesRef = useRef<Record<string, PinImage>>({})
  const [pinsReady, setPinsReady] = useState(false)
  useEffect(() => {
    const root = iconsRef.current
    if (!root) return
    const svgs: Record<string, string> = {}
    root.querySelectorAll<HTMLElement>("[data-cat]").forEach((el) => {
      svgs[el.dataset.cat as string] = el.innerHTML
    })
    let cancelled = false
    buildPinImages(CATEGORIES, svgs)
      .then((imgs) => {
        if (cancelled) return
        pinImagesRef.current = imgs
        setPinsReady(true)
      })
      .catch(() => {})
    return () => {
      cancelled = true
    }
  }, [])

  const addPinImages = useCallback(() => {
    const map = mapRef.current?.getMap()
    if (!map) return
    for (const [id, img] of Object.entries(pinImagesRef.current)) {
      if (!map.hasImage(id)) map.addImage(id, img, { pixelRatio: PIN_RATIO })
    }
  }, [])

  // Fetch real business POIs from the database
  useEffect(() => {
    fetch(`/api/map-pois?locale=${locale}`)
      .then((r) => r.json())
      .then((data) => setPois(data))
      .catch(() => {})
  }, [locale])

  const { activeCategories, toggleCategory, selectAllCategories, searchQuery, setSearchQuery, filteredPois, searchResults } = useMapFilter(pois)
  const { location: userLocation, loading: geoLoading, requestLocation } = useGeolocation()

  const poiById = useMemo(() => new globalThis.Map(pois.map((p) => [p.id, p])), [pois])

  // Distance map (from user if available, otherwise center)
  const distanceMap = useMemo(() => {
    const base = userLocation ?? LOMPOC_CENTER
    const map = new globalThis.Map<string, number>()
    pois.forEach((p) => {
      map.set(p.id, distanceMiles(base.lat, base.lng, p.lat, p.lng))
    })
    return map
  }, [pois, userLocation])

  // Sidebar: members first (alcohol members are listed, not featured), then by
  // distance when we know where the visitor is.
  const sidebarPois = useMemo(() => {
    const featured = (p: POI) => Number(Boolean(p.partner) && !p.alcohol)
    return [...filteredPois].sort((a, b) => {
      const pa = featured(b) - featured(a)
      if (pa !== 0 || !userLocation) return pa
      const da = distanceMap.get(a.id) ?? 999
      const db = distanceMap.get(b.id) ?? 999
      return da - db
    })
  }, [filteredPois, userLocation, distanceMap])

  // Spread over all pins (not just the filtered ones) so a pin never jumps when a chip toggles.
  const pinCoords = useMemo(() => spreadCoincident(pois), [pois])
  const poiGeojson = useMemo(
    () => ({ type: "FeatureCollection" as const, features: filteredPois.map((p) => toFeature(p, pinCoords.get(p.id))) }),
    [filteredPois, pinCoords]
  )
  const focusGeojson = useMemo(() => {
    const list: POI[] = []
    if (selectedPoi) list.push(selectedPoi)
    if (hoveredPoi && hoveredPoi.id !== selectedPoi?.id) list.push(hoveredPoi)
    return { type: "FeatureCollection" as const, features: list.map((p) => toFeature(p, pinCoords.get(p.id))) }
  }, [selectedPoi, hoveredPoi, pinCoords])

  const membersLayer = useMemo(() => pinLayer(true, selectedPoi?.id ?? ""), [selectedPoi])
  const regularLayer = useMemo(() => pinLayer(false, selectedPoi?.id ?? ""), [selectedPoi])

  const closeCard = useCallback(() => {
    setSelectedPoi(null)
  }, [])

  const handleMarkerClick = useCallback((poi: POI, opts?: { keepView?: boolean }) => {
    setSelectedPoi(poi)
    trackPinClick(poi)
    const map = mapRef.current?.getMap()
    // Phone: the pin rides above the bottom sheet. Desktop: the pin sits low
    // enough that the card above it stays clear of the chip bar.
    const offset: [number, number] = isPhone ? [0, -150] : [0, 150]
    if (map && opts?.keepView) {
      // Shared link with its own view: keep zoom/pitch, just lift the pin clear of the card.
      map.jumpTo({ center: [poi.lng, poi.lat] })
      map.panBy([-offset[0], -offset[1]], { duration: 0 })
    } else if (map) {
      map.flyTo({
        center: [poi.lng, poi.lat],
        // Never zoom a visitor back out who is already closer in.
        zoom: Math.max(map.getZoom(), 15.5),
        pitch: 55,
        duration: 1200,
        essential: true,
        offset,
      })
    }
    // Scroll sidebar
    setTimeout(() => {
      document.getElementById(`poi-${poi.id}`)?.scrollIntoView({ behavior: "smooth", block: "center" })
    }, 400)
  }, [isPhone])

  // Shared link with ?poi=: select that pin once the data is in.
  const urlPoiDone = useRef(false)
  useEffect(() => {
    if (urlPoiDone.current || !urlView.poi || pois.length === 0) return
    urlPoiDone.current = true
    const poi = poiById.get(urlView.poi)
    if (poi) handleMarkerClick(poi, { keepView: urlView.hasCenter })
  }, [pois, poiById, urlView, handleMarkerClick])

  const handleSidebarSelect = useCallback((poi: POI) => {
    handleMarkerClick(poi)
  }, [handleMarkerClick])

  const handleSearchSelect = useCallback((poi: POI) => {
    setSearchQuery("")
    handleMarkerClick(poi)
  }, [handleMarkerClick, setSearchQuery])

  const handleMapClick = useCallback((e: MapMouseEvent) => {
    const f = e.features?.[0]
    if (!f) {
      // Empty map: close the card.
      setSelectedPoi(null)
      return
    }
    const props = (f.properties ?? {}) as Record<string, unknown>
    if (f.layer?.id === "poi-clusters") {
      const map = mapRef.current?.getMap()
      const source = map?.getSource("pois") as GeoJSONSource | undefined
      const coords = (f.geometry as GeoJSON.Point).coordinates as [number, number]
      source?.getClusterExpansionZoom(Number(props.cluster_id), (err, zoom) => {
        if (err || zoom == null || !map) return
        map.easeTo({ center: coords, zoom: Math.max(zoom + 0.25, map.getZoom() + 1), duration: 700 })
      })
      return
    }
    const poi = poiById.get(String(props.id))
    if (poi) handleMarkerClick(poi)
  }, [poiById, handleMarkerClick])

  const handleMouseMove = useCallback((e: MapMouseEvent) => {
    const f = e.features?.[0]
    setCursor(f ? "pointer" : "")
    if (isPhone) return
    const id = f && f.layer?.id !== "poi-clusters" ? String(f.properties?.id) : null
    setHoveredPoi((prev) => (prev?.id === id ? prev : id ? poiById.get(id) ?? null : null))
  }, [isPhone, poiById])

  const handleMouseLeave = useCallback(() => {
    setCursor("")
    setHoveredPoi(null)
  }, [])

  const resetView = useCallback(() => {
    mapRef.current?.getMap().flyTo({
      center: [LOMPOC_CENTER.lng, LOMPOC_CENTER.lat],
      zoom: 12.5,
      pitch: 45,
      bearing: -15,
      duration: 1800,
      essential: true,
    })
  }, [])

  const handleLocateMe = useCallback(() => {
    requestLocation()
  }, [requestLocation])

  // Fly to user location when it updates
  useEffect(() => {
    if (userLocation) {
      mapRef.current?.getMap().flyTo({
        center: [userLocation.lng, userLocation.lat],
        zoom: 14,
        pitch: 45,
        duration: 1500,
        essential: true,
      })
    }
  }, [userLocation])

  const handleShare = useCallback(() => {
    const map = mapRef.current?.getMap()
    if (!map) return
    const center = map.getCenter()
    const zoom = map.getZoom()
    // Keep the visitor's locale in the shared link (/es/map stays /es/map).
    const localePrefix = locale === "en" ? "" : `/${locale}`
    const url = `${window.location.origin}${localePrefix}/map?lat=${center.lat.toFixed(4)}&lng=${center.lng.toFixed(4)}&zoom=${zoom.toFixed(1)}${selectedPoi ? `&poi=${selectedPoi.id}` : ""}`
    navigator.clipboard.writeText(url).catch(() => {})
  }, [selectedPoi, locale])

  const onMapLoad = useCallback(() => {
    const map = mapRef.current?.getMap()
    if (!map) return

    addPinImages()
    // A style switch (day/night) drops images; put the pins back on demand.
    map.on("styleimagemissing", (e: { id: string }) => {
      const img = pinImagesRef.current[e.id]
      if (img && !map.hasImage(e.id)) map.addImage(e.id, img, { pixelRatio: PIN_RATIO })
    })

    // Sky layer for atmosphere
    if (!map.getLayer("sky")) {
      map.addLayer({
        id: "sky",
        type: "sky",
        paint: {
          "sky-type": "atmosphere",
          "sky-atmosphere-sun": [0.0, 0.0],
          "sky-atmosphere-sun-intensity": 15,
        },
      })
    }

    // Custom water color
    if (map.getLayer("water")) {
      map.setPaintProperty("water", "fill-color", "#3B82F6")
      map.setPaintProperty("water", "fill-opacity", 0.4)
    }

    // 3D buildings
    const layers = map.getStyle()?.layers ?? []
    const labelLayer = layers.find(
      (l) => l.type === "symbol" && (l.layout as Record<string, unknown>)?.["text-field"]
    )
    if (!map.getLayer("3d-buildings")) {
      map.addLayer(
        {
          id: "3d-buildings",
          source: "composite",
          "source-layer": "building",
          filter: ["==", "extrude", "true"],
          type: "fill-extrusion",
          minzoom: 15,
          paint: {
            "fill-extrusion-color": "#EDE9FE",
            "fill-extrusion-height": [
              "interpolate",
              ["linear"],
              ["zoom"],
              15, 0,
              15.05,
              ["get", "height"],
            ],
            "fill-extrusion-base": [
              "interpolate",
              ["linear"],
              ["zoom"],
              15, 0,
              15.05,
              ["get", "min_height"],
            ],
            "fill-extrusion-opacity": 0.8,
          },
        },
        labelLayer?.id
      )
    }
  }, [addPinImages])

  // Images may finish painting after the map has loaded.
  useEffect(() => {
    if (pinsReady) addPinImages()
  }, [pinsReady, addPinImages])

  const card = selectedPoi ? (
    <MapPopup
      poi={selectedPoi}
      category={CATEGORY_MAP[selectedPoi.category]}
      distanceMiles={distanceMap.get(selectedPoi.id)}
      onClose={closeCard}
      wide={isPhone}
    />
  ) : null

  return (
    <div className="flex h-full w-full overflow-hidden">
      {/* Hidden source art for the pin bitmaps (one lucide icon per category). */}
      <div ref={iconsRef} aria-hidden className="hidden">
        {CATEGORIES.map((c) => {
          const Icon = c.icon
          return (
            <span key={c.id} data-cat={c.id}>
              <Icon color="#ffffff" strokeWidth={2.25} width={24} height={24} />
            </span>
          )
        })}
      </div>

      {/* ── Sidebar (desktop) ── */}
      <div className="hidden w-80 flex-shrink-0 flex-col overflow-hidden border-r bg-white lg:flex">
        <Sidebar
          pois={sidebarPois}
          selectedPoi={selectedPoi}
          hoveredPoi={hoveredPoi}
          userLocation={userLocation}
          distanceMap={distanceMap}
          onSelect={handleSidebarSelect}
        />
      </div>

      {/* ── Map column ── */}
      <div className="relative flex-1 overflow-hidden">
        {/* Map */}
        <MapGL
          ref={mapRef}
          mapboxAccessToken={MAPBOX_TOKEN}
          initialViewState={urlView.view}
          style={{ width: "100%", height: "100%" }}
          mapStyle={nightMode ? NIGHT_STYLE : DAY_STYLE}
          terrain={{ source: "mapbox-dem", exaggeration: 1.5 }}
          fog={{
            range: [0.8, 8],
            color: "#d6e8ff",
            "horizon-blend": 0.1,
            "high-color": "#245bde",
            "space-color": "#000000",
            "star-intensity": nightMode ? 0.6 : 0.15,
          }}
          maxBounds={BOUNDS}
          interactiveLayerIds={pinsReady ? INTERACTIVE_LAYERS : []}
          cursor={cursor}
          onClick={handleMapClick}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onLoad={onMapLoad}
        >
          {/* Terrain source */}
          <Source
            id="mapbox-dem"
            type="raster-dem"
            url="mapbox://mapbox.mapbox-terrain-dem-v1"
            tileSize={512}
            maxzoom={14}
          />

          {/* Phones pinch to zoom; the +/- buttons would sit under the thumb zone. */}
          {!isPhone && <NavigationControl position="bottom-right" />}

          {pinsReady && (
            <Source
              id="pois"
              type="geojson"
              data={poiGeojson}
              cluster
              clusterMaxZoom={CLUSTER_MAX_ZOOM}
              clusterRadius={44}
              clusterProperties={{ partners: ["+", ["case", ["get", "partner"], 1, 0]] }}
            >
              <Layer {...clusterLayer} />
              <Layer {...clusterCountLayer} />
              <Layer {...regularLayer} />
              {/* Members above everyone: placed first, drawn on top. */}
              <Layer {...membersLayer} />
            </Source>
          )}
          {pinsReady && (
            <Source id="poi-focus" type="geojson" data={focusGeojson}>
              <Layer {...focusHaloLayer} />
              <Layer {...focusLayer} />
            </Source>
          )}

          {/* User location marker */}
          {userLocation && (
            <Marker longitude={userLocation.lng} latitude={userLocation.lat} anchor="center">
              <div className="relative">
                <div className="absolute inset-0 -m-2 animate-ping rounded-full bg-blue-500/30" />
                <div className="h-4 w-4 rounded-full border-2 border-white bg-blue-500 shadow-lg" />
              </div>
            </Marker>
          )}

          {/* Popup (desktop) */}
          {selectedPoi && !isPhone && (
            <Popup
              longitude={pinCoords.get(selectedPoi.id)?.[0] ?? selectedPoi.lng}
              latitude={pinCoords.get(selectedPoi.id)?.[1] ?? selectedPoi.lat}
              anchor="bottom"
              offset={30}
              onClose={closeCard}
              closeButton={false}
              closeOnClick={false}
              maxWidth="none"
            >
              {card}
            </Popup>
          )}
        </MapGL>

        {/* Info sheet (phones): the same card, anchored to the bottom of the map so it is always fully visible */}
        {selectedPoi && isPhone && (
          <div className="pointer-events-none absolute inset-x-0 bottom-2 z-40 flex justify-center px-2" data-map-sheet>
            <div className="pointer-events-auto w-full max-w-sm">{card}</div>
          </div>
        )}

        {/* ── Floating controls ── */}

        {/* Category filter bar (top) */}
        <CategoryFilter
          activeCategories={activeCategories}
          onToggle={toggleCategory}
          onSelectAll={selectAllCategories}
        />

        {/* Tour: a small first-visit pill on phones, a quiet corner button on desktop */}
        <div className="absolute left-3 top-[3.75rem] z-10 sm:bottom-9 sm:top-auto">
          <TourButton mapRef={mapRef} />
        </div>

        {/* Search box (top-right below the chips) */}
        <div className="absolute right-3 top-[3.75rem] z-10 w-44 sm:w-72">
          <SearchBox
            query={searchQuery}
            results={searchResults}
            onChange={setSearchQuery}
            onSelect={handleSearchSelect}
          />
        </div>

        {/* Action buttons (right side) — hidden on phones while the card is open */}
        <div
          className={`absolute bottom-20 right-3 z-10 flex flex-col gap-2 sm:bottom-32 ${
            selectedPoi && isPhone ? "hidden" : ""
          }`}
        >
          {/* Day/Night toggle */}
          <button
            onClick={() => setNightMode((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-all hover:bg-gray-50"
            title={nightMode ? t("controls.switchToDay") : t("controls.switchToNight")}
          >
            {nightMode ? (
              <Sun className="h-5 w-5 text-gold" />
            ) : (
              <Moon className="h-5 w-5 text-primary" />
            )}
          </button>

          {/* Near Me */}
          <button
            onClick={handleLocateMe}
            disabled={geoLoading}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-all hover:bg-gray-50 disabled:opacity-60"
            title={t("controls.showMyLocation")}
          >
            <LocateFixed
              className={`h-5 w-5 ${geoLoading ? "animate-pulse text-primary" : userLocation ? "text-primary" : "text-gray-600"}`}
            />
          </button>

          {/* Share */}
          <button
            onClick={handleShare}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-all hover:bg-gray-50"
            title={t("controls.copyLink")}
          >
            <Share2 className="h-5 w-5 text-gray-600" />
          </button>

          {/* List view toggle (mobile) */}
          <button
            onClick={() => setShowListView((v) => !v)}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-white shadow-lg ring-1 ring-black/10 transition-all hover:bg-gray-50 lg:hidden"
            title={t("controls.toggleList")}
          >
            {showListView ? (
              <MapIcon className="h-5 w-5 text-gray-600" />
            ) : (
              <LayoutList className="h-5 w-5 text-gray-600" />
            )}
          </button>
        </div>

        {/* Reset / Compass FAB (bottom-right) */}
        <button
          onClick={resetView}
          className={`absolute bottom-3 right-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-purple-700 shadow-xl shadow-purple-900/30 ring-2 ring-white transition-all hover:bg-purple-800 active:scale-95 ${
            selectedPoi && isPhone ? "hidden" : ""
          }`}
          title={t("controls.resetView")}
        >
          <Compass className="h-6 w-6 text-white" />
        </button>

        {/* Mobile bottom drawer */}
        {showListView && (
          <div className="absolute bottom-0 left-0 right-0 z-20 max-h-[60vh] overflow-auto rounded-t-2xl bg-white shadow-2xl lg:hidden">
            <div className="sticky top-0 flex justify-center bg-white pt-2 pb-1">
              <div className="h-1 w-12 rounded-full bg-gray-300" />
            </div>
            <Sidebar
              pois={sidebarPois}
              selectedPoi={selectedPoi}
              hoveredPoi={hoveredPoi}
              userLocation={userLocation}
              distanceMap={distanceMap}
              onSelect={(poi) => {
                handleSidebarSelect(poi)
                setShowListView(false)
              }}
            />
          </div>
        )}
      </div>
    </div>
  )
}
