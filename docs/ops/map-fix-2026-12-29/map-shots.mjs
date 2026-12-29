// Map fix probe: screenshots + assertions on phone (iPhone 14 Pro) and desktop 1440.
import { chromium, devices } from "playwright"
import fs from "node:fs"

const BASE = process.argv[2] || "http://localhost:3123"
const OUT = process.argv[3] || new URL(".", import.meta.url).pathname
fs.mkdirSync(OUT, { recursive: true })

const browser = await chromium.launch({
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"],
})
const results = []
const note = (k, v) => { results.push([k, v]); console.log(k, JSON.stringify(v)) }

async function settle(page, ms = 7000) {
  await page.waitForSelector("canvas.mapboxgl-canvas", { timeout: 30000 })
  await page.waitForTimeout(ms)
}

// Find the biggest brand-purple blob (a cluster bubble) in a screenshot, in CSS px.
async function findCluster(page) {
  const mb = await page.locator(".mapboxgl-canvas").boundingBox()
  // Skip the chip bar / search row; stay inside the map.
  const clip = { x: mb.x, y: mb.y + 110, width: mb.width - 70, height: Math.min(mb.height, page.viewportSize().height - mb.y) - 170 }
  const buf = await page.screenshot({ clip })
  const b64 = buf.toString("base64")
  return page.evaluate(async ({ b64, dpr, ox, oy }) => {
    const img = new Image()
    img.src = "data:image/png;base64," + b64
    await img.decode()
    const c = document.createElement("canvas")
    c.width = img.width; c.height = img.height
    const ctx = c.getContext("2d")
    ctx.drawImage(img, 0, 0)
    const { data, width, height } = ctx.getImageData(0, 0, c.width, c.height)
    const step = 2
    const hit = (x, y) => {
      const i = (y * width + x) * 4
      const r = data[i], g = data[i + 1], bl = data[i + 2]
      return Math.abs(r - 101) < 28 && g < 50 && Math.abs(bl - 117) < 28
    }
    const seen = new Uint8Array(width * height)
    let best = null
    for (let y = 0; y < height; y += step) for (let x = 0; x < width; x += step) {
      const k = y * width + x
      if (seen[k] || !hit(x, y)) continue
      const stack = [[x, y]]; let n = 0, sx = 0, sy = 0
      seen[k] = 1
      while (stack.length) {
        const [px, py] = stack.pop(); n++; sx += px; sy += py
        for (const [dx, dy] of [[step, 0], [-step, 0], [0, step], [0, -step]]) {
          const nx = px + dx, ny = py + dy
          if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue
          const nk = ny * width + nx
          if (seen[nk] || !hit(nx, ny)) continue
          seen[nk] = 1; stack.push([nx, ny])
        }
      }
      if (!best || n > best.n) best = { n, x: ox + sx / n / dpr, y: oy + sy / n / dpr }
    }
    return best
  }, { b64, dpr: await page.evaluate(() => window.devicePixelRatio), ox: clip.x, oy: clip.y })
}

async function run(name, contextOpts) {
  const ctx = await browser.newContext(contextOpts)
  const page = await ctx.newPage()
  const errors = []
  page.on("pageerror", (e) => errors.push("pageerror: " + e.message))
  page.on("console", (m) => { if (m.type() === "error" && !/mapbox|WebGL|Failed to load resource|favicon/i.test(m.text())) errors.push("console: " + m.text()) })

  // 1. Default map (first visit: tour pill visible)
  await page.goto(BASE + "/map", { waitUntil: "domcontentloaded" })
  await settle(page, 9000)
  await page.screenshot({ path: `${OUT}/${name}-1-default.png`, fullPage: false })
  const vp = page.viewportSize()
  const mapBox = await page.locator(".mapboxgl-canvas").boundingBox()
  note(`${name} viewport`, vp)
  note(`${name} map box`, mapBox)
  note(`${name} chips (last 2)`, await page.locator("div.absolute.top-2 button").evaluateAll((els) => els.slice(-2).map((e) => e.textContent?.trim())))
  note(`${name} tour pill visible (first visit)`, await page.getByText("Take a Tour").isVisible().catch(() => false))
  note(`${name} chat FAB visible`, await page.locator('button[aria-label]').filter({ has: page.locator("svg") }).evaluateAll((els) => els.filter((e) => e.className.includes("bottom-[4.5rem]") && e.offsetParent !== null).length))

  // 4. Cluster tap
  const cluster = await findCluster(page)
  note(`${name} cluster found`, cluster)
  if (cluster) {
    await page.screenshot({ path: `${OUT}/${name}-4a-cluster-before-tap.png` })
    const z0 = page.url()
    if (contextOpts.hasTouch) await page.touchscreen.tap(cluster.x, cluster.y)
    else await page.mouse.click(cluster.x, cluster.y)
    await page.waitForTimeout(3500)
    await page.screenshot({ path: `${OUT}/${name}-4b-cluster-after-tap.png` })
    note(`${name} cluster tap url unchanged`, page.url() === z0)
  }

  // Dismiss the tour pill, reload: phones must not show it again.
  const x = page.getByRole("button", { name: "Exit" })
  if (await x.isVisible().catch(() => false)) await x.click()
  await page.reload({ waitUntil: "domcontentloaded" })
  await settle(page, 4000)
  note(`${name} tour pill visible after dismiss`, await page.getByText("Take a Tour").isVisible().catch(() => false))

  // 2. Zoomed Old Town (H St & Ocean) via URL view params
  await page.goto(BASE + "/map?lat=34.6391&lng=-120.4579&zoom=16.3", { waitUntil: "domcontentloaded" })
  await settle(page, 9000)
  await page.screenshot({ path: `${OUT}/${name}-2-old-town-h-ocean.png` })

  // 3. Don Tacho (biz 689, 1133 N H St): centre on the pin and tap it for real
  await page.goto(BASE + "/map?lat=34.6563119&lng=-120.4583029&zoom=17", { waitUntil: "domcontentloaded" })
  await settle(page, 9000)
  const mb = await page.locator(".mapboxgl-canvas").boundingBox()
  const cx = mb.x + mb.width / 2, cy = mb.y + mb.height / 2
  if (contextOpts.hasTouch) await page.touchscreen.tap(cx, cy)
  else await page.mouse.click(cx, cy)
  await page.waitForTimeout(3500)
  await page.screenshot({ path: `${OUT}/${name}-3-don-tacho-tapped.png` })
  const cardSel = contextOpts.hasTouch ? "[data-map-sheet]" : ".mapboxgl-popup"
  const card = page.locator(cardSel)
  const cardVisible = await card.isVisible().catch(() => false)
  note(`${name} card visible`, cardVisible)
  if (cardVisible) {
    note(`${name} card text`, (await card.innerText()).slice(0, 120))
    const imgOk = await card.locator("img").evaluateAll((imgs) => imgs.map((i) => i.complete && i.naturalWidth > 0))
    note(`${name} card photo loaded`, imgOk)
    const cb = await card.boundingBox()
    note(`${name} card inside map`, cb && cb.y >= mb.y - 1 && cb.y + cb.height <= mb.y + mb.height + 1 && cb.x >= mb.x - 1 && cb.x + cb.width <= mb.x + mb.width + 1)
  }

  // 3b. Shared link with ?poi= opens with the pin selected
  await page.goto(BASE + "/map?lat=34.6563&lng=-120.4583&zoom=16.5&poi=689", { waitUntil: "domcontentloaded" })
  await settle(page, 9000)
  await page.screenshot({ path: `${OUT}/${name}-3b-share-link-poi-689.png` })
  note(`${name} ?poi=689 card`, (await page.locator(cardSel).innerText().catch(() => "")).slice(0, 60))

  note(`${name} errors`, errors)
  await ctx.close()
}

await run("iphone14pro", { ...devices["iPhone 14 Pro"] })
await run("desktop1440", { viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 })
await browser.close()
fs.writeFileSync(`${OUT}/probe-results.json`, JSON.stringify(results, null, 2))
