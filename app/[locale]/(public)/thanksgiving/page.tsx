import type { Metadata } from "next"
import { setRequestLocale } from "next-intl/server"
import { Link } from "@/i18n/navigation"
import { ArrowRight, Store, Clock, Phone, Tag, CalendarDays } from "lucide-react"
import { businessesBySlugs } from "@/lib/search"
import { memberTiers } from "@/lib/member-tier"
import { pageAlternates, seoDescription, seoTitle, siteUrl } from "@/lib/seo"
import { SafeImage } from "@/components/safe-image"
import snapshot from "@/content/holiday/thanksgiving-2026.json"

/**
 * /thanksgiving — who is open in Lompoc on Thanksgiving Day (Thu Nov 26 2026).
 * Hours come from Google's current_opening_hours snapshot in content/holiday/thanksgiving-2026.json
 * (scripts/holiday-hours.mjs, re-run the morning it ships). Three honest tiers: confirmed open,
 * confirmed closed, and "regular Thursday hours, not confirmed for the holiday" — never a guess
 * dressed up as a fact. Members first inside each tier. Decision 1317, move 2.
 */
export const revalidate = 600

type Snap = {
  date: string
  fetched_at: string
  businesses: { id: number; slug: string; name: string; category: string; member: boolean; confidence: string; open: [string, string | null][] | null }[]
}
const snap = snapshot as Snap

const COPY = {
  en: {
    eyebrow: "Thanksgiving · Thursday, November 26, 2026",
    title: "What's open in Lompoc on Thanksgiving",
    intro: "Last-minute pie, a tank of gas, a place to eat when nobody wants to cook: here is who's open in Lompoc on Thanksgiving Day, from each business's own hours on Google. Call before you drive; holiday hours change.",
    confirmedOpen: "Confirmed open on Thanksgiving",
    confirmedOpenBody: "These businesses posted holiday hours for Thursday.",
    regular: "Usually open on Thursdays",
    regularBody: "No holiday hours posted yet. These are their regular Thursday hours; many close for the holiday, so call first.",
    confirmedClosed: "Closed for Thanksgiving",
    confirmedClosedBody: "Posted as closed on Thursday.",
    hoursOn: "Thursday",
    member: "Member",
    callFirst: "Call first",
    updated: (d: string) => `Hours from Google as of ${d}. Own a business? Set your holiday hours on your Google profile and this page follows, or claim your listing and set them here.`,
    claim: "Claim your listing",
    more: "After the turkey",
    sbs: "Small Business Saturday, Nov 28",
    deals: "Deals this week",
    thisWeek: "This week in Lompoc",
    none: "Nothing in this group yet.",
    cats: { "food-drink": "Food & drink", retail: "Shops", services: "Services", auto: "Auto & gas", other: "More", "health-beauty": "Health & beauty", wineries: "Wineries", entertainment: "Entertainment" } as Record<string, string>,
  },
  es: {
    eyebrow: "Acción de Gracias · jueves 26 de noviembre de 2026",
    title: "Qué abre en Lompoc el Día de Acción de Gracias",
    intro: "El pay de último minuto, gasolina, un lugar para comer cuando nadie quiere cocinar: esto es lo que abre en Lompoc el jueves, según el horario que cada negocio publica en Google. Llama antes de ir; los horarios de fiesta cambian.",
    confirmedOpen: "Abren el Día de Acción de Gracias (confirmado)",
    confirmedOpenBody: "Estos negocios publicaron horario de fiesta para el jueves.",
    regular: "Normalmente abren los jueves",
    regularBody: "Aún no publican horario de fiesta. Este es su horario normal de jueves; muchos cierran por la fiesta, así que llama primero.",
    confirmedClosed: "Cerrados por Acción de Gracias",
    confirmedClosedBody: "Publicados como cerrados el jueves.",
    hoursOn: "Jueves",
    member: "Miembro",
    callFirst: "Llama primero",
    updated: (d: string) => `Horarios de Google al ${d}. ¿Tienes un negocio? Pon tu horario de fiesta en tu perfil de Google y esta página lo sigue, o reclama tu listado y ponlo aquí.`,
    claim: "Reclama tu listado",
    more: "Después del pavo",
    sbs: "Sábado de Negocios Locales, 28 de nov",
    deals: "Ofertas de esta semana",
    thisWeek: "Esta semana en Lompoc",
    none: "Nada en este grupo todavía.",
    cats: { "food-drink": "Comida y bebida", retail: "Tiendas", services: "Servicios", auto: "Auto y gasolina", other: "Más", "health-beauty": "Salud y belleza", wineries: "Viñedos", entertainment: "Entretenimiento" } as Record<string, string>,
  },
}
const CAT_ORDER = ["food-drink", "retail", "auto", "services", "other", "health-beauty", "wineries", "entertainment"]

function fmtTime(t: string, l: "en" | "es"): string {
  const h = parseInt(t.slice(0, 2), 10), m = t.slice(2)
  const ap = h >= 12 ? "PM" : "AM"
  const h12 = h % 12 === 0 ? 12 : h % 12
  const hm = `${h12}${m === "00" ? "" : ":" + m}`
  return l === "es" ? `${hm} ${ap.toLowerCase()}` : `${hm} ${ap}`
}
function fmtHours(open: [string, string | null][] | null, l: "en" | "es"): string {
  if (!open || open.length === 0) return ""
  return open.map(([a, b]) => (b ? `${fmtTime(a, l)} – ${fmtTime(b, l)}` : fmtTime(a, l))).join(", ")
}

export async function generateMetadata({ params }: { params: { locale: string } }): Promise<Metadata> {
  const l = params.locale === "es" ? "es" : "en"
  const c = COPY[l]
  return {
    title: seoTitle(c.title),
    description: seoDescription(c.intro, ""),
    alternates: pageAlternates("/thanksgiving", params.locale),
    openGraph: { title: c.title, description: seoDescription(c.intro, "") },
  }
}

export default async function ThanksgivingPage({ params }: { params: { locale: string } }) {
  setRequestLocale(params.locale)
  const l = params.locale === "es" ? "es" : "en"
  const c = COPY[l]
  const rows = snap.businesses.filter((b) => b.confidence === "confirmed" || b.confidence === "regular")
  const details = await businessesBySlugs(rows.map((b) => b.slug), l)
  const bySlug = new Map(details.map((d) => [d.slug, d]))
  const tiers = await memberTiers(details.map((d) => d.id))
  const isMember = (id: number) => (tiers.get(id) ?? 0) > 0
  const sortMembersFirst = <T extends { id: number; name: string }>(xs: T[]) => [...xs].sort((a, b) => Number(isMember(b.id)) - Number(isMember(a.id)) || a.name.localeCompare(b.name))
  const confirmedOpen = sortMembersFirst(rows.filter((b) => b.confidence === "confirmed" && b.open && b.open.length > 0))
  const confirmedClosed = sortMembersFirst(rows.filter((b) => b.confidence === "confirmed" && (!b.open || b.open.length === 0)))
  const regular = rows.filter((b) => b.confidence === "regular" && b.open && b.open.length > 0)
  const regularByCat = CAT_ORDER.map((cat) => ({ cat, items: sortMembersFirst(regular.filter((b) => b.category === cat)) })).filter((g) => g.items.length > 0)
  const fetched = new Intl.DateTimeFormat(l === "es" ? "es-US" : "en-US", { timeZone: "America/Los_Angeles", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(new Date(snap.fetched_at))

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: c.title,
    itemListElement: confirmedOpen.slice(0, 25).map((b, i) => ({ "@type": "ListItem", position: i + 1, url: `${siteUrl}${l === "es" ? "/es" : ""}/biz/${b.slug}`, name: b.name })),
  }

  const Card = ({ b, tone }: { b: Snap["businesses"][number]; tone: "open" | "regular" }) => {
    const d = bySlug.get(b.slug)
    const member = isMember(b.id)
    return (
      <li>
        <Link href={`/biz/${b.slug}`} className={`group flex h-full items-start gap-3 rounded-2xl border bg-card p-4 transition-all hover:-translate-y-0.5 hover:shadow-md ${member ? "border-primary/30 ring-1 ring-primary/10" : ""}`}>
          <div className="h-14 w-14 flex-shrink-0 overflow-hidden rounded-xl bg-muted">
            <SafeImage src={d?.logoUrl ?? undefined} alt={b.name} className="h-full w-full object-cover" fallback={<div className="flex h-full w-full items-center justify-center"><Store className="h-5 w-5 text-muted-foreground/50" /></div>} />
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-display text-lg font-bold leading-tight group-hover:text-primary">{b.name}</p>
            <p className={`mt-1 inline-flex items-center gap-1 text-sm font-semibold ${tone === "open" ? "text-[#0B992F]" : "text-foreground"}`}>
              <Clock className="h-3.5 w-3.5" />{c.hoursOn} {fmtHours(b.open, l)}
            </p>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              {member && <span className="rounded-full bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">{c.member}</span>}
              {tone === "regular" && <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2 py-0.5 text-[11px] font-medium text-muted-foreground"><Phone className="h-3 w-3" />{c.callFirst}</span>}
            </div>
            {d?.description && <p className="mt-2 line-clamp-2 text-sm text-muted-foreground">{d.description}</p>}
          </div>
          <ArrowRight className="h-4 w-4 flex-shrink-0 text-muted-foreground/50 group-hover:text-primary" />
        </Link>
      </li>
    )
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <p className="text-xs font-bold uppercase tracking-widest text-primary">{c.eyebrow}</p>
      <h1 className="mt-2 font-display text-3xl font-bold tracking-tight sm:text-5xl">{c.title}</h1>
      <p className="mt-3 max-w-3xl text-base text-muted-foreground sm:text-lg">{c.intro}</p>

      <section className="mt-8">
        <h2 className="font-display text-2xl font-bold">{c.confirmedOpen} <span className="ml-1 rounded-full bg-[#0B992F]/10 px-2 py-0.5 align-middle text-sm font-bold text-[#0B992F]">{confirmedOpen.length}</span></h2>
        <p className="mt-1 text-sm text-muted-foreground">{c.confirmedOpenBody}</p>
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {confirmedOpen.map((b) => <Card key={b.id} b={b} tone="open" />)}
          {confirmedOpen.length === 0 && <li className="text-sm text-muted-foreground">{c.none}</li>}
        </ul>
      </section>

      <section className="mt-10">
        <h2 className="font-display text-2xl font-bold">{c.regular}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{c.regularBody}</p>
        {regularByCat.map((g) => (
          <div key={g.cat} className="mt-6">
            <h3 className="mb-3 text-xs font-bold uppercase tracking-widest text-muted-foreground">{c.cats[g.cat] ?? g.cat} · {g.items.length}</h3>
            <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {g.items.map((b) => <Card key={b.id} b={b} tone="regular" />)}
            </ul>
          </div>
        ))}
      </section>

      {confirmedClosed.length > 0 && (
        <section className="mt-10 rounded-2xl border bg-secondary/30 p-5">
          <h2 className="font-display text-xl font-bold">{c.confirmedClosed} <span className="text-sm font-semibold text-muted-foreground">· {confirmedClosed.length}</span></h2>
          <p className="mt-1 text-sm text-muted-foreground">{c.confirmedClosedBody}</p>
          <p className="mt-3 text-sm leading-7">
            {confirmedClosed.map((b, i) => (
              <span key={b.id}>{i > 0 && " · "}<Link href={`/biz/${b.slug}`} className="hover:text-primary hover:underline">{b.name}</Link></span>
            ))}
          </p>
        </section>
      )}

      <section className="mt-10 rounded-2xl border border-primary/20 bg-primary/5 p-5">
        <p className="text-sm text-muted-foreground">{c.updated(fetched)}</p>
        <Link href="/for-businesses" className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90">{c.claim}<ArrowRight className="h-3.5 w-3.5" /></Link>
      </section>

      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl font-bold">{c.more}</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/find/shopping" className="inline-flex items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40"><Tag className="h-4 w-4 text-primary" />{c.sbs}</Link>
          <Link href="/deals" className="inline-flex items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40"><Tag className="h-4 w-4 text-primary" />{c.deals}</Link>
          <Link href="/this-week" className="inline-flex items-center gap-1.5 rounded-full border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40"><CalendarDays className="h-4 w-4 text-primary" />{c.thisWeek}</Link>
        </div>
      </section>
    </main>
  )
}
