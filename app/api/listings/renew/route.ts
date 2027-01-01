import { NextResponse } from "next/server"
import { revalidatePath, unstable_noStore } from "next/cache"
import { neon } from "@neondatabase/serverless"
import { verifyRenewParams, LISTING_DAYS } from "@/lib/listing-renewal"
import { revalidateBusinessSurfaces } from "@/lib/revalidate-business"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * One-tap renew from the "expires in 7 days" email (lib/listing-expiry-email.ts).
 *
 * - GET shows the home and ONE "Renew" button (no login needed — the link is signed).
 *   GET never changes anything: mail security scanners (Outlook Safe Links, corporate
 *   filters) open every link in an email, and a prefetch must not keep a sold home on
 *   /homes for another 60 days.
 * - POST (the button) verifies the same signature and pushes expires_at out LISTING_DAYS
 *   from now — the same effect as Renew in /dashboard/properties.
 *
 * The signature covers the exact expiry the email was sent for, so each link renews once;
 * afterwards it reads "already renewed". Only active listings renew (sold/rented/removed
 * homes stay off the market).
 */

type Lang = "en" | "es"

const COPY = {
  en: {
    confirmTitle: "Keep this home on the market?",
    confirmBody: (d: string) => `It comes off Lompoc's homes page on <strong>${d}</strong>. Renewing keeps it up for another ${LISTING_DAYS} days — photos, price and leads stay the same.`,
    button: `Renew for ${LISTING_DAYS} days`,
    doneTitle: "Renewed. Your home stays on the market.",
    doneBody: (d: string) => `It now shows on lompoclocals.com/homes until <strong>${d}</strong>.`,
    alreadyTitle: "This home was already renewed.",
    alreadyBody: (d: string) => `It shows on the homes page until <strong>${d}</strong>. Nothing else to do.`,
    inactiveTitle: "This home isn't active anymore.",
    inactiveBody: "It was marked sold, rented or removed, so it stays off the market. You can change that from your dashboard.",
    badTitle: "That link didn't work",
    badBody: "This renew link is invalid or too old. You can renew any home from your dashboard in one tap.",
    dashboard: "Open your properties",
    view: "See the listing",
  },
  es: {
    confirmTitle: "¿Mantener esta casa en el mercado?",
    confirmBody: (d: string) => `Sale de la página de casas de Lompoc el <strong>${d}</strong>. Al renovar se queda ${LISTING_DAYS} días más — fotos, precio y contactos no cambian.`,
    button: `Renovar ${LISTING_DAYS} días`,
    doneTitle: "Renovada. Tu casa sigue en el mercado.",
    doneBody: (d: string) => `Ahora aparece en lompoclocals.com/homes hasta el <strong>${d}</strong>.`,
    alreadyTitle: "Esta casa ya fue renovada.",
    alreadyBody: (d: string) => `Aparece en la página de casas hasta el <strong>${d}</strong>. No tienes que hacer nada más.`,
    inactiveTitle: "Esta casa ya no está activa.",
    inactiveBody: "Se marcó como vendida, rentada o eliminada, así que no aparece en el mercado. Puedes cambiarlo desde tu panel.",
    badTitle: "Ese enlace no funcionó",
    badBody: "Este enlace para renovar no es válido o ya es muy viejo. Puedes renovar cualquier casa desde tu panel con un toque.",
    dashboard: "Abrir mis propiedades",
    view: "Ver el anuncio",
  },
} as const

function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;")
}

function fmtDate(d: Date, lang: Lang): string {
  return d.toLocaleDateString(lang === "es" ? "es-US" : "en-US", { weekday: "long", month: "long", day: "numeric", timeZone: "America/Los_Angeles" })
}

function page(lang: Lang, title: string, bodyHtml: string, status = 200) {
  const c = COPY[lang]
  const prefix = lang === "es" ? "/es" : ""
  const html = `<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)}</title></head>
  <body style="margin:0;background:#f2f2f4;font-family:system-ui,-apple-system,sans-serif;">
    <div style="max-width:480px;margin:40px auto;background:#fff;border-radius:14px;overflow:hidden;box-shadow:0 2px 20px rgba(0,0,0,.06);">
      <div style="background:#F7F3E9;text-align:center;padding:22px;">
        <img src="https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png" alt="Lompoc Locals" width="150" height="98">
      </div>
      <div style="height:6px;background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
      <div style="padding:28px 24px;color:#333;line-height:1.6;">
        <h1 style="font-size:21px;margin:0 0 10px;color:#1a1a1a;">${esc(title)}</h1>
        ${bodyHtml}
        <p style="margin:22px 0 0;"><a href="${prefix}/dashboard/properties" style="color:#650C75;font-weight:600;text-decoration:none;">${c.dashboard} &rarr;</a></p>
      </div>
    </div>
  </body></html>`
  return new NextResponse(html, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })
}

type Row = { id: number; title: string; status: string; expires_at: string | Date | null; expires_ms: string | number | null; slug: string }

async function loadListing(id: number): Promise<Row | null> {
  const sql = neon(process.env.DATABASE_URL!)
  const rows = (await sql`
    SELECT pl.id, pl.title, pl.status, pl.expires_at,
           floor(extract(epoch from pl.expires_at) * 1000)::bigint AS expires_ms,
           b.slug
    FROM property_listings pl JOIN businesses b ON b.id = pl.business_id
    WHERE pl.id = ${id}
    LIMIT 1`) as Row[]
  return rows[0] ?? null
}

function langOf(url: URL): Lang {
  return url.searchParams.get("lang") === "es" ? "es" : "en"
}

export async function GET(request: Request) {
  unstable_noStore()
  const url = new URL(request.url)
  const lang = langOf(url)
  const c = COPY[lang]
  const check = verifyRenewParams({ l: url.searchParams.get("l"), x: url.searchParams.get("x"), t: url.searchParams.get("t") })
  if (!check.ok) return page(lang, c.badTitle, `<p style="margin:0;color:#555;">${c.badBody}</p>`, 400)

  const row = await loadListing(check.listingId)
  if (!row) return page(lang, c.badTitle, `<p style="margin:0;color:#555;">${c.badBody}</p>`, 404)
  if (row.status !== "active") return page(lang, c.inactiveTitle, `<p style="margin:0;color:#555;">${c.inactiveBody}</p>`)

  const currentMs = Number(row.expires_ms)
  if (currentMs !== check.expiresAtMs) {
    return page(lang, c.alreadyTitle, `<p style="margin:0;color:#555;">${c.alreadyBody(fmtDate(new Date(currentMs), lang))}</p>`)
  }
  const prefix = lang === "es" ? "/es" : ""
  const action = `/api/listings/renew?${url.searchParams.toString()}`
  return page(
    lang,
    c.confirmTitle,
    `<p style="margin:0 0 6px;color:#1a1a1a;font-weight:600;">${esc(row.title)}</p>
     <p style="margin:0 0 20px;color:#555;">${c.confirmBody(fmtDate(new Date(currentMs), lang))}</p>
     <form method="post" action="${esc(action)}" style="margin:0 0 10px;">
       <button type="submit" style="width:100%;background:#650C75;color:#fff;border:0;border-radius:10px;padding:14px 18px;font-size:16px;font-weight:700;cursor:pointer;">${c.button}</button>
     </form>
     <p style="margin:0;text-align:center;"><a href="${prefix}/listings/${row.id}" style="color:#0B992F;font-weight:600;text-decoration:none;font-size:14px;">${c.view}</a></p>`
  )
}

export async function POST(request: Request) {
  unstable_noStore()
  const url = new URL(request.url)
  const lang = langOf(url)
  const c = COPY[lang]
  const check = verifyRenewParams({ l: url.searchParams.get("l"), x: url.searchParams.get("x"), t: url.searchParams.get("t") })
  if (!check.ok) return page(lang, c.badTitle, `<p style="margin:0;color:#555;">${c.badBody}</p>`, 400)

  const sql = neon(process.env.DATABASE_URL!)
  // Compare-and-set on the signed expiry: a double tap or a second POST renews once.
  const updated = (await sql`
    UPDATE property_listings
    SET expires_at = now() + make_interval(days => ${LISTING_DAYS})
    WHERE id = ${check.listingId}
      AND status = 'active'
      AND floor(extract(epoch from expires_at) * 1000)::bigint = ${check.expiresAtMs}
    RETURNING expires_at`) as { expires_at: string | Date }[]

  const row = await loadListing(check.listingId)
  if (!row) return page(lang, c.badTitle, `<p style="margin:0;color:#555;">${c.badBody}</p>`, 404)

  if (updated.length) {
    revalidatePath("/dashboard/properties")
    revalidateBusinessSurfaces({ slug: row.slug })
    for (const p of ["", "/es"]) revalidatePath(`${p}/homes`)
    revalidatePath("/[locale]/homes", "page")
    revalidatePath("/[locale]/listings/[id]", "page")
    return page(lang, c.doneTitle, `<p style="margin:0;color:#555;">${c.doneBody(fmtDate(new Date(updated[0].expires_at), lang))}</p>`)
  }
  if (row.status !== "active") return page(lang, c.inactiveTitle, `<p style="margin:0;color:#555;">${c.inactiveBody}</p>`)
  return page(lang, c.alreadyTitle, `<p style="margin:0;color:#555;">${c.alreadyBody(fmtDate(new Date(Number(row.expires_ms)), lang))}</p>`)
}
