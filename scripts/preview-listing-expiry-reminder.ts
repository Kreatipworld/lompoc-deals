/**
 * Proof render of the "your home listing expires in 7 days" email — writes HTML + PNG
 * (EN and ES) to docs/ops/listing-expiry-reminder/. Sends nothing, touches no database.
 *
 *   DATABASE_URL=postgresql://u:p@localhost.test/db AUTH_URL=https://www.lompoclocals.com \
 *     node_modules/.bin/tsx scripts/preview-listing-expiry-reminder.ts
 *
 * Sample = the shape of a live /homes listing (listing 55, its own cover photo); the renew
 * token is signed with a throwaway preview secret, so the link in the proof is not valid.
 */
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { chromium } from "playwright"
import { buildListingExpiryReminderEmail } from "../lib/listing-expiry-email"

process.env.AUTH_URL ||= "https://www.lompoclocals.com"
process.env.AUTH_SECRET = "preview-only-not-a-real-secret"

const OUT = path.join(process.cwd(), "docs/ops/listing-expiry-reminder")
const expiresAt = new Date("2027-01-08T20:54:01Z")
const listing = {
  id: 55,
  title: "4-bed home on Pellham Drive",
  type: "for-sale" as const,
  priceCents: 91_990_000,
  beds: 4,
  baths: 3,
  sqft: 2738,
  address: "941 Pellham Dr, Lompoc, CA 93436",
  imageUrl: "https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com/listings/685/l55-01.jpg",
  expiresAt,
}

function frame(subject: string, html: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${subject.replace(/</g, "&lt;")}</title></head>
<body style="margin:0; background:#f2f2f4; padding:24px 12px;">
  <div style="max-width:560px; margin:0 auto 12px; font:13px system-ui,sans-serif; color:#666;">
    <div><strong>From:</strong> Lompoc Locals &lt;hello@lompoclocals.com&gt;</div>
    <div><strong>Subject:</strong> ${subject.replace(/</g, "&lt;")}</div>
  </div>
  ${html}
</body></html>`
}

async function main() {
  mkdirSync(OUT, { recursive: true })
  const browser = await chromium.launch()
  try {
    for (const locale of ["en", "es"] as const) {
      const built = buildListingExpiryReminderEmail({ locale, listing, leads: 3 })
      const htmlPath = path.join(OUT, `preview-${locale}.html`)
      writeFileSync(htmlPath, frame(built.subject, built.html))
      writeFileSync(path.join(OUT, `preview-${locale}.txt`), `Subject: ${built.subject}\n\n${built.text}\n`)
      const page = await browser.newPage({ viewport: { width: 640, height: 900 }, deviceScaleFactor: 2 })
      await page.goto(`file://${htmlPath}`, { waitUntil: "networkidle" })
      await page.screenshot({ path: path.join(OUT, `preview-${locale}.png`), fullPage: true })
      await page.close()
      console.log(`${locale}: ${built.subject}`)
    }
  } finally {
    await browser.close()
  }
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
