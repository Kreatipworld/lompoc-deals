"use client"

import type { Category } from "@/lib/map-categories"

/**
 * Pin artwork for the native (WebGL) pin layers on the big map.
 *
 * DOM markers (one React node per business) piled up in Old Town and cannot do
 * label collision; Mapbox symbol layers can, and stay fast at 10x the pins. The
 * symbol layer needs bitmaps, so each category's lucide icon (rendered once,
 * hidden, by the map component) is painted onto a round pin here:
 *   pin-n-<category>  regular pin  (34px, white ring)
 *   pin-p-<category>  member pin   (44px, brand-purple ring + gold star)
 */

export const PIN_RATIO = 2
const PURPLE = "#650C75"
const GOLD = "#EFC618"

export type PinImage = { width: number; height: number; data: Uint8ClampedArray }

function loadSvg(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
  })
}

function paintPin(icon: HTMLImageElement, color: string, partner: boolean): PinImage {
  const d = partner ? 44 : 34 // pin diameter (css px)
  const pad = partner ? 6 : 4 // room for the shadow and the star
  const size = d + pad * 2
  const canvas = document.createElement("canvas")
  canvas.width = size * PIN_RATIO
  canvas.height = size * PIN_RATIO
  const ctx = canvas.getContext("2d")!
  ctx.scale(PIN_RATIO, PIN_RATIO)
  const c = size / 2
  const r = d / 2

  // Shadow + outer ring
  ctx.save()
  ctx.shadowColor = partner ? "rgba(101,12,117,0.45)" : "rgba(0,0,0,0.30)"
  ctx.shadowBlur = 5
  ctx.shadowOffsetY = 2
  ctx.beginPath()
  ctx.arc(c, c, r, 0, Math.PI * 2)
  ctx.fillStyle = "#ffffff"
  ctx.fill()
  ctx.restore()

  if (partner) {
    ctx.beginPath()
    ctx.arc(c, c, r - 2, 0, Math.PI * 2)
    ctx.fillStyle = PURPLE
    ctx.fill()
  }
  // Category disc
  ctx.beginPath()
  ctx.arc(c, c, partner ? r - 5 : r - 2.5, 0, Math.PI * 2)
  ctx.fillStyle = color
  ctx.fill()

  const iconSize = partner ? 20 : 17
  ctx.drawImage(icon, c - iconSize / 2, c - iconSize / 2, iconSize, iconSize)

  if (partner) {
    const sx = c + r * 0.72
    const sy = c - r * 0.72
    ctx.beginPath()
    ctx.arc(sx, sy, 7.5, 0, Math.PI * 2)
    ctx.fillStyle = GOLD
    ctx.fill()
    ctx.lineWidth = 1.5
    ctx.strokeStyle = "#ffffff"
    ctx.stroke()
    ctx.fillStyle = "#3a2600"
    ctx.font = "bold 10px system-ui, sans-serif"
    ctx.textAlign = "center"
    ctx.textBaseline = "middle"
    ctx.fillText("★", sx, sy + 0.5)
  }

  const img = ctx.getImageData(0, 0, canvas.width, canvas.height)
  return { width: img.width, height: img.height, data: img.data }
}

/** Builds every pin bitmap from the hidden icon SVGs (`svgByCategory[id]`). */
export async function buildPinImages(
  categories: Category[],
  svgByCategory: Record<string, string>
): Promise<Record<string, PinImage>> {
  const out: Record<string, PinImage> = {}
  await Promise.all(
    categories.map(async (cat) => {
      const svg = svgByCategory[cat.id]
      if (!svg) return
      const icon = await loadSvg(svg)
      out[`pin-n-${cat.id}`] = paintPin(icon, cat.color, false)
      out[`pin-p-${cat.id}`] = paintPin(icon, cat.color, true)
    })
  )
  return out
}
