/**
 * "Your home listing expires in 7 days" — the reminder a real-estate member gets
 * before a home drops off /homes. The builder is pure (subject + html + text) so
 * lib/listing-renewal.test.ts and scripts/preview-listing-expiry-reminder.ts can
 * render it without Resend; the sender wraps it. From hello@lompoclocals.com,
 * reply-to hello@, signed "The Lompoc Locals team". EN, or ES when the agent's
 * account locale is "es".
 */
import { brandedEmailHtml, emailSiteUrl, escapeHtml, FROM_ADDRESS, getResend } from "@/lib/email"
import { LISTING_DAYS, renewPath } from "@/lib/listing-renewal"

type Locale = "en" | "es"

export type ExpiryReminderInput = {
  locale?: string | null
  agentName?: string | null
  listing: {
    id: number
    title: string
    type: "for-sale" | "for-rent"
    priceCents: number
    beds?: number | null
    baths?: number | null
    sqft?: number | null
    address?: string | null
    imageUrl?: string | null
    expiresAt: Date
  }
  /** Buyer leads on this home so far — only shown when above zero. */
  leads?: number
}

export type BuiltReminder = { subject: string; html: string; text: string; renewUrl: string }

const loc = (l: string | null | undefined): Locale => (l === "es" ? "es" : "en")

function price(cents: number, type: "for-sale" | "for-rent", l: Locale): string {
  const n = Math.round(cents / 100).toLocaleString("en-US")
  return type === "for-rent" ? `$${n}${l === "es" ? "/mes" : "/mo"}` : `$${n}`
}

function facts(li: ExpiryReminderInput["listing"], l: Locale): string {
  const parts: string[] = []
  if (li.beds != null) parts.push(`${li.beds} ${l === "es" ? "rec" : "bd"}`)
  if (li.baths != null) parts.push(`${li.baths} ${l === "es" ? "baños" : "ba"}`)
  if (li.sqft != null) parts.push(`${li.sqft.toLocaleString("en-US")} ${l === "es" ? "pies²" : "sqft"}`)
  return parts.join(" · ")
}

function absImage(u: string | null | undefined): string | null {
  if (!u) return null
  if (/^https?:\/\//.test(u)) return u
  return emailSiteUrl(u.startsWith("/") ? u : `/${u}`)
}

function listingCardHtml(li: ExpiryReminderInput["listing"], l: Locale, untilLabel: string, listingUrl: string): string {
  const img = absImage(li.imageUrl)
  const f = facts(li, l)
  return `<a href="${listingUrl}" style="display:block; text-decoration:none; color:inherit; margin:0 0 18px;">
      <div style="border:1px solid #eadcec; border-radius:12px; overflow:hidden; background:#ffffff;">
        ${img ? `<img src="${escapeHtml(img)}" alt="${escapeHtml(li.title)}" width="510" style="display:block; width:100%; max-width:510px; height:auto; max-height:240px; object-fit:cover; border:0;">` : ""}
        <div style="padding:14px 16px;">
          <div style="font-size:22px; font-weight:800; color:#1a1a1a; line-height:1.2;">${price(li.priceCents, li.type, l)}</div>
          ${f ? `<div style="font-size:14px; color:#444; margin-top:4px;">${escapeHtml(f)}</div>` : ""}
          ${li.address ? `<div style="font-size:14px; color:#666; margin-top:2px;">${escapeHtml(li.address)}</div>` : ""}
          <div style="margin-top:10px;">
            <span style="display:inline-block; background:#FDF6D8; color:#6b5400; border:1px solid #EFC618; border-radius:999px; padding:3px 10px; font-size:12px; font-weight:700;">${untilLabel}</span>
          </div>
        </div>
      </div>
    </a>`
}

export function buildListingExpiryReminderEmail(input: ExpiryReminderInput): BuiltReminder {
  const l = loc(input.locale)
  const li = input.listing
  const prefix = l === "es" ? "/es" : ""
  const renewUrl = emailSiteUrl(renewPath(li.id, li.expiresAt, l))
  const listingUrl = emailSiteUrl(`${prefix}/listings/${li.id}`)
  const dashUrl = emailSiteUrl(`${prefix}/dashboard/properties`)
  const date = li.expiresAt.toLocaleDateString(l === "es" ? "es-US" : "en-US", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "America/Los_Angeles",
  })
  const name = (input.agentName ?? "").trim()
  const title = escapeHtml(li.title)
  const where = li.address ? li.address.split(",")[0].trim() : li.title
  const leads = input.leads && input.leads > 0 ? input.leads : 0

  if (l === "es") {
    const subject = `Tu anuncio vence en 7 días: ${where}`
    const bullets = [
      `¿Sigue ${li.type === "for-rent" ? "disponible" : "a la venta"}? Toca <strong>Renovar</strong> y se queda ${LISTING_DAYS} días más — fotos, precio y contactos no cambian.`,
      `¿Ya está ${li.type === "for-rent" ? "rentada" : "bajo contrato o vendida"}? Márcala en tu panel para que los compradores vean lo último.`,
      ...(leads ? [`${leads === 1 ? "1 persona te ha contactado" : `${leads} personas te han contactado`} por esta casa en Lompoc Locals.`] : []),
    ]
    const html = brandedEmailHtml({
      heading: "Mantén tu casa en el mercado.",
      intro: `${name ? `Hola ${escapeHtml(name)}, ` : "Hola, "}tu anuncio <strong>${title}</strong> sale de la página de casas de Lompoc el <strong>${date}</strong>. Con un toque la mantienes publicada ${LISTING_DAYS} días más.`,
      afterIntroHtml: listingCardHtml(li, l, `Vence el ${date}`, listingUrl),
      bulletsTitle: "Qué hacer",
      bullets,
      ctaLabel: `Renovar ${LISTING_DAYS} días`,
      ctaUrl: renewUrl,
      closing: `¿Prefieres revisarla primero? <a href="${dashUrl}" style="color:#650C75; font-weight:600;">Abre tus propiedades</a>. Responde a este correo si necesitas ayuda.`,
      signoff: "— El equipo de Lompoc Locals · hello@lompoclocals.com",
    })
    const text = [
      name ? `Hola ${name},` : "Hola,",
      "",
      `Tu anuncio ${li.title} sale de la página de casas de Lompoc Locals el ${date}.`,
      `${price(li.priceCents, li.type, l)}${facts(li, l) ? ` · ${facts(li, l)}` : ""}${li.address ? ` · ${li.address}` : ""}`,
      "",
      `Renovar ${LISTING_DAYS} días (un toque): ${renewUrl}`,
      `¿Ya está ${li.type === "for-rent" ? "rentada" : "vendida"}? Márcala en tu panel: ${dashUrl}`,
      ...(leads ? ["", `${leads === 1 ? "1 persona te ha contactado" : `${leads} personas te han contactado`} por esta casa.`] : []),
      "",
      "— El equipo de Lompoc Locals",
      "hello@lompoclocals.com · lompoclocals.com",
    ].join("\n")
    return { subject, html, text, renewUrl }
  }

  const subject = `Your home listing expires in 7 days: ${where}`
  const bullets = [
    `Still ${li.type === "for-rent" ? "available" : "for sale"}? Tap <strong>Renew</strong> and it stays up another ${LISTING_DAYS} days — photos, price and leads stay exactly as they are.`,
    `${li.type === "for-rent" ? "Rented" : "Under contract or sold"}? Mark it in your dashboard so buyers always see the latest.`,
    ...(leads ? [`${leads === 1 ? "1 buyer has" : `${leads} buyers have`} reached out about this home on Lompoc Locals.`] : []),
  ]
  const html = brandedEmailHtml({
    heading: "Keep your home on the market.",
    intro: `${name ? `Hi ${escapeHtml(name)}, ` : "Hi there, "}your listing <strong>${title}</strong> comes off Lompoc's homes page on <strong>${date}</strong>. One tap keeps it up for another ${LISTING_DAYS} days.`,
    afterIntroHtml: listingCardHtml(li, l, `Expires ${date}`, listingUrl),
    bulletsTitle: "What to do",
    bullets,
    ctaLabel: `Renew for ${LISTING_DAYS} days`,
    ctaUrl: renewUrl,
    closing: `Want to look it over first? <a href="${dashUrl}" style="color:#650C75; font-weight:600;">Open your properties</a>. Reply to this email if you need a hand.`,
    signoff: "— The Lompoc Locals team · hello@lompoclocals.com",
  })
  const text = [
    name ? `Hi ${name},` : "Hi there,",
    "",
    `Your listing ${li.title} comes off the Lompoc Locals homes page on ${date}.`,
    `${price(li.priceCents, li.type, l)}${facts(li, l) ? ` · ${facts(li, l)}` : ""}${li.address ? ` · ${li.address}` : ""}`,
    "",
    `Renew for ${LISTING_DAYS} days (one tap): ${renewUrl}`,
    `${li.type === "for-rent" ? "Rented" : "Sold"}? Mark it in your dashboard: ${dashUrl}`,
    ...(leads ? ["", `${leads === 1 ? "1 buyer has" : `${leads} buyers have`} reached out about this home.`] : []),
    "",
    "— The Lompoc Locals team",
    "hello@lompoclocals.com · lompoclocals.com",
  ].join("\n")
  return { subject, html, text, renewUrl }
}

/** Send one reminder. Returns the Resend id; throws on a Resend error so the cron can record it. */
export async function sendListingExpiryReminderEmail(to: string, input: ExpiryReminderInput): Promise<string | null> {
  const resend = getResend()
  if (!resend) throw new Error("RESEND_API_KEY not set")
  const built = buildListingExpiryReminderEmail(input)
  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    replyTo: "hello@lompoclocals.com",
    subject: built.subject,
    html: built.html,
    text: built.text,
  })
  if (error) throw new Error(`resend: ${error.message}`)
  return data?.id ?? null
}
