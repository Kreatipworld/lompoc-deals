import { Resend } from "resend"
import crypto from "node:crypto"
import type { DealCardData } from "@/lib/queries"
import type { DigestEvent, ThemedDigestContent, MasterDigestContent, DigestNews } from "@/lib/digest"
import { selectLead } from "@/lib/digest"

export type DealNotificationData = {
  id: number
  title: string
  description: string | null
  discountText: string | null
  businessName: string
  businessSlug: string
}

const FROM_ADDRESS = "Lompoc Locals <hello@lompoclocals.com>"

function getResend(): Resend | null {
  const key = process.env.RESEND_API_KEY
  if (!key) return null
  return new Resend(key)
}

function siteUrl(path = "") {
  const base = process.env.AUTH_URL ?? "http://localhost:3000"
  return `${base.replace(/\/$/, "")}${path}`
}

/**
 * RFC 8058 one-click unsubscribe headers for bulk mail (digest, broadcasts,
 * launch alerts). Gmail/Yahoo bulk-sender rules require these. Points at
 * /api/unsubscribe, which verifies the same HMAC (see expectedToken there —
 * keep the two implementations in sync) and writes to email_suppressions;
 * every subscriber send filters that table.
 */
function unsubSignature(email: string): string {
  return crypto
    .createHmac("sha256", process.env.AUTH_SECRET || "")
    .update(email.trim().toLowerCase())
    .digest("base64url")
    .slice(0, 24)
}

function oneClickUnsubHeaders(email: string): Record<string, string> {
  const addr = email.trim().toLowerCase()
  const url = siteUrl(`/api/unsubscribe?e=${encodeURIComponent(addr)}&t=${unsubSignature(addr)}`)
  return {
    "List-Unsubscribe": `<${url}>`,
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
  }
}

/**
 * Signed token for /api/notifications/unsubscribe. Format:
 * base64url(email) + "." + HMAC signature — the bare base64 form it replaced
 * let anyone disable any user's notifications by encoding their address.
 */
export function notificationUnsubToken(email: string): string {
  return `${Buffer.from(email).toString("base64url")}.${unsubSignature(email)}`
}

/**
 * Internal alert to the founder inbox for key platform events (new member,
 * new business signup, new claim). Sends to NOTIFY_EMAIL (default
 * hello@lompoclocals.com, which forwards to the founder). Fire-and-forget —
 * never throws into the caller, so a notification failure can't break signup,
 * checkout, or a webhook.
 */
export async function notifyPlatform(subject: string, lines: string[]): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const to = process.env.NOTIFY_EMAIL ?? "hello@lompoclocals.com"
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;line-height:1.6;color:#1a1a1a">
    <h2 style="color:#650C75;margin:0 0 12px">${subject}</h2>
    ${lines.map((l) => `<p style="margin:0 0 6px">${l}</p>`).join("")}
    <p style="margin:16px 0 0;color:#888;font-size:13px">Lompoc Locals · automated notification</p>
  </div>`
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to, subject, html })
  } catch (err) {
    console.error("[notifyPlatform] send failed:", err)
  }
}

// ── Welcome emails ──────────────────────────────────────────────────────────
const BRAND_PURPLE = "#650C75"

/**
 * A buyer's tour/contact request for a real-estate member. Goes to the agent
 * (business email) with reply-to set to the buyer, hello@ always in copy so a
 * lead is never lost; when the agent has no email yet it lands in hello@ only.
 * Returns the Resend id, or null when nothing was sent.
 */
export async function sendListingLeadEmail(opts: {
  agentEmail: string | null
  agentName: string
  kind: "showing" | "contact"
  lead: { name: string; email: string; phone?: string | null; message?: string | null; preferredTime?: string | null }
  listing: { id: number; title: string; address: string | null } | null
  profileSlug: string
}): Promise<string | null> {
  const resend = getResend()
  if (!resend) return null
  const hello = "hello@lompoclocals.com"
  const to = opts.agentEmail && opts.agentEmail !== hello ? opts.agentEmail : hello
  const bcc = to === hello ? undefined : hello
  const listingUrl = opts.listing ? siteUrl(`/listings/${opts.listing.id}`) : siteUrl(`/biz/${opts.profileSlug}`)
  const what = opts.listing ? `${opts.listing.title}${opts.listing.address ? ` — ${opts.listing.address}` : ""}` : "your profile"
  const subject =
    opts.kind === "showing"
      ? `New showing request: ${opts.listing?.title ?? "your homes"}`
      : "New contact from Lompoc Locals"
  const rows: string[] = [
    `<strong>Name:</strong> ${escapeHtml(opts.lead.name)}`,
    `<strong>Email:</strong> <a href="mailto:${escapeHtml(opts.lead.email)}">${escapeHtml(opts.lead.email)}</a>`,
  ]
  if (opts.lead.phone) rows.push(`<strong>Phone:</strong> ${escapeHtml(opts.lead.phone)}`)
  if (opts.lead.preferredTime) rows.push(`<strong>Preferred time:</strong> ${escapeHtml(opts.lead.preferredTime)}`)
  if (opts.lead.message) rows.push(`<strong>Message:</strong> ${escapeHtml(opts.lead.message)}`)
  const html = welcomeHtml({
    heading: opts.kind === "showing" ? "Someone wants to see a home." : "Someone wants to talk.",
    intro:
      opts.kind === "showing"
        ? `A buyer on Lompoc Locals asked to tour <strong>${escapeHtml(what)}</strong>.`
        : `A visitor on Lompoc Locals sent you a message from ${opts.listing ? `<strong>${escapeHtml(what)}</strong>` : "your agent page"}.`,
    bulletsTitle: "Their details",
    bullets: rows,
    ctaLabel: opts.listing ? "Open the listing" : "Open your page",
    ctaUrl: listingUrl,
    closing: "Reply to this email to answer them — your reply goes straight to the buyer.",
    signoff: "— Lompoc Locals · leads are counted in your dashboard",
  })
  try {
    const res = await resend.emails.send({
      from: FROM_ADDRESS,
      to,
      ...(bcc ? { bcc } : {}),
      replyTo: opts.lead.email,
      subject,
      html,
    })
    return res.data?.id ?? null
  } catch (err) {
    console.error("[email] listing lead failed:", err)
    return null
  }
}

function welcomeHtml(opts: {
  heading: string
  intro: string
  bulletsTitle: string
  bullets: string[]
  ctaLabel: string
  ctaUrl: string
  closing: string
  signoff: string
  /** Optional block rendered after the closing line, before the sign-off. */
  extraHtml?: string
  /** Optional block rendered right under the intro paragraph (e.g. a listing card). */
  afterIntroHtml?: string
}): string {
  return `
  <div style="font-family: system-ui, -apple-system, sans-serif; max-width: 560px; margin: 0 auto; background:#ffffff;">
    <div style="background:#F7F3E9; padding:22px 24px; border-radius:12px 12px 0 0; text-align:center;">
      <img src="https://hdmjeo8b19ivdmlw.public.blob.vercel-storage.com/brand/lompoc-locals-logo-color-e7Xn4oY3ho5ZOGjfvQa2fQWxO4juzD.png" alt="Lompoc Locals — community &amp; communication for Lompoc" width="180" height="117" style="display:inline-block;">
    </div>
    <div style="height:6px; background:linear-gradient(90deg,#EFC618 0%,#0B992F 55%,#650C75 100%);"></div>
    <div style="padding:28px 24px; border:1px solid #eee; border-top:none; border-radius:0 0 12px 12px;">
      <h1 style="font-size:23px; margin:0 0 10px; color:#1a1a1a; font-weight:800; letter-spacing:-0.01em;">${opts.heading}</h1>
      <div style="height:3px; width:52px; background:#EFC618; border-radius:2px; margin:0 0 18px;"></div>
      <p style="color:#444; line-height:1.6; margin:0 0 16px;">${opts.intro}</p>
      ${opts.afterIntroHtml ?? ""}
      ${opts.bullets.length ? `<p style="color:#1a1a1a; font-weight:600; margin:0 0 8px;">${opts.bulletsTitle}</p>
      <ul style="color:#444; line-height:1.7; margin:0 0 24px; padding-left:20px;">
        ${opts.bullets.map((b) => `<li>${b}</li>`).join("")}
      </ul>` : ""}
      ${opts.ctaLabel && opts.ctaUrl ? `<p style="margin:0 0 28px;">
        <a href="${opts.ctaUrl}" style="display:inline-block; background:${BRAND_PURPLE}; color:#ffffff; padding:12px 22px; border-radius:8px; text-decoration:none; font-weight:600;">${opts.ctaLabel}</a>
      </p>` : ""}
      <p style="color:#444; line-height:1.6; margin:0 0 4px;">${opts.closing}</p>
      ${opts.extraHtml ?? ""}
      <p style="color:#888; margin:16px 0 0;">${opts.signoff}</p>
      <div style="margin-top:26px; padding-top:18px; border-top:1px solid #eee; text-align:center;">
        <div style="margin-bottom:8px;">
          <span style="display:inline-block; width:9px; height:9px; border-radius:50%; background:#650C75; margin:0 3px;"></span>
          <span style="display:inline-block; width:9px; height:9px; border-radius:50%; background:#EFC618; margin:0 3px;"></span>
          <span style="display:inline-block; width:9px; height:9px; border-radius:50%; background:#0B992F; margin:0 3px;"></span>
        </div>
        <div style="font-size:14px; font-weight:700; color:#650C75;">lompoclocals.com</div>
        <div style="font-size:12px; color:#999; margin-top:2px;">community &amp; communication for Lompoc, California</div>
      </div>
    </div>
  </div>`
}

// PNG (2x, rendered from the SVG) — Gmail and Outlook don't display SVG images.
// The website snippet itself keeps the SVG.
const BADGE_IMG_URL = "https://www.lompoclocals.com/badge/find-us-on-lompoc-locals.png"

/**
 * "Find us on Lompoc Locals" website badge block for member emails. The badge
 * links to the owner's live /biz page when we know it; otherwise (listing not
 * approved yet, claim still pending) it links to the dashboard, where the
 * copyable snippet card lives (#website-badge).
 */
export function websiteBadgeBlockHtml(locale: "en" | "es", bizSlug?: string | null): string {
  const codeUrl = siteUrl(`/${locale}/dashboard#website-badge`)
  const badgeHref = bizSlug ? siteUrl(`/${locale}/biz/${encodeURIComponent(bizSlug)}`) : codeUrl
  const copy =
    locale === "es"
      ? { line: "Agrega esta insignia a tu sitio web — lleva a tus clientes a tu página de Lompoc Locals.", code: "Obtén el código" }
      : { line: "Add this badge to your website — it links customers to your Lompoc Locals page.", code: "Get the code" }
  return `<div style="margin:22px 0 4px; padding:18px; background:#F7F3E9; border-radius:10px; text-align:center;">
        <a href="${badgeHref}" target="_blank" rel="noopener" style="display:inline-block;"><img src="${BADGE_IMG_URL}" alt="Find us on Lompoc Locals" width="180" height="56" style="display:inline-block; border:0;"></a>
        <p style="color:#444; line-height:1.5; margin:12px 0 6px; font-size:14px;">${copy.line}</p>
        <a href="${codeUrl}" style="color:${BRAND_PURPLE}; font-weight:600; font-size:14px;">${copy.code} &rarr;</a>
      </div>`
}

/**
 * Welcome email for a new business account. Fire-and-forget — never throws.
 * `bizSlug` is the owner's live listing (claim auto-approved, or an adopted
 * approved listing); omit it when the listing isn't public yet.
 */
export async function sendBusinessWelcomeEmail(
  email: string,
  name: string,
  locale: "en" | "es",
  opts: { bizSlug?: string | null } = {}
): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const dashUrl = siteUrl(`/${locale}/dashboard`)
  const billingUrl = siteUrl(`/${locale}/dashboard/billing`)
  const badgeBlock = websiteBadgeBlockHtml(locale, opts.bizSlug)
  // Social proof with LIVE numbers — hardcoded counts go stale, and stale
  // numbers in an owner's first email cost trust. Falls back to prose if the
  // query hiccups; the email still sends.
  let bizCountLine = { en: "hundreds of Lompoc businesses", es: "cientos de negocios de Lompoc" }
  try {
    const { db } = await import("@/db/client")
    const { sql } = await import("drizzle-orm")
    const res = await db.execute(sql`select count(*)::int as c from businesses where status = 'approved'`)
    // tolerate both driver result shapes ({rows: [...]} or a bare array)
    const first = (res as unknown as { rows?: { c: number }[] }).rows?.[0]
      ?? (Array.isArray(res) ? (res as { c: number }[])[0] : undefined)
    const c = Number(first?.c ?? 0)
    if (c > 0) {
      const rounded = `${Math.floor(c / 10) * 10}+`
      bizCountLine = { en: `${rounded} Lompoc businesses`, es: `más de ${Math.floor(c / 10) * 10} negocios de Lompoc` }
    }
  } catch { /* keep the prose fallback */ }
  const proof = {
    en: `<br><br>You're in good company: ${bizCountLine.en} are already on the platform, and neighbors browse thousands of business pages here every month. Official Partners like Eddie's Grill, Eye on I, and Vargas Jewelers sit at the top of the most-viewed list — that's the spot Growth puts you in.`,
    es: `<br><br>Estás en buena compañía: ${bizCountLine.es} ya están en la plataforma, y los vecinos visitan miles de páginas de negocios cada mes. Socios oficiales como Eddie's Grill, Eye on I y Vargas Jewelers encabezan la lista de los más vistos — ese es el lugar que Growth te da.`,
  }
  const greet = name?.trim()
    ? locale === "es" ? `Hola ${name.trim()}, ` : `Hi ${name.trim()}, `
    : locale === "es" ? "Hola, " : "Hi there, "
  const content =
    locale === "es"
      ? {
          subject: "Bienvenido a Lompoc Locals — tu página está activa",
          html: welcomeHtml({
            heading: "Bienvenido al vecindario.",
            intro:
              greet + `gracias por sumar tu negocio a Lompoc Locals — el punto de encuentro donde los vecinos de Lompoc y Vandenberg descubren los lugares que hacen nuestro pueblo. Tu perfil ya está activo: los locales pueden encontrarte en el directorio, en el mapa y en la búsqueda local. Es tuyo para gestionar — agrega fotos, horarios y tu historia cuando quieras desde <a href="${dashUrl}" style="color:#650C75;font-weight:600;">tu panel</a>.` + proof.es,
            bulletsTitle: "¿Quieres hacer más? Con el plan Growth puedes:",
            bullets: [
              "Publica ofertas y cupones cuando quieras — aparecen en el feed y en nuestro resumen semanal de la comunidad",
              "Lugar destacado en ese resumen semanal para que más vecinos te vean",
              "Mira cuántos locales visitan tu página cada semana — números reales",
              "Aparece primero en tu categoría para que los vecinos te encuentren",
            ],
            ctaLabel: "Activa Growth",
            ctaUrl: billingUrl,
            closing:
              "$39.99/mes — cancela cuando quieras. Responde a este correo cuando quieras; lo lee una persona real aquí en Lompoc.",
            signoff: "— El equipo de Lompoc Locals",
            extraHtml: badgeBlock,
          }),
        }
      : {
          subject: "Welcome to Lompoc Locals — your page is live",
          html: welcomeHtml({
            heading: "Welcome to the neighborhood.",
            intro:
              greet + `thanks for adding your business to Lompoc Locals — the community hub where Lompoc and Vandenberg neighbors discover the places that make our town ours. Your listing is live, so locals can already find you in the directory, on the map, and in local search. It's yours to run — add photos, hours, and your story anytime from <a href="${dashUrl}" style="color:#650C75;font-weight:600;">your dashboard</a>.` + proof.en,
            bulletsTitle: "Want to do more? With Growth you can:",
            bullets: [
              "Post specials &amp; coupons anytime — they hit the feed and our weekly community digest to locals' inboxes",
              "Featured placement in that weekly digest so more neighbors see you",
              "See how many locals view your page each week — real numbers",
              "Show up first in your category so neighbors find you first",
            ],
            ctaLabel: "Upgrade to Growth",
            ctaUrl: billingUrl,
            closing:
              "$39.99/month, cancel anytime. Reply to this email anytime; it reaches a real person here in Lompoc.",
            signoff: "— The Lompoc Locals team",
            extraHtml: badgeBlock,
          }),
        }
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: content.subject, html: content.html })
  } catch (err) {
    console.error("[email] business welcome failed:", err)
  }
}

/** Auto-acknowledgement to a member who filed a support ticket. Fire-and-forget. */
export async function sendTicketAckEmail(
  email: string,
  ticketSubject: string,
  locale: "en" | "es"
): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const dashUrl = siteUrl(`/${locale}/dashboard`)
  const content =
    locale === "es"
      ? {
          subject: "Recibimos tu mensaje — Lompoc Locals",
          html: welcomeHtml({
            heading: "Estamos en ello.",
            intro: `Gracias por escribirnos sobre &ldquo;${ticketSubject}&rdquo;. Lo registramos y nuestro equipo ya está trabajando en ello — te responderemos a este correo lo antes posible. Mientras tanto, todo en tu panel sigue funcionando.`,
            bulletsTitle: "",
            bullets: [],
            ctaLabel: "Volver a tu panel",
            ctaUrl: dashUrl,
            closing: "Responde a este correo cuando quieras — lo lee una persona real aquí en Lompoc.",
            signoff: "— El equipo de Lompoc Locals",
          }),
        }
      : {
          subject: "We got your message — Lompoc Locals",
          html: welcomeHtml({
            heading: "We're on it.",
            intro: `Thanks for reaching out about &ldquo;${ticketSubject}&rdquo;. We've logged it and our team is already on it — we'll follow up at this email as soon as we can. In the meantime, everything on your dashboard keeps working.`,
            bulletsTitle: "",
            bullets: [],
            ctaLabel: "Back to your dashboard",
            ctaUrl: dashUrl,
            closing: "Reply to this email any time — it reaches a real person here in Lompoc.",
            signoff: "— The Lompoc Locals team",
          }),
        }
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: content.subject, html: content.html })
  } catch (err) {
    console.error("[email] ticket ack failed:", err)
  }
}

/** Welcome email for a new local account. Fire-and-forget — never throws. */
export async function sendLocalWelcomeEmail(email: string, name: string, locale: "en" | "es"): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const exploreUrl = siteUrl(`/${locale}`)
  const greet = name?.trim()
    ? locale === "es" ? `Hola ${name.trim()}, ` : `Hi ${name.trim()}, `
    : locale === "es" ? "Hola, " : "Hi there, "
  const content =
    locale === "es"
      ? {
          subject: "Bienvenido a Lompoc Locals — tu guía de lo que pasa en el pueblo",
          html: welcomeHtml({
            heading: "Bienvenido, vecino.",
            intro:
              greet + "¡ya eres parte! Lompoc Locals es tu guía de los negocios, ofertas y eventos que hacen que Lompoc y Vandenberg se sientan como en casa.",
            bulletsTitle: "Aquí puedes empezar:",
            bullets: [
              "Explora negocios locales y mira qué hay cerca en el mapa",
              "Aprovecha ofertas y cupones de lugares del pueblo",
              "❤️ Guarda tus ofertas favoritas con el corazón — tu propia lista en tu cuenta",
              "Descubre próximos eventos de la comunidad",
              `Recibe el <a href="${siteUrl("/es/subscribe")}" style="color:#650C75;font-weight:600;">resumen semanal</a> para no perderte nada nuevo`,
            ],
            ctaLabel: "Explorar Lompoc",
            ctaUrl: exploreUrl,
            closing:
              "Gracias por ser parte de la comunidad. Responde cuando quieras — lo lee un local de verdad.",
            signoff: "— El equipo de Lompoc Locals",
          }),
        }
      : {
          subject: "Welcome to Lompoc Locals — your guide to what's happening in town",
          html: welcomeHtml({
            heading: "Welcome, neighbor.",
            intro:
              greet + "you're in! Lompoc Locals is your guide to the businesses, deals, and events that make Lompoc and Vandenberg feel like home.",
            bulletsTitle: "Here's where to start:",
            bullets: [
              "Browse local businesses and see what's nearby on the map",
              "Grab deals and coupons from spots around town",
              "❤️ Tap the heart on any deal to save it to your own list",
              "Check out upcoming community events",
              `Get the <a href="${siteUrl("/subscribe")}" style="color:#650C75;font-weight:600;">weekly digest</a> so you never miss what's new`,
            ],
            ctaLabel: "Explore Lompoc",
            ctaUrl: exploreUrl,
            closing:
              "Thanks for being part of the community. Reply anytime — a real local reads it.",
            signoff: "— The Lompoc Locals team",
          }),
        }
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: content.subject, html: content.html })
  } catch (err) {
    console.error("[email] local welcome failed:", err)
  }
}

export async function sendConfirmationEmail(
  email: string,
  token: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set; skipping send")
    return { ok: false, error: "Email service not configured" }
  }

  const confirmUrl = siteUrl(`/subscribe/confirm?token=${token}`)

  const subject =
    locale === "es"
      ? "Confirma tu suscripción a Lompoc Locals"
      : "Confirm your Lompoc Locals subscription"

  // Highest-stakes email in the funnel — it gets the full brand shell.
  const html =
    locale === "es"
      ? welcomeHtml({
          heading: "Confirma tu suscripción",
          intro:
            "Un clic más y listo: confirma tu correo para empezar a recibir The Lompoc Locals, el resumen semanal de negocios, ofertas y eventos del pueblo, cada sábado por la mañana.",
          bulletsTitle: "",
          bullets: [],
          ctaLabel: "Confirmar suscripción",
          ctaUrl: confirmUrl,
          closing: `Si el botón no funciona, pega este enlace en tu navegador:<br><span style="word-break:break-all;color:#888;font-size:13px;">${confirmUrl}</span><br><br>¿No pediste esto? Ignora este correo y no volveremos a escribirte.`,
          signoff: "— El equipo de Lompoc Locals",
        })
      : welcomeHtml({
          heading: "Confirm your subscription",
          intro:
            "One click and you're in: confirm your email to start getting The Lompoc Locals — the Monday-morning weekly on the businesses, deals, and events happening in town.",
          bulletsTitle: "",
          bullets: [],
          ctaLabel: "Confirm subscription",
          ctaUrl: confirmUrl,
          closing: `If the button doesn't work, paste this link in your browser:<br><span style="word-break:break-all;color:#888;font-size:13px;">${confirmUrl}</span><br><br>Didn't ask for this? Ignore this email and we won't write again.`,
          signoff: "— The Lompoc Locals team",
        })

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendPasswordResetEmail(
  email: string,
  token: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set; skipping send")
    return { ok: false, error: "Email service not configured" }
  }

  const resetUrl = siteUrl(`/reset-password?token=${token}`)

  const subject =
    locale === "es"
      ? "Restablece tu contraseña de Lompoc Locals"
      : "Reset your Lompoc Locals password"

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="font-size: 22px; margin-bottom: 8px;">Restablece tu contraseña</h1>
          <p style="color: #555; line-height: 1.5;">
            Recibimos una solicitud para restablecer la contraseña de tu cuenta en Lompoc Locals.
            Haz clic en el botón de abajo para elegir una nueva contraseña. Este enlace vence en 1 hora.
          </p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              Restablecer contraseña
            </a>
          </p>
          <p style="color: #888; font-size: 13px;">
            Si no solicitaste este cambio, puedes ignorar este correo con tranquilidad.<br><br>
            O pega este enlace en tu navegador:<br>
            <span style="word-break: break-all;">${resetUrl}</span>
          </p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="font-size: 22px; margin-bottom: 8px;">Reset your password</h1>
          <p style="color: #555; line-height: 1.5;">
            We received a request to reset the password for your Lompoc Locals account.
            Click the button below to choose a new password. This link expires in 1 hour.
          </p>
          <p style="margin: 24px 0;">
            <a href="${resetUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              Reset password
            </a>
          </p>
          <p style="color: #888; font-size: 13px;">
            If you didn't request a password reset, you can safely ignore this email.<br><br>
            Or paste this link in your browser:<br>
            <span style="word-break: break-all;">${resetUrl}</span>
          </p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendWelcomeEmail(
  email: string,
  name: string,
  role: "local" | "business",
  locale: "en" | "es",
  opts: { bizSlug?: string | null } = {}
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set; skipping welcome email")
    return { ok: false, error: "Email service not configured" }
  }

  // Delegates to the branded, community-first per-role welcome emails above.
  if (role === "business") await sendBusinessWelcomeEmail(email, name, locale, opts)
  else await sendLocalWelcomeEmail(email, name, locale)
  return { ok: true }
}

// ── Retargeting / lifecycle emails ──────────────────────────────────────────
// Keep the "reminder of our interest" going through the whole member lifecycle.
// All fire-and-forget — never throw into the caller (webhook / cron).
const greetName = (name?: string) => (name?.trim() ? `Hi ${name.trim()}, ` : "Hi there, ")

const GROWTH_KEEPS = [
  "Post specials &amp; coupons anytime — they hit the feed and our weekly community digest",
  "Featured placement in that weekly digest so more neighbors see you",
  "See how many locals view your page each week — real numbers",
  "Show up first in your category so neighbors find you first",
]

/** ~3 days before a Growth trial ends (Stripe trial_will_end). */
export async function sendTrialEndingEmail(email: string, name: string): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const billingUrl = siteUrl(`/en/dashboard/billing`)
  const html = welcomeHtml({
    heading: "Your Growth trial ends soon.",
    intro:
      greetName(name) +
      "just a heads up — your 14-day Growth trial wraps up in about 3 days. Add a card and you'll roll right into Growth at $39.99/month with nothing interrupted. Nothing changes today.",
    bulletsTitle: "With Growth you keep:",
    bullets: GROWTH_KEEPS,
    ctaLabel: "Keep Growth — add your card",
    ctaUrl: billingUrl,
    closing:
      "Reply anytime; a real person here in Lompoc reads it.",
    signoff: "— The Lompoc Locals team",
  })
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: "Your Growth trial ends in 3 days", html })
  } catch (err) {
    console.error("[email] trial-ending failed:", err)
  }
}

/** After a trial lapses without converting — win-back. */
export async function sendTrialEndedEmail(email: string, name: string): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const billingUrl = siteUrl(`/en/dashboard/billing`)
  const html = welcomeHtml({
    heading: "Your trial wrapped up.",
    intro:
      greetName(name) +
      "your 14-day Growth trial has ended, so your page is back on the free plan. You're still listed and findable — but the tools that turn lookups into repeat customers are paused for now.",
    bulletsTitle: "Turn Growth back on anytime to:",
    bullets: GROWTH_KEEPS,
    ctaLabel: "Restart Growth",
    ctaUrl: billingUrl,
    closing:
      "Whenever you're ready, we're right here. Reply anytime; a real person in Lompoc reads it.",
    signoff: "— The Lompoc Locals team",
  })
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: "Your Growth trial ended — here's what you're missing", html })
  } catch (err) {
    console.error("[email] trial-ended win-back failed:", err)
  }
}

/** A renewal charge failed — recover the card before the plan drops to free. */
export async function sendPaymentFailedEmail(email: string, name: string): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const billingUrl = siteUrl(`/en/dashboard/billing`)
  const html = welcomeHtml({
    heading: "We couldn't process your payment.",
    intro:
      greetName(name) +
      "your latest Growth payment didn't go through — no worries, it happens. Your page stays on Growth for a short grace period, but to avoid dropping to the free plan, please update your card.",
    bulletsTitle: "",
    bullets: [],
    ctaLabel: "Update your card",
    ctaUrl: billingUrl,
    closing:
      "Once it's updated, everything continues seamlessly — no gap in your deals, digest spot, or stats. Questions? Reply anytime; a real person here in Lompoc reads it.",
    signoff: "— The Lompoc Locals team",
  })
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: "Action needed: update your card to keep Growth", html })
  } catch (err) {
    console.error("[email] payment-failed recovery failed:", err)
  }
}

/** Nudge a claimed business that's gone quiet (no deals, no activity). */
export async function sendReengagementEmail(email: string, name: string, businessName: string): Promise<void> {
  const resend = getResend()
  if (!resend) return
  const dashUrl = siteUrl(`/en/dashboard`)
  const who = businessName?.trim() || "your"
  const html = welcomeHtml({
    heading: "Your page misses you.",
    intro:
      greetName(name) +
      `${who} is live on Lompoc Locals and neighbors are still finding it — but it's been quiet lately. The spots that get the most out of the platform post a little something regularly, and it only takes a minute.`,
    bulletsTitle: "Easy wins that work for local spots:",
    bullets: [
      "A first-visit offer for new neighbors",
      "A weekly special (Taco Tuesday, happy hour, you name it)",
      "Fresh photos or a quick bit of news",
    ],
    ctaLabel: "Update your page",
    ctaUrl: dashUrl,
    closing:
      "We're rooting for you — reply anytime, a real person here in Lompoc reads it.",
    signoff: "— The Lompoc Locals team",
  })
  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: "Your Lompoc Locals page is quiet — here's an easy win", html })
  } catch (err) {
    console.error("[email] re-engagement failed:", err)
  }
}

/**
 * Monthly "your numbers" report for a paying member (cron/member-report). Shows only the
 * numbers that are above zero (member surfaces never showcase gaps) — the caller skips a
 * member whose month had no views at all. `toOverride` sends a [PREVIEW] copy elsewhere.
 */
export function renderMemberReportHtml(opts: {
  name: string
  businessName: string
  slug: string
  monthLabel: string
  stats: { views: number; calls: number; directions: number; website: number; dealViews: number; dealClaims: number; prevViews: number }
  hasActiveDeal: boolean
}): string {
  // Kept to ONE number on purpose (owner, Oct 20 2026: "we don't want to send too much data"
  // while the platform is still small). Calls/directions/website are single digits for most
  // members — they stay in the stats for later, not in the email.
  const s = opts.stats
  const grew = s.prevViews > 0 && s.views > s.prevViews
  const statHtml = `<div style="background:#F7F3E9; border-radius:12px; padding:18px 20px; margin:0 0 16px; text-align:center;">
      <div style="font-size:40px; font-weight:800; color:${BRAND_PURPLE}; line-height:1;">${s.views.toLocaleString("en-US")}</div>
      <div style="font-size:14px; color:#444; margin-top:8px;">${s.views === 1 ? "neighbor visited your page" : "neighbor visits to your page"}</div>
      ${grew ? `<div style="font-size:13px; color:#0B992F; font-weight:600; margin-top:6px;">Up from ${s.prevViews.toLocaleString("en-US")} the month before</div>` : ""}
    </div>`
  const tip = opts.hasActiveDeal
    ? "Keep your deal fresh — a new offer every few weeks keeps your page at the top of the feed."
    : "Post a deal this month — deals are what locals open most, and they put your page in the weekly digest."
  return welcomeHtml({
    heading: `${escapeHtml(opts.businessName)} in ${opts.monthLabel}`,
    intro: greetName(opts.name) + `here's how many Lompoc neighbors found your page on Lompoc Locals last month (real visitors only, no bots).`,
    bulletsTitle: "",
    bullets: [],
    ctaLabel: opts.hasActiveDeal ? "See your page" : "Post a deal",
    ctaUrl: opts.hasActiveDeal ? siteUrl(`/en/biz/${opts.slug}`) : siteUrl(`/en/dashboard/deals/new`),
    closing: tip,
    signoff: "— The Lompoc Locals team",
    extraHtml: "",
  }).replace(
    // the number sits right under the intro paragraph
    /(<p style="color:#444; line-height:1.6; margin:0 0 16px;">[\s\S]*?<\/p>)/,
    `$1${statHtml}`
  )
}

export async function sendMemberReportEmail(opts: {
  email: string
  toOverride?: string
} & Parameters<typeof renderMemberReportHtml>[0]): Promise<string | null> {
  const resend = getResend()
  if (!resend) return null
  const html = renderMemberReportHtml(opts)
  const to = opts.toOverride ?? opts.email
  const subject = `${opts.toOverride ? "[PREVIEW] " : ""}${opts.businessName}: your ${opts.monthLabel.split(" ")[0]} on Lompoc Locals`
  const { data, error } = await resend.emails.send({
    from: FROM_ADDRESS,
    to,
    subject,
    html,
    headers: oneClickUnsubHeaders(opts.email),
  })
  if (error) throw new Error(`resend: ${error.message}`)
  return data?.id ?? null
}

export async function sendDealUpdateEmail(
  email: string,
  deal: DealNotificationData,
  unsubscribeToken: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "Email service not configured" }

  const dealUrl = siteUrl(`/en/biz/${deal.businessSlug}`)
  const unsubUrl = siteUrl(`/api/notifications/unsubscribe?token=${unsubscribeToken}`)

  const subject =
    locale === "es"
      ? `Actualización: ${deal.title} — ${deal.businessName}`
      : `Updated: ${deal.title} — ${deal.businessName}`

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p style="font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 12px;">
            Una oferta que guardaste fue actualizada
          </p>
          <h1 style="font-size: 22px; margin: 0 0 4px;">${deal.title}</h1>
          <p style="font-size: 14px; color: #888; margin: 0 0 12px;">${deal.businessName}${deal.discountText ? " · " + deal.discountText : ""}</p>
          ${deal.description ? `<p style="color: #555; line-height: 1.5; font-size: 14px;">${deal.description}</p>` : ""}
          <p style="margin: 24px 0;">
            <a href="${dealUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              Ver oferta
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">
            Recibes esto porque guardaste esta oferta.
            <a href="${unsubUrl}" style="color: #888;">Desactivar notificaciones de ofertas</a>
            · <a href="${siteUrl("/es")}" style="color: #888;">Visitar el sitio</a>
          </p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p style="font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 12px;">
            A deal you saved was updated
          </p>
          <h1 style="font-size: 22px; margin: 0 0 4px;">${deal.title}</h1>
          <p style="font-size: 14px; color: #888; margin: 0 0 12px;">${deal.businessName}${deal.discountText ? " · " + deal.discountText : ""}</p>
          ${deal.description ? `<p style="color: #555; line-height: 1.5; font-size: 14px;">${deal.description}</p>` : ""}
          <p style="margin: 24px 0;">
            <a href="${dealUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              View deal
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">
            You're getting this because you saved this deal.
            <a href="${unsubUrl}" style="color: #888;">Turn off deal notifications</a>
            · <a href="${siteUrl("/en")}" style="color: #888;">Visit site</a>
          </p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendNewDealFromFollowedBusinessEmail(
  email: string,
  deal: DealNotificationData,
  unsubscribeToken: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "Email service not configured" }

  const bizUrl = siteUrl(`/en/biz/${deal.businessSlug}`)
  const unsubUrl = siteUrl(`/api/notifications/unsubscribe?token=${unsubscribeToken}`)

  const subject =
    locale === "es"
      ? `Nueva oferta de ${deal.businessName}: ${deal.title}`
      : `New deal from ${deal.businessName}: ${deal.title}`

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p style="font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 12px;">
            Nueva oferta de un negocio que sigues
          </p>
          <h1 style="font-size: 22px; margin: 0 0 4px;">${deal.title}</h1>
          <p style="font-size: 14px; color: #888; margin: 0 0 12px;">${deal.businessName}${deal.discountText ? " · " + deal.discountText : ""}</p>
          ${deal.description ? `<p style="color: #555; line-height: 1.5; font-size: 14px;">${deal.description}</p>` : ""}
          <p style="margin: 24px 0;">
            <a href="${bizUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              Ver todas las ofertas de ${deal.businessName}
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">
            Recibes esto porque sigues a ${deal.businessName}.
            <a href="${unsubUrl}" style="color: #888;">Desactivar notificaciones de ofertas</a>
            · <a href="${siteUrl("/es")}" style="color: #888;">Visitar el sitio</a>
          </p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p style="font-size: 12px; color: #888; text-transform: uppercase; letter-spacing: 0.08em; margin: 0 0 12px;">
            New deal from a business you follow
          </p>
          <h1 style="font-size: 22px; margin: 0 0 4px;">${deal.title}</h1>
          <p style="font-size: 14px; color: #888; margin: 0 0 12px;">${deal.businessName}${deal.discountText ? " · " + deal.discountText : ""}</p>
          ${deal.description ? `<p style="color: #555; line-height: 1.5; font-size: 14px;">${deal.description}</p>` : ""}
          <p style="margin: 24px 0;">
            <a href="${bizUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              See all deals from ${deal.businessName}
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">
            You're getting this because you follow ${deal.businessName}.
            <a href="${unsubUrl}" style="color: #888;">Turn off deal notifications</a>
            · <a href="${siteUrl("/en")}" style="color: #888;">Visit site</a>
          </p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;")
}

export async function sendFeedApprovalEmail(
  toEmail: string,
  postTitle: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set; skipping send")
    return { ok: false, error: "Email service not configured" }
  }

  const feedUrl = siteUrl("/en/feed")

  const subject =
    locale === "es"
      ? `Tu publicación "${postTitle}" está en vivo en Lompoc Locals`
      : `Your post "${postTitle}" is live on Lompoc Locals`

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p>¡Buenas noticias — un administrador aprobó tu publicación <strong>"${escapeHtml(postTitle)}"</strong> y ya está en vivo en Lompoc Locals!</p>
          <p style="margin: 24px 0;">
            <a href="${feedUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              Ver el feed →
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">Si no publicaste esto, responde a este correo — lo eliminaremos.</p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p>Good news — an admin approved your post <strong>"${escapeHtml(postTitle)}"</strong> and it's now live on the Lompoc Locals feed.</p>
          <p style="margin: 24px 0;">
            <a href="${feedUrl}"
               style="display: inline-block; background: #111; color: #fff; padding: 12px 20px; border-radius: 6px; text-decoration: none;">
              View the feed →
            </a>
          </p>
          <p style="color: #888; font-size: 12px; margin-top: 32px;">If you didn't post this, please reply to this email — we'll remove it.</p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: toEmail, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendFeedRejectionEmail(
  toEmail: string,
  postTitle: string,
  reason: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    console.warn("[email] RESEND_API_KEY not set; skipping send")
    return { ok: false, error: "Email service not configured" }
  }

  const postUrl = siteUrl("/en/feed/post")

  const subject =
    locale === "es"
      ? `Tu publicación "${postTitle}" no fue aprobada`
      : `Your post "${postTitle}" wasn't approved`

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p>Hola — tu publicación <strong>"${escapeHtml(postTitle)}"</strong> no fue aprobada por nuestro equipo.</p>
          <p><strong>Motivo:</strong> ${escapeHtml(reason)}</p>
          <p>Puedes revisarla y volver a enviarla en <a href="${postUrl}">${postUrl}</a>.</p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <p>Hi — your post <strong>"${escapeHtml(postTitle)}"</strong> wasn't approved by our admin.</p>
          <p><strong>Reason:</strong> ${escapeHtml(reason)}</p>
          <p>You're welcome to revise it and submit again at <a href="${postUrl}">${postUrl}</a>.</p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: toEmail, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendDigestEmail(
  email: string,
  unsubscribeToken: string,
  deals: DealCardData[],
  locale: "en" | "es",
  upcomingEvents: DigestEvent[] = []
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    return { ok: false, error: "Email service not configured" }
  }

  const unsubUrl = siteUrl(`/subscribe/unsubscribe?token=${unsubscribeToken}`)

  const eventDate = (d: Date) =>
    d.toLocaleDateString(locale === "es" ? "es-US" : "en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      timeZone: "America/Los_Angeles",
    })

  const eventsHtml = upcomingEvents.length
    ? `
      <h2 style="font-size: 17px; margin: 28px 0 4px;">
        ${locale === "es" ? "📅 Esta semana en Lompoc" : "📅 Happening this week"}
      </h2>
      ${upcomingEvents
        .map(
          (ev) => `
        <div style="padding: 10px 0; border-bottom: 1px solid #eee;">
          <span style="color: #650C75; font-weight: 600; font-size: 13px;">
            ${eventDate(ev.startsAt)}
          </span>
          <a href="${siteUrl(`/events/${ev.id}`)}"
             style="color: #111; text-decoration: none; font-size: 15px; font-weight: 600; display: block;">
            ${ev.title}
          </a>
          ${ev.location ? `<span style="color: #888; font-size: 13px;">${ev.location}</span>` : ""}
        </div>
      `
        )
        .join("")}
    `
    : ""

  const dealsHtml = deals
    .map(
      (d) => `
      <div style="border-bottom: 1px solid #eee; padding: 16px 0;">
        <div style="font-size: 12px; color: #888; text-transform: uppercase;">
          ${d.business.name}${d.discountText ? " · " + d.discountText : ""}
        </div>
        <div style="font-size: 16px; font-weight: 600; margin: 4px 0;">
          <a href="${siteUrl(`/biz/${d.business.slug}`)}"
             style="color: #111; text-decoration: none;">
            ${d.title}
          </a>
        </div>
        <div style="color: #555; font-size: 14px; line-height: 1.4;">
          ${d.description ?? ""}
        </div>
      </div>
    `
    )
    .join("")

  const subject =
    locale === "es"
      ? `Lompoc Locals — ${deals.length} nuevas esta semana`
      : `Lompoc Locals — ${deals.length} new this week`

  const html =
    locale === "es"
      ? `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="font-size: 22px; margin-bottom: 4px;">Esta semana en Lompoc</h1>
          <p style="color: #555; margin: 0 0 12px;">
            Las ${deals.length} mejores ofertas de negocios locales.
          </p>
          ${dealsHtml}
          ${eventsHtml}
          <p style="margin-top: 32px; color: #888; font-size: 12px;">
            <a href="${unsubUrl}" style="color: #888;">Cancelar suscripción</a>
            · <a href="${siteUrl()}" style="color: #888;">Visitar el sitio</a>
          </p>
        </div>
      `
      : `
        <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
          <h1 style="font-size: 22px; margin-bottom: 4px;">This week in Lompoc</h1>
          <p style="color: #555; margin: 0 0 12px;">
            Top ${deals.length} deals from local businesses.
          </p>
          ${dealsHtml}
          ${eventsHtml}
          <p style="margin-top: 32px; color: #888; font-size: 12px;">
            <a href="${unsubUrl}" style="color: #888;">Unsubscribe</a>
            · <a href="${siteUrl()}" style="color: #888;">Visit site</a>
          </p>
        </div>
      `

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

// ─── Themed weekly digest (events / deals / things-to-do / partners) ──────

type ThemeCopy = { subject: string; title: string; intro: string; cta: string; ctaPath: string }
const THEME_COPY: Record<ThemedDigestContent["theme"], { en: ThemeCopy; es: ThemeCopy }> = {
  events: {
    en: { subject: "📅 What's happening in Lompoc", title: "📅 This month in Lompoc", intro: "Here's what's coming up around town — plan ahead.", cta: "See the full calendar", ctaPath: "/events" },
    es: { subject: "📅 Qué pasa en Lompoc", title: "📅 Este mes en Lompoc", intro: "Esto es lo que viene en la ciudad — planea con tiempo.", cta: "Ver el calendario completo", ctaPath: "/events" },
  },
  deals: {
    en: { subject: "🎟️ This week's best local deals", title: "🎟️ Deals of the week", intro: "Save a little this week, close to home.", cta: "Browse all deals", ctaPath: "/feed?type=deal" },
    es: { subject: "🎟️ Las mejores ofertas de la semana", title: "🎟️ Ofertas de la semana", intro: "Ahorra esta semana, cerquita de casa.", cta: "Ver todas las ofertas", ctaPath: "/feed?type=deal" },
  },
  thingsToDo: {
    en: { subject: "🌟 Things to do in Lompoc this week", title: "🌟 Things to do in Lompoc", intro: "Looking for something to do? Here's the good stuff.", cta: "Explore things to do", ctaPath: "/activities" },
    es: { subject: "🌟 Qué hacer en Lompoc esta semana", title: "🌟 Qué hacer en Lompoc", intro: "¿Buscas algo que hacer? Aquí está lo bueno.", cta: "Explorar qué hacer", ctaPath: "/activities" },
  },
  partners: {
    en: { subject: "🤝 Meet a few of your Lompoc neighbors", title: "🤝 Featured locals", intro: "A few local businesses worth knowing.", cta: "Meet all our featured members", ctaPath: "/" },
    es: { subject: "🤝 Conoce a tus vecinos de Lompoc", title: "🤝 Negocios destacados", intro: "Algunos negocios locales que vale la pena conocer.", cta: "Conoce a todos los destacados", ctaPath: "/" },
  },
}

function eventDateLabel(d: Date, locale: "en" | "es") {
  return d.toLocaleDateString(locale === "es" ? "es-US" : "en-US", {
    weekday: "short", month: "short", day: "numeric", timeZone: "America/Los_Angeles",
  })
}

function themedSectionHtml(c: ThemedDigestContent, locale: "en" | "es"): string {
  const row = (inner: string) => `<div style="border-bottom:1px solid #eee;padding:14px 0;">${inner}</div>`
  const imgCard = (href: string, img: string | null, title: string, sub: string) => `
    <a href="${siteUrl(href)}" style="display:block;text-decoration:none;color:#111;border:1px solid #eee;border-radius:14px;overflow:hidden;margin-bottom:12px;">
      ${img ? `<img src="${img}" alt="" width="100%" style="display:block;width:100%;height:170px;object-fit:cover;" />` : ""}
      <div style="padding:12px 14px;">
        <div style="font-size:16px;font-weight:700;">${title}</div>
        ${sub ? `<div style="font-size:13px;color:#650C75;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;margin-top:2px;">${sub}</div>` : ""}
      </div>
    </a>`

  if (c.theme === "events") {
    return c.events.map((e) => row(`
      <span style="color:#650C75;font-weight:700;font-size:13px;">${eventDateLabel(e.startsAt, locale)}</span>
      <a href="${siteUrl(`/events/${e.id}`)}" style="display:block;font-size:16px;font-weight:600;color:#111;text-decoration:none;">${e.title}</a>
      ${e.location ? `<span style="font-size:13px;color:#888;">${e.location}</span>` : ""}`)).join("")
  }
  if (c.theme === "deals") {
    return c.deals.map((d) => row(`
      <div style="font-size:12px;color:#888;text-transform:uppercase;">${d.business.name}${d.discountText ? " · " + d.discountText : ""}</div>
      <a href="${siteUrl(`/biz/${d.business.slug}`)}" style="font-size:16px;font-weight:600;color:#111;text-decoration:none;">${d.title}</a>
      ${d.description ? `<div style="font-size:14px;color:#555;line-height:1.4;">${d.description}</div>` : ""}`)).join("")
  }
  if (c.theme === "thingsToDo") {
    return c.things.map((t) => imgCard(t.href, t.imageUrl, t.title, t.subtitle ?? "")).join("")
  }
  // partners
  return c.partners.map((p) => imgCard(
    `/biz/${p.slug}`, p.coverUrl, p.name,
    `${locale === "es" ? "Socio Oficial" : "Official Partner"}${p.discountText ? " · " + p.discountText : p.categoryName ? " · " + p.categoryName : ""}`
  )).join("")
}

/**
 * Send one themed weekly digest (events / deals / things-to-do / partners).
 * Branded shell + the active theme's content; bilingual by subscriber locale.
 */
export async function sendThemedDigestEmail(
  email: string,
  unsubscribeToken: string,
  content: ThemedDigestContent,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "Email service not configured" }

  const copy = THEME_COPY[content.theme][locale]
  const unsubUrl = siteUrl(`/subscribe/unsubscribe?token=${unsubscribeToken}`)
  const section = themedSectionHtml(content, locale)

  const html = `
    <div style="font-family:system-ui,-apple-system,sans-serif;max-width:600px;margin:0 auto;background:#ffffff;">
      <div style="background:#650C75;padding:22px 24px;border-radius:0 0 4px 4px;">
        <div style="color:#EFC618;font-weight:800;font-size:12px;letter-spacing:0.14em;text-transform:uppercase;">Lompoc Locals</div>
        <div style="color:#ffffff;font-size:22px;font-weight:800;margin-top:2px;">${copy.title}</div>
      </div>
      <div style="padding:20px 24px;">
        <p style="color:#555;margin:0 0 16px;font-size:15px;">${copy.intro}</p>
        ${section}
        <p style="margin:22px 0 0;text-align:center;">
          <a href="${siteUrl(copy.ctaPath)}" style="display:inline-block;background:#650C75;color:#fff;padding:12px 22px;border-radius:999px;text-decoration:none;font-weight:600;font-size:14px;">${copy.cta} →</a>
        </p>
        <p style="margin-top:28px;color:#aaa;font-size:12px;text-align:center;">
          ${locale === "es" ? "Recibes esto porque te suscribiste a Lompoc Locals." : "You're getting this because you subscribe to Lompoc Locals."}<br>
          <a href="${unsubUrl}" style="color:#aaa;">${locale === "es" ? "Cancelar suscripción" : "Unsubscribe"}</a> ·
          <a href="${siteUrl()}" style="color:#aaa;">${locale === "es" ? "Visitar el sitio" : "Visit site"}</a>
        </p>
      </div>
    </div>`

  try {
    await resend.emails.send({ from: FROM_ADDRESS, to: email, subject: copy.subject, html })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

// ─── Master magazine digest (all four sections, image-rich) ──────────────

/** Make a relative image path absolute so email clients can load it. */
function absImg(u: string | null | undefined): string | null {
  if (!u) return null
  return u.startsWith("/") ? siteUrl(u) : u
}

/** Newspaper section kicker: rule — LABEL — rule. */
function npKicker(label: string): string {
  return `<div style="border-bottom:1px solid #650C75;margin:20px 0 8px;padding-bottom:4px;">
    <span style="color:#650C75;font-size:12px;font-weight:bold;letter-spacing:0.22em;text-transform:uppercase;">${label}</span>
  </div>`
}

/**
 * Render the weekly digest — mobile-first. 95% of readers open this on a
 * phone, so: one column, generous type, real air between sections, and no
 * side-by-side table cells anywhere. Empty sections simply don't render —
 * the paper only ever shows what the town actually has. Pure — no network.
 */
export function renderMasterDigestHtml(
  c: MasterDigestContent,
  locale: "en" | "es",
  opts: { unsubUrl: string; now: Date }
): string {
  const es = locale === "es"
  const shortDate = (d: Date) =>
    d.toLocaleDateString(es ? "es-US" : "en-US", { weekday: "short", day: "numeric", timeZone: "America/Los_Angeles" })
  const start = Date.UTC(opts.now.getUTCFullYear(), 0, 1)
  const weekNo = Math.ceil(((opts.now.getTime() - start) / 86400000 + 1) / 7)
  const fullDate = opts.now.toLocaleDateString(es ? "es-US" : "en-US", { weekday: "short", month: "long", day: "numeric", year: "numeric", timeZone: "America/Los_Angeles" })

  const hairline = (i: number, len: number) => (i < len - 1 ? "border-bottom:1px solid #e6dfd2;" : "")
  const row = (inner: string, i: number, len: number) =>
    `<div style="padding:13px 0;${hairline(i, len)}">${inner}</div>`
  const titleLink = (href: string, text: string) =>
    `<a href="${href}" style="font-size:16px;line-height:1.35;font-weight:bold;color:#1a1712;text-decoration:none;">${escapeHtml(text)}</a>`
  const meta = (text: string) =>
    `<div style="font-size:13px;color:#7a6f60;line-height:1.5;margin-top:2px;">${text}</div>`

  // ── Lead: the freshest news story, else soonest event, else top deal ──
  let leadHtml = ""
  const newsRest: DigestNews[] = c.news.slice(1)
  const leadKicker = (label: string) =>
    `<div style="color:#650C75;font-size:11px;font-weight:bold;letter-spacing:0.18em;text-transform:uppercase;margin:0 0 6px;">${label}</div>`
  if (c.news.length) {
    const top = c.news[0]
    const img = absImg(top.imageUrl)
    leadHtml = `
    <div style="border-bottom:2px solid #1a1712;padding-bottom:18px;">
      ${img ? `<img src="${img}" alt="" width="100%" style="display:block;width:100%;height:200px;object-fit:cover;border:1px solid #d8cfc0;margin-bottom:12px;" />` : ""}
      ${leadKicker(es ? "Nota principal" : "Lead Story")}
      <a href="${siteUrl(`/blog/${top.slug}`)}" style="display:block;font-size:23px;line-height:1.2;color:#1a1712;font-weight:bold;text-decoration:none;font-family:Georgia,serif;">${escapeHtml(top.title)}</a>
      ${top.excerpt ? `<div style="font-size:15px;color:#4a4238;line-height:1.6;margin-top:7px;">${escapeHtml(top.excerpt)}</div>` : ""}
    </div>`
  } else {
    const lead = selectLead(c)
    if (lead?.kind === "event") {
      const e = lead.event
      const img = absImg(e.imageUrl)
      leadHtml = `
    <div style="border-bottom:2px solid #1a1712;padding-bottom:18px;">
      ${img ? `<img src="${img}" alt="" width="100%" style="display:block;width:100%;height:200px;object-fit:cover;border:1px solid #d8cfc0;margin-bottom:12px;" />` : ""}
      ${leadKicker(es ? "Nota principal" : "Lead Story")}
      <a href="${siteUrl(`/events/${e.id}`)}" style="display:block;font-size:23px;line-height:1.2;color:#1a1712;font-weight:bold;text-decoration:none;font-family:Georgia,serif;">${escapeHtml(e.title)}</a>
      ${meta(`${shortDate(e.startsAt)}${e.location ? " · " + escapeHtml(e.location) : ""}`)}
    </div>`
    } else if (lead?.kind === "deal") {
      const d = lead.deal
      const img = absImg(d.imageUrl ?? d.business.coverUrl)
      leadHtml = `
    <div style="border-bottom:2px solid #1a1712;padding-bottom:18px;">
      ${img ? `<img src="${img}" alt="" width="100%" style="display:block;width:100%;height:200px;object-fit:cover;border:1px solid #d8cfc0;margin-bottom:12px;" />` : ""}
      ${leadKicker(es ? "Oferta principal" : "Lead Story")}
      ${d.discountText ? `<span style="display:inline-block;background:#EFC618;color:#3a2600;font-weight:bold;font-size:12px;padding:3px 9px;letter-spacing:0.03em;text-transform:uppercase;margin-bottom:6px;">${escapeHtml(d.discountText)}</span>` : ""}
      <a href="${siteUrl(`/biz/${d.business.slug}`)}" style="display:block;font-size:23px;line-height:1.2;color:#1a1712;font-weight:bold;text-decoration:none;font-family:Georgia,serif;">${escapeHtml(d.title)}</a>
      ${meta(escapeHtml(d.business.name))}
    </div>`
    }
  }

  // ── This week's calendar ──
  const evList = c.news.length ? c.events : c.events.slice(c.events.length && selectLead(c)?.kind === "event" ? 1 : 0)
  const eventsHtml = evList.length
    ? npKicker(es ? "📅 El calendario de la semana" : "📅 This Week's Calendar") +
      evList
        .slice(0, 5)
        .map((e, i, arr) =>
          row(
            `<div style="color:#650C75;font-size:12px;font-weight:bold;text-transform:uppercase;letter-spacing:0.06em;margin-bottom:2px;">${shortDate(e.startsAt)}</div>
             ${titleLink(siteUrl(`/events/${e.id}`), e.title)}
             ${e.location ? meta(escapeHtml(e.location)) : ""}`,
            i,
            Math.min(arr.length, 5)
          )
        )
        .join("") +
      `<div style="text-align:right;margin-top:6px;"><a href="${siteUrl("/events")}" style="font-size:13px;color:#650C75;font-weight:bold;text-decoration:none;">${es ? "Calendario completo de eventos" : "Full events calendar"} →</a></div>`
    : ""

  // ── The local news (headlines after the lead) ──
  const newsRestHtml = newsRest.length
    ? npKicker(es ? "📰 Noticias locales" : "📰 The Local News") +
      newsRest
        .slice(0, 3)
        .map((n, i, arr) =>
          row(
            `${titleLink(siteUrl(`/blog/${n.slug}`), n.title)}
             ${n.excerpt ? meta(escapeHtml(n.excerpt)) : ""}`,
            i,
            Math.min(arr.length, 3)
          )
        )
        .join("") +
      `<div style="text-align:right;margin-top:6px;"><a href="${siteUrl("/news")}" style="font-size:13px;color:#650C75;font-weight:bold;text-decoration:none;">${es ? "Todas las noticias" : "All the local news"} →</a></div>`
    : ""

  // ── Where to eat ──
  const restaurantsHtml = c.restaurants.length
    ? npKicker(es ? "🍽️ Dónde comer" : "🍽️ Where to Eat") +
      c.restaurants
        .slice(0, 3)
        .map((r, i, arr) =>
          row(
            `${titleLink(siteUrl(`/biz/${r.slug}`), r.name)}${r.address ? `<span style="font-size:13px;color:#7a6f60;font-style:italic;"> — ${escapeHtml(String(r.address).split(",")[0])}</span>` : ""}
             ${r.blurb ? `<div style="font-size:14px;color:#4a4238;line-height:1.55;margin-top:3px;">${escapeHtml(r.blurb)}</div>` : ""}`,
            i,
            Math.min(arr.length, 3)
          )
        )
        .join("")
    : ""

  // ── Deals (only when the town actually has them) ──
  const dealsHtml = c.deals.length
    ? npKicker(es ? "🎟️ Ofertas de la semana" : "🎟️ Deals of the Week") +
      c.deals
        .slice(0, 4)
        .map((d, i, arr) =>
          row(
            `${d.discountText ? `<span style="display:inline-block;background:#EFC618;color:#3a2600;font-weight:bold;font-size:11px;padding:2px 8px;letter-spacing:0.03em;text-transform:uppercase;margin-bottom:4px;">${escapeHtml(d.discountText)}</span><br/>` : ""}${titleLink(siteUrl(`/biz/${d.business.slug}`), d.title)}
             ${meta(escapeHtml(d.business.name))}`,
            i,
            Math.min(arr.length, 4)
          )
        )
        .join("")
    : ""

  // ── One business, told properly ──
  const featureHtml = c.feature
    ? npKicker(es ? "📍 En el registro" : "📍 On the Record") +
      `<div style="padding:6px 0;">
        ${c.feature.coverUrl ? `<img src="${c.feature.coverUrl}" alt="" width="100%" style="display:block;width:100%;height:160px;object-fit:cover;border:1px solid #d8cfc0;margin-bottom:10px;" />` : ""}
        ${titleLink(siteUrl(`/biz/${c.feature.slug}`), c.feature.name)}${c.feature.categoryName ? `<span style="font-size:12px;color:#7a6f60;"> · ${escapeHtml(c.feature.categoryName)}</span>` : ""}
        ${c.feature.blurb ? `<div style="font-size:14px;color:#4a4238;line-height:1.6;margin-top:5px;">${escapeHtml(c.feature.blurb)}</div>` : ""}
      </div>`
    : ""

  // ── Worth the trip ──
  const outdoorsHtml = c.outdoors.length
    ? npKicker(es ? "🌲 Vale la pena ir" : "🌲 Worth the Trip") +
      c.outdoors
        .map((o, i, arr) =>
          row(
            `${titleLink(siteUrl(o.href), o.title)}
             ${o.subtitle ? `<div style="font-size:14px;color:#4a4238;line-height:1.55;margin-top:3px;">${escapeHtml(o.subtitle)}</div>` : ""}`,
            i,
            arr.length
          )
        )
        .join("")
    : ""

  // ── Around town & neighbors — stacked, never columns ──
  const thingsHtml = c.things.length
    ? npKicker(es ? "🌟 Qué hacer" : "🌟 Around Town") +
      c.things
        .slice(0, 3)
        .map((t, i, arr) => row(titleLink(siteUrl(t.href), t.title), i, Math.min(arr.length, 3)))
        .join("")
    : ""
  const partnersHtml = c.partners.length
    ? npKicker(es ? "🤝 Vecinos" : "🤝 Neighbors") +
      c.partners
        .slice(0, 3)
        .map((p, i, arr) =>
          row(
            `${titleLink(siteUrl(`/biz/${p.slug}`), p.name)}${p.categoryName ? `<span style="font-size:12px;color:#7a6f60;"> · ${escapeHtml(p.categoryName)}</span>` : ""}`,
            i,
            Math.min(arr.length, 3)
          )
        )
        .join("")
    : ""

  return `
    <div style="background:#f7f3ec;padding:0;margin:0;">
    <div style="font-family:Georgia,'Times New Roman',serif;width:100%;max-width:600px;margin:0 auto;background:#f7f3ec;">
      <div style="background:#650C75;padding:18px 20px 14px;text-align:center;">
        <div style="color:#ffffff;font-size:27px;font-weight:bold;margin:0;font-family:Georgia,'Times New Roman',serif;line-height:1;">The Lompoc Locals</div>
        <div style="height:2px;background:#EFC618;width:88%;margin:10px auto 8px;"></div>
        <div style="color:rgba(255,255,255,0.82);font-size:11px;letter-spacing:0.12em;text-transform:uppercase;">${fullDate} · Vol. I, No. ${weekNo}</div>
      </div>
      <div style="padding:22px 18px 26px;">
        ${leadHtml}${eventsHtml}${newsRestHtml}${restaurantsHtml}${dealsHtml}${featureHtml}${outdoorsHtml}${thingsHtml}${partnersHtml}
        <a href="${siteUrl("/this-week")}" style="display:block;background:#650C75;color:#ffffff;padding:15px 20px;margin:30px 0 4px;text-align:center;text-decoration:none;font-weight:bold;font-size:15px;font-family:Georgia,serif;">${es ? "Leer la edición completa" : "Read the full edition online"} →</a>
      </div>
      <div style="background:#efe9df;border-top:2px solid #650C75;padding:16px 20px;text-align:center;">
        <p style="color:#8a8175;font-size:12px;line-height:1.7;margin:0;">
          ${es ? "Estás suscrito a Lompoc Locals" : "You subscribe to Lompoc Locals"} · <a href="${opts.unsubUrl}" style="color:#8a8175;">${es ? "Cancelar" : "Unsubscribe"}</a> · <a href="${siteUrl()}" style="color:#8a8175;">lompoclocals.com</a>
        </p>
      </div>
    </div>
    </div>`
}

/**
 * Send the magazine-style master digest — all four sections (events, deals,
 * things to do, featured partners) in one image-rich email. Bilingual.
 */
export async function sendMasterDigestEmail(
  email: string,
  unsubscribeToken: string,
  c: MasterDigestContent,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "Email service not configured" }

  const es = locale === "es"
  const unsubUrl = siteUrl(`/subscribe/unsubscribe?token=${unsubscribeToken}`)
  const html = renderMasterDigestHtml(c, locale, { unsubUrl, now: new Date() })
  const subject = es
    ? "📬 The Lompoc Locals — tu edición semanal"
    : "📬 The Lompoc Locals — your weekly front page"

  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: email,
      subject,
      html,
      headers: oneClickUnsubHeaders(email),
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

/**
 * The launch alert.
 *
 * Deliberately plain and short. Somebody opening this wants three facts — what, when, where to
 * stand — and nothing else. No deals, no cross-sell, no "while you're here": the moment this
 * email starts selling, it stops being worth subscribing to, and the whole value of the list is
 * that people trust it enough to keep it.
 *
 * The caution about times slipping is not filler. Vandenberg launches move constantly, and
 * telling somebody to check before standing outside in the cold is the difference between a
 * useful alert and one that wastes their evening.
 */
export async function sendLaunchAlertEmail(
  email: string,
  unsubscribeToken: string,
  launch: { title: string; startsAt: Date; location: string | null },
  phrases: { when: string; timeLabel: string },
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) return { ok: false, error: "Email service not configured" }

  const es = locale === "es"
  const unsubUrl = siteUrl(`/subscribe/unsubscribe?token=${unsubscribeToken}`)
  const name = escapeHtml(launch.title.replace(/^Rocket Launch:\s*/i, "").trim())

  const subject = es
    ? `🚀 Algo despega ${phrases.when} sobre el valle`
    : `🚀 Something goes up over the valley ${phrases.when}`

  const html = `<!doctype html><html><body style="margin:0;background:#f6f4f0;padding:24px 12px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#241629;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:#ffffff;border-radius:4px;overflow:hidden;">
  <tr><td style="background:#241629;padding:26px 28px 22px;">
    <div style="color:#EFC618;font-size:12px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;">
      ${es ? "Aviso de lanzamiento" : "Launch alert"}
    </div>
    <div style="color:#ffffff;font-size:24px;font-weight:800;line-height:1.2;margin-top:8px;">
      ${es ? "Algo despega" : "Something goes up"} ${escapeHtml(phrases.when)}.
    </div>
  </td></tr>
  <tr><td style="padding:26px 28px 8px;">
    <p style="margin:0 0 4px;font-size:17px;font-weight:700;">${name}</p>
    <p style="margin:0 0 18px;font-size:15px;color:#6C6070;">${escapeHtml(phrases.timeLabel)} · Vandenberg Space Force Base</p>

    <p style="margin:0 0 14px;font-size:15px;line-height:1.6;">
      ${es
        ? "No hace falta ir a ningún lado — mirando al suroeste desde tu propia entrada suele bastar. Si quieres la vista amplia, Harris Grade Rd o Ocean Ave hacia el oeste."
        : "You don't need to drive anywhere — southwest from your own driveway usually does it. If you want the wide view, Harris Grade Rd or Ocean Ave heading west."}
    </p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">
      ${es
        ? "Los horarios cambian a menudo. Comprueba antes de salir:"
        : "Times move often. Check before you stand outside:"}
      <a href="${siteUrl("/events")}" style="color:#650C75;font-weight:700;">lompoclocals.com/events</a>
    </p>
  </td></tr>
  <tr><td style="padding:16px 28px 24px;border-top:1px solid #efe7dc;text-align:center;">
    <div style="font-size:13px;color:#650C75;font-weight:700;">lompoclocals.com</div>
    <div style="font-size:11px;color:#8b8091;margin-top:6px;line-height:1.5;">
      ${es ? "Recibes esto porque te apuntaste a los avisos de lanzamiento." : "You're getting this because you asked for launch alerts."}
      <a href="${unsubUrl}" style="color:#8b8091;">${es ? "Cancelar" : "Unsubscribe"}</a><br>
      Lompoc Locals · PO Box 880, Lompoc, CA 93438
    </div>
  </td></tr>
</table></body></html>`

  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: email,
      subject,
      html,
      headers: oneClickUnsubHeaders(email),
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

export async function sendBroadcastEmail(
  email: string,
  unsubscribeToken: string,
  subject: string,
  bodyText: string,
  locale: "en" | "es"
): Promise<{ ok: boolean; error?: string }> {
  const resend = getResend()
  if (!resend) {
    return { ok: false, error: "Email service not configured" }
  }

  const unsubUrl = siteUrl(`/subscribe/unsubscribe?token=${unsubscribeToken}`)
  const paragraphs = bodyText
    .split(/\n{2,}/)
    .map((p) => `<p style="color: #333; line-height: 1.6; margin: 0 0 14px;">${escapeHtml(p).replace(/\n/g, "<br>")}</p>`)
    .join("")

  const footer =
    locale === "es"
      ? `Recibes esto porque estás suscrito al resumen de Lompoc Locals.
         <a href="${unsubUrl}" style="color: #888;">Cancelar suscripción</a>
         · <a href="${siteUrl("/es")}" style="color: #888;">Visitar el sitio</a>`
      : `You're getting this because you subscribe to the Lompoc Locals digest.
         <a href="${unsubUrl}" style="color: #888;">Unsubscribe</a>
         · <a href="${siteUrl("/en")}" style="color: #888;">Visit site</a>`

  const html = `
    <div style="font-family: system-ui, sans-serif; max-width: 560px; margin: 0 auto;">
      <p style="font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: #650C75; margin: 0 0 12px;">
        Lompoc Locals
      </p>
      <h1 style="font-size: 22px; margin: 0 0 16px;">${escapeHtml(subject)}</h1>
      ${paragraphs}
      <p style="color: #888; font-size: 12px; margin-top: 32px;">${footer}</p>
    </div>
  `

  try {
    await resend.emails.send({
      from: FROM_ADDRESS,
      to: email,
      subject,
      html,
      headers: oneClickUnsubHeaders(email),
    })
    return { ok: true }
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Send failed" }
  }
}

// Shared pieces for feature email modules (lib/sales-email.ts): the branded
// shell, the escaper, the sender, and the site URL — one look for every mail.
export { welcomeHtml as brandedEmailHtml, escapeHtml, getResend, siteUrl as emailSiteUrl, FROM_ADDRESS }
