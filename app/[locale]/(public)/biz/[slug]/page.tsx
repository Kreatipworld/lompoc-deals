import { notFound, permanentRedirect } from "next/navigation"
import { LikeButton } from "@/components/like-button"
import { FeaturedDeals } from "@/components/featured-deals"
import { Link } from "@/i18n/navigation"
import { format } from "date-fns"
import { es } from "date-fns/locale"
import { categoryLabel } from "@/lib/category-label"
import {
  MapPin,
  Phone,
  Globe,
  ArrowLeft,
  Store,
  Sparkles,
  Calendar,
  Navigation,
  Bell,
  BadgeCheck,
  Lock,
} from "lucide-react"
import {
  getBusinessBySlug,
  getListingsByBusinessId,
  getRelatedBusinesses,
  getActivitiesNearPoint,
} from "@/lib/queries"
import { NearbyPlaces } from "@/components/nearby-links"
import { ANON_VIEWER } from "@/lib/viewer"
import { BusinessViewBeacon } from "@/components/analytics/business-view-beacon"
import { DealGrid } from "@/components/deal-card"
import { PropertyListingGrid } from "@/components/property-listing-card"
import { BusinessSocialLinks } from "@/components/business-social-links"
import { BusinessHours } from "@/components/business-hours"
import { BusinessActionBar } from "@/components/business-action-bar"
import { BusinessMapLoader } from "@/components/business-map-loader"
import { BusinessClaimCta } from "@/components/business-claim-cta"
import { FollowBusinessButton } from "@/components/follow-business-button"
import { BusinessPhotoGallery } from "@/components/business-photo-gallery"
import { BusinessAbout } from "@/components/business-about"
import { OutboundLink } from "@/components/outbound-link"
import { SafeImage } from "@/components/safe-image"
import { getBusinessEvents } from "@/lib/queries"
import { LeadForm } from "@/components/lead-form"
import { Reveal } from "@/components/motion/reveal"
import { getTranslations, setRequestLocale } from "next-intl/server"
import type { Metadata } from "next"
import { buildLocalBusinessJsonLd } from "@/lib/business-jsonld"
import { pageAlternates, seoTitle, seoDescription, bizSeoTitle } from "@/lib/seo"
import { isUnclaimedBusiness } from "@/lib/business-ownership"
import { bizFaq, bizTitleParts, isAlcoholDeal, CATEGORY_GUIDE, type BizSeoInput, type BizSeoLabels } from "@/lib/biz-seo"
import { findTermBySlug } from "@/lib/find-terms"
import { FaqSection } from "@/components/faq-section"

type Translator = Awaited<ReturnType<typeof getTranslations>>

function bizSeoInput(
  business: { name: string; address: string | null; phone: string | null; hoursJson: unknown; coverUrl: string | null; photosJson: unknown },
  deals: { title: string; expiresAt: Date | string }[],
): BizSeoInput {
  const gallery = Array.isArray(business.photosJson) ? business.photosJson.filter((u) => typeof u === "string" && u) : []
  const photoCount = new Set([business.coverUrl, ...gallery].filter(Boolean)).size
  const now = new Date()
  return {
    name: business.name,
    address: business.address,
    phone: business.phone,
    hoursJson: business.hoursJson,
    photoCount,
    // Alcohol specials never go into search snippets or the Q&A (no-alcohol-promotion rule).
    activeDealTitles: deals.filter((d) => new Date(d.expiresAt) > now && !isAlcoholDeal(d.title)).map((d) => d.title),
  }
}

function bizSeoLabels(t: Translator, th: Translator): BizSeoLabels {
  return {
    hours: t("seoHours"),
    deals: t("seoDeals"),
    photos: t("seoPhotos"),
    directions: t("seoDirections"),
    qHours: t.raw("faqHours") as string,
    qWhere: t.raw("faqWhere") as string,
    aWhere: t.raw("faqWhereA") as string,
    qPhone: t.raw("faqPhone") as string,
    aPhone: t.raw("faqPhoneA") as string,
    qDeals: t.raw("faqDeals") as string,
    aDeals: t.raw("faqDealsA") as string,
    days: { mon: th("mon"), tue: th("tue"), wed: th("wed"), thu: th("thu"), fri: th("fri"), sat: th("sat"), sun: th("sun") },
    closed: th("closed"),
  }
}

// Profiles are living data (enrichment sweeps, claims, unpublishes). Without
// revalidation, a page cached while approved keeps serving after unpublish.
export const revalidate = 300
// An empty list opts this dynamic route into ISR: pages render on first visit, then
// serve from cache until revalidate. Without it the route stays fully dynamic (ƒ).
export function generateStaticParams() {
  return []
}

export async function generateMetadata({
  params,
}: {
  params: { slug: string; locale: string }
}): Promise<Metadata> {
  setRequestLocale(params.locale)
  const [data, t, tc, th] = await Promise.all([
    getBusinessBySlug(params.slug, params.locale),
    getTranslations("businesses.profile"),
    getTranslations("categoryLabels"),
    getTranslations("hoursUi"),
  ])
  if (!data) {
    // notFound() below returns a real 404 — as long as no loading.tsx sits above this route (a
    // group-level one streamed a 200 shell first and silently turned every missing business into
    // a soft 404 until 2026-08-29). Keep the noindex here too, at the source, so the page never
    // emits "index, follow" AND "noindex" together.
    return { title: t("metaNotFound"), robots: { index: false, follow: true } }
  }
  const { name, description, about, seoDescriptor } = data.business
  const catLabel = data.business.category
    ? categoryLabel(tc, data.business.category.slug, data.business.category.name)
    : th("localBusiness")
  const fallbackDescription = t("metaFallbackDescription", { name, catLabel })
  // Prefer the longer About copy (truncated) for the meta description.
  const aboutSnippet = about?.trim()
    ? about.trim().slice(0, 155).replace(/\s+\S*$/, "") + (about.trim().length > 155 ? "…" : "")
    : null
  const isRealEstate = data.business.category?.slug === "real-estate"
  const seoInput = bizSeoInput(data.business, data.deals)
  const parts = bizTitleParts(seoInput, bizSeoLabels(t, th))
  // Lead with what our page has (hours, deals, photos), then their own words.
  // Real-estate agent pages keep their old copy — "hours" means nothing there.
  const facts = parts.map((p) => p.toLowerCase())
  const factsText = facts.length > 1 ? `${facts.slice(0, -1).join(", ")} ${t("metaAnd")} ${facts[facts.length - 1]}` : facts.join("")
  // Oct 20 2026 (GSC: /biz pages had ~11K impressions/28d at avg position ~9 but 0.6% CTR): the
  // old lead ("Name in Lompoc, CA: hours and photos, plus address and phone, in English and
  // Spanish.") burned ~95 of Google's ~155 chars on boilerplate shared by every listing, so the
  // business's own words were cut off. Now: a live deal first (the one thing their own site and
  // Google's panel don't show), then their first sentence, then a short facts tail.
  const firstSentence = (about ?? description ?? "").replace(/\s+/g, " ").trim().match(/^.{20,}?[.!?](?=\s|$)/)?.[0]
    ?? (about ?? description ?? "").replace(/\s+/g, " ").trim()
  const liveDeal = seoInput.activeDealTitles[0]
  const metaDescription = isRealEstate
    ? seoDescription(aboutSnippet ?? description, fallbackDescription)
    : seoDescription(
        [
          liveDeal ? t("metaDealLead", { deal: liveDeal.replace(/[.!?\s]+$/, "") }) : null,
          firstSentence || null,
          factsText ? t("metaFactsTail", { facts: factsText.charAt(0).toUpperCase() + factsText.slice(1) }) : null,
        ].filter(Boolean).join(" "),
        fallbackDescription,
      )
  return {
    // A curated descriptor says what they sell ("Cupcakes & Custom Cakes in Lompoc") and wins;
    // without one, the title lists what our page has ("Name, Lompoc: Hours & Photos").
    title: seoDescriptor?.trim()
      ? seoTitle(name, seoDescriptor.trim())
      : isRealEstate
        ? seoTitle(name, t("metaTitleSuffix"))
        : { absolute: bizSeoTitle(name, parts, params.locale) },
    description: metaDescription,
    keywords: [name, catLabel, "Lompoc CA", "Lompoc"],
    alternates: pageAlternates(`/biz/${params.slug}`, params.locale),
    openGraph: {
      title: `${name} ${t("metaOgSuffix")}`.trim(),
      description: metaDescription,
    },
    // Their own logo as the tab/link icon, so a shared business link carries their mark
    // and not ours (owner, Sep 19 2026). Falls back to the site icon when they have none.
    ...(data.business.logoUrl ? { icons: { icon: data.business.logoUrl } } : {}),
  }
}

function googleReviewsUrl(business: {
  googleBusinessUrl: string | null
  address: string | null
  name: string
}): string | null {
  if (business.googleBusinessUrl) return business.googleBusinessUrl
  const q = business.address ?? `${business.name}, Lompoc, CA`
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`
}

export default async function BusinessPage({
  params,
}: {
  params: { slug: string; locale: string }
}) {
  setRequestLocale(params.locale)
  // No session, cookie or header reads here: any of them turns this ISR page into a
  // per-visit render (Oct 17 2026 audit — /biz was private, no-store despite revalidate).
  // The view is counted by a client beacon; the page renders the signed-out view.
  const viewer = ANON_VIEWER
  const [data, t, tsp, td, tc, th] = await Promise.all([
    getBusinessBySlug(params.slug, params.locale),
    getTranslations("businesses.profile"),
    getTranslations("sponsors"),
    getTranslations("distance"),
    getTranslations("categoryLabels"),
    getTranslations("hoursUi"),
  ])
  if (!data) {
    if (params.slug.startsWith("demo-")) {
      const strippedSlug = params.slug.replace(/^demo-/, "")
      const suffixedSlug = `${strippedSlug}-lompoc`
      const [strippedMatch, suffixedMatch] = await Promise.all([
        getBusinessBySlug(strippedSlug),
        getBusinessBySlug(suffixedSlug),
      ])
      if (strippedMatch) {
        permanentRedirect(`/biz/${strippedSlug}`)
      }
      if (suffixedMatch) {
        permanentRedirect(`/biz/${suffixedSlug}`)
      }
    }
    notFound()
  }
  const { business, deals } = data
  const isRealEstate = business.category?.slug === "real-estate"
  // Events this business hosts (organizers like the Concert Association or the Lions Club):
  // the event page already links here, this closes the loop the other way.
  const hostedEvents = isRealEstate ? [] : await getBusinessEvents(business.id, params.locale)
  const fmtEvent = (d: Date | string) =>
    new Intl.DateTimeFormat(params.locale === "es" ? "es-MX" : "en-US", {
      weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit", timeZone: "America/Los_Angeles",
    }).format(new Date(d))
  const categoryName = business.category
    ? categoryLabel(tc, business.category.slug, business.category.name)
    : null
  const dateLocale = params.locale === "es" ? es : undefined

  // "Thin" means the page has nothing of its own to say: no deals, no about text, no description.
  const isThin = !business.about && !business.description && deals.length === 0 && hostedEvents.length === 0

  const relatedBusinesses = await getRelatedBusinesses(
    business.categoryId,
    business.id,
    4
  )

  // Places to go near this business. Service-area members have no coordinates, so they
  // simply don't get the section rather than getting a wrong one.
  const nearbyPlaces =
    business.lat && business.lng
      ? await getActivitiesNearPoint(business.lat, business.lng, 4, undefined, params.locale)
      : []

  // For real estate businesses, fetch property listings instead
  const listings = isRealEstate
    ? await getListingsByBusinessId(business.id)
    : []

  const activeDeals = deals.filter((d) => new Date(d.expiresAt) > new Date())
  const itemCount = isRealEstate ? listings.length : activeDeals.length
  const itemLabel = isRealEstate
    ? itemCount === 1 ? t("listingSingular") : t("listingPlural")
    : itemCount === 1 ? t("dealSingular") : t("dealPlural")

  const locale = (params.locale === "es" ? "es" : "en") as "en" | "es"

  const isUnclaimed = isUnclaimedBusiness(business.ownerEmail)
  const isMember = business.effectiveTier !== "free"
  const reviewsUrl = googleReviewsUrl(business)

  // The cover the owner chose leads; the gallery follows it (deduped). Owners
  // upload a new cover and expect to see it — for months the gallery's first
  // photo silently won instead.
  const photosJson = business.photosJson as string[] | null
  const gallery = Array.isArray(photosJson) ? photosJson.filter((u): u is string => typeof u === "string" && u.length > 0) : []
  const photos: string[] = business.coverUrl
    ? [business.coverUrl, ...gallery.filter((u) => u !== business.coverUrl)]
    : gallery

  // Q&A block from fields this page already shows (hours, address, phone, deals).
  const faqItems = isRealEstate ? [] : bizFaq(bizSeoInput(business, deals), bizSeoLabels(t, th))
  const guideTerm = business.category ? findTermBySlug(CATEGORY_GUIDE[business.category.slug] ?? "") : undefined

  const siteUrl = process.env.AUTH_URL ?? "http://localhost:3000"
  const prefix = locale === "es" ? "/es" : ""
  // Same trail as the visible breadcrumb: Businesses › Category › Name.
  const breadcrumbLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { name: t("breadcrumbHome"), path: "/businesses" },
      ...(business.category ? [{ name: categoryName ?? business.category.name, path: `/category/${business.category.slug}` }] : []),
      { name: business.name, path: `/biz/${business.slug}` },
    ].map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: `${siteUrl}${prefix}${c.path}` })),
  }
  const jsonLd = buildLocalBusinessJsonLd(business, {
    siteUrl,
    amenities: (business.amenitiesJson as string[] | null) ?? [],
    photos,
    categorySlug: business.category?.slug ?? null,
    deals: activeDeals.map((d) => ({
      title: d.title,
      description: d.description,
      expiresAt: d.expiresAt,
    })),
  })

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbLd).replace(/</g, "\\u003c") }}
      />
      <BusinessViewBeacon businessId={business.id} dealIds={isRealEstate ? [] : deals.map((d) => d.id)} />
      {/* ─────────────────────────────────────────────────
          COVER IMAGE BANNER (full-width, above header card)
         ───────────────────────────────────────────────── */}
      <BusinessPhotoGallery photos={photos} businessName={business.name} logoUrl={business.logoUrl} />

      {/* ─────────────────────────────────────────────────
          HEADER CARD — logo + name + meta
         ───────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-b">
        <div
          aria-hidden
          className="absolute inset-0 -z-20 bg-gradient-to-b from-background via-background to-background"
        />

        <div className="mx-auto max-w-6xl px-4 py-6 sm:py-8">
          {/* HEADER CARD — logo + name + meta */}
          <div className="rounded-3xl border bg-card p-6 shadow-lg sm:p-8 mt-4">
          {/* Breadcrumb — inside the card to prevent overlap with cover */}
          <nav aria-label="Breadcrumb" className="mb-4 flex flex-wrap items-center gap-1 text-xs text-muted-foreground">
            <Link href="/businesses" className="transition-colors duration-150 hover:text-foreground">
              {t("breadcrumbHome")}
            </Link>
            {business.category && (
              <>
                <ArrowLeft className="h-3 w-3 rotate-180" aria-hidden />
                <Link
                  href={`/category/${business.category.slug}`}
                  className="transition-colors duration-150 hover:text-foreground"
                >
                  {categoryName}
                </Link>
              </>
            )}
            <ArrowLeft className="h-3 w-3 rotate-180" aria-hidden />
            <span className="font-medium text-foreground">{business.name}</span>
          </nav>
          {isRealEstate ? (() => {
            // Agent profile header, the structure buyers know from the big portals:
            // large avatar · name · brokerage · phone · Contact, then a quiet stat row.
            const [agentName, brokerage] = business.name.split(" · ").map((s) => s.trim())
            const avatar = business.logoUrl ?? business.coverUrl ?? null
            const licensedMatch = (business.about ?? "").match(/licensed since (\d{4})/i)
            return (
              <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:gap-8">
                <div className="flex-shrink-0">
                  {avatar ? (
                    <SafeImage
                      src={avatar}
                      alt={agentName}
                      className="h-28 w-28 rounded-[20px] object-cover ring-1 ring-black/[0.06] sm:h-36 sm:w-36"
                      fallback={<div className="h-28 w-28 rounded-[20px] bg-primary/[0.08] sm:h-36 sm:w-36" />}
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-[20px] bg-primary/[0.08] text-primary sm:h-36 sm:w-36">
                      <Store className="h-10 w-10" strokeWidth={1.5} />
                    </div>
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  {business.effectiveTier !== "free" && (
                    <span className="mb-3 mr-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {tsp("officialPartnerGeneric")}
                    </span>
                  )}
                  {business.effectiveTier === "premium" && (
                    <span className="mb-3 inline-flex items-center rounded-full bg-gold px-3 py-1 text-xs font-bold uppercase tracking-wide text-gold-foreground" data-featured="agent">
                      {t("featuredAgent")}
                    </span>
                  )}
                  <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">{agentName}</h1>
                  <p className="mt-1 text-base text-muted-foreground">
                    {brokerage ? <span>{brokerage}</span> : null}
                    {brokerage && business.category ? <span className="text-foreground/30"> · </span> : null}
                    {business.category && (
                      <Link href={`/category/${business.category.slug}`} className="text-primary hover:underline">
                        {categoryName}
                      </Link>
                    )}
                  </p>

                  <div className="mt-3">
                    <LikeButton type="business" id={business.id} variant="pill" />
                  </div>

                  {/* Contact row */}
                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    {/* Contact = a counted lead (emailed to the agent, hello@ copied), not a bare mailto. */}
                    <LeadForm businessId={business.id} kind="contact" label={t("agentContact")} agentName={agentName} />
                    {business.phone && (
                      <OutboundLink
                        action="phone_click"
                        slug={business.slug}
                        businessId={business.id}
                        category={business.category?.name}
                        href={`tel:${business.phone.replace(/[^0-9+]/g, "")}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-border/80 bg-card px-4 py-2.5 text-sm font-medium transition hover:border-foreground/30"
                      >
                        <Phone className="h-3.5 w-3.5 text-primary" />
                        {business.phone}
                      </OutboundLink>
                    )}
                    {isUnclaimed && (
                      <Link
                        href={`/signup?claim=${encodeURIComponent(params.slug)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-4 py-2.5 text-sm font-medium text-primary transition-colors duration-150 hover:bg-primary/15"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {t("claimCta")}
                      </Link>
                    )}
                  </div>

                  {/* Stat row */}
                  <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-muted-foreground">
                    <span className="tabular-nums">{t("statActiveListings", { count: listings.length })}</span>
                    {licensedMatch && (
                      <>
                        <span className="text-foreground/30">·</span>
                        <span>{t("statLicensedSince", { year: licensedMatch[1] })}</span>
                      </>
                    )}
                    <span className="text-foreground/30">·</span>
                    <span>{t("trustListed", { date: format(new Date(business.createdAt), "MMM yyyy", { locale: dateLocale }) })}</span>
                    {viewer.isLocal && (
                      <>
                        <span className="text-foreground/30">·</span>
                        <FollowBusinessButton
                          businessId={business.id}
                          slug={params.slug}
                          isFollowing={viewer.followedBusinessIds.has(business.id)}
                          labels={{ follow: t("follow"), following: t("following") }}
                        />
                      </>
                    )}
                  </div>

                  <div className="mt-4">
                    <BusinessSocialLinks
                      links={{
                        instagramUrl: business.instagramUrl,
                        facebookUrl: business.facebookUrl,
                        tiktokUrl: business.tiktokUrl,
                        youtubeUrl: business.youtubeUrl,
                        yelpUrl: business.yelpUrl,
                        googleBusinessUrl: business.googleBusinessUrl,
                      }}
                      reviewUrl={reviewsUrl}
                    />
                  </div>
                </div>
              </div>
            )
          })() : (
            <>
            <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
              {/* Logo */}
              <div className="flex-shrink-0">
                {business.logoUrl ? (
                  <SafeImage
                    src={business.logoUrl}
                    alt={`${business.name} logo`}
                    className="h-20 w-20 rounded-2xl border-2 border-background bg-background object-cover shadow-md sm:h-24 sm:w-24"
                    fallback={
                      <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-background bg-gradient-to-br from-primary/15 to-accent shadow-md sm:h-24 sm:w-24">
                        <Store className="h-9 w-9 text-primary/60" />
                      </div>
                    }
                  />
                ) : (
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl border-2 border-background bg-gradient-to-br from-primary/15 to-accent shadow-md sm:h-24 sm:w-24">
                    <Store className="h-9 w-9 text-primary/60" />
                  </div>
                )}
              </div>

              {/* Title block */}
              <div className="flex-1 space-y-3">
                <div>
                  {business.effectiveTier !== "free" && (
                    <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground shadow-sm">
                      <BadgeCheck className="h-3.5 w-3.5" />
                      {tsp("officialPartnerGeneric")}
                    </span>
                  )}
                  <h1 className="font-display text-3xl font-semibold leading-tight tracking-tight sm:text-4xl">
                    {business.name}
                  </h1>
                  {business.category && (
                    <Link
                      href={`/category/${business.category.slug}`}
                      className="mt-1 inline-block text-sm font-medium text-primary hover:underline"
                    >
                      {categoryName}
                    </Link>
                  )}
                  <div className="mt-3">
                    <LikeButton type="business" id={business.id} variant="pill" />
                  </div>
                </div>

                {business.description && (
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {business.description}
                  </p>
                )}

                {/* Trust strip */}
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1">
                    <Sparkles className="h-3 w-3 text-primary" />
                    {t("trustActiveItem", { count: itemCount, label: itemLabel })}
                  </span>
                  <span className="text-foreground/30">·</span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {t("trustListed", {
                      date: format(new Date(business.createdAt), "MMM yyyy", { locale: dateLocale }),
                    })}
                  </span>
                  {viewer.isLocal && (
                    <>
                      <span className="text-foreground/30">·</span>
                      <FollowBusinessButton
                        businessId={business.id}
                        slug={params.slug}
                        isFollowing={viewer.followedBusinessIds.has(business.id)}
                        labels={{ follow: t("follow"), following: t("following") }}
                      />
                    </>
                  )}
                  {!viewer.isAuthed && (
                    <>
                      <span className="text-foreground/30">·</span>
                      <Link
                        href={`/login?from=${encodeURIComponent(`/biz/${params.slug}`)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs font-medium transition-colors duration-150 hover:bg-secondary"
                      >
                        <Bell className="h-3.5 w-3.5" />
                        {t("follow")}
                      </Link>
                    </>
                  )}
                  {isUnclaimed && (
                    <>
                      <span className="text-foreground/30">·</span>
                      <Link
                        href={`/signup?claim=${encodeURIComponent(params.slug)}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary transition-colors duration-150 hover:bg-primary/15"
                      >
                        <Lock className="h-3.5 w-3.5" />
                        {t("claimCta")}
                      </Link>
                    </>
                  )}
                </div>

                {/* Social links + Google reviews */}
                <BusinessSocialLinks
                  links={{
                    instagramUrl: business.instagramUrl,
                    facebookUrl: business.facebookUrl,
                    tiktokUrl: business.tiktokUrl,
                    youtubeUrl: business.youtubeUrl,
                    yelpUrl: business.yelpUrl,
                    googleBusinessUrl: business.googleBusinessUrl,
                  }}
                  reviewUrl={reviewsUrl}
                />
              </div>
            </div>

            {/* Members get big, thumb-sized actions (Oct 20 2026): visits only pay a member back when
                they turn into a call, a trip or a deal claim — small chips buried those. */}
            {isMember && (business.phone || business.address || business.website || deals.length > 0) && (
              <div className="mt-6 grid grid-cols-2 gap-2 border-t pt-5 sm:flex sm:flex-wrap" data-member-actions>
                {business.phone && (
                  <OutboundLink
                    action="phone_click"
                    slug={business.slug}
                    businessId={business.id}
                    category={business.category?.name}
                    href={`tel:${business.phone.replace(/[^0-9+]/g, "")}`}
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-primary whitespace-nowrap px-3 text-sm font-semibold sm:px-5 text-primary-foreground shadow-sm transition-colors duration-150 hover:bg-primary/90"
                  >
                    <Phone className="h-4 w-4" />
                    {t("actionCall")}
                  </OutboundLink>
                )}
                {business.address && (
                  <OutboundLink
                    action="directions_click"
                    slug={business.slug}
                    businessId={business.id}
                    category={business.category?.name}
                    href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(business.address)}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gold whitespace-nowrap px-3 text-sm font-semibold sm:px-5 text-gold-foreground shadow-sm transition-opacity duration-150 hover:opacity-90"
                  >
                    <Navigation className="h-4 w-4" />
                    {t("actionDirections")}
                  </OutboundLink>
                )}
                {deals.length > 0 && (
                  <a
                    href="#deals"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-primary whitespace-nowrap px-3 text-sm font-semibold sm:px-5 text-primary transition-colors duration-150 hover:bg-primary/5"
                  >
                    <Sparkles className="h-4 w-4" />
                    {t("actionDeals", { count: deals.length })}
                  </a>
                )}
                {business.website && (
                  <OutboundLink
                    action="website_click"
                    slug={business.slug}
                    businessId={business.id}
                    category={business.category?.name}
                    href={business.website}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex h-12 items-center justify-center gap-2 rounded-xl border bg-card whitespace-nowrap px-3 text-sm font-semibold sm:px-5 text-foreground transition-colors duration-150 hover:border-foreground/30"
                  >
                    <Globe className="h-4 w-4 text-primary" />
                    {t("actionWebsite")}
                  </OutboundLink>
                )}
              </div>
            )}

            {/* Contact chips inside the header card */}
            <div className={`flex flex-wrap gap-2 ${isMember ? "mt-3" : "mt-6 border-t pt-5"}`}>
              {/* Mobile vendors, home-based and PO-box businesses have no public
                  address. Say so plainly rather than leaving a gap that reads as
                  an incomplete listing — and point at where they can be found. */}
              {!business.address && !isRealEstate && (
                <span className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs text-foreground">
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {t("mobileBusiness")}
                  {business.instagramUrl || business.facebookUrl ? (
                    <span className="text-muted-foreground">· {t("mobileFollowSocial")}</span>
                  ) : null}
                </span>
              )}
              {business.address && (
                <OutboundLink
                  action="map_click"
                  slug={business.slug}
                  businessId={business.id}
                  category={business.category?.name}
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    business.address
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs text-foreground transition-colors duration-150 hover:bg-secondary"
                >
                  <MapPin className="h-3.5 w-3.5 text-primary" />
                  {business.address}
                </OutboundLink>
              )}
              {business.address && !isMember && (
                <OutboundLink
                  action="directions_click"
                  slug={business.slug}
                  businessId={business.id}
                  category={business.category?.name}
                  href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
                    business.address
                  )}`}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground transition-colors duration-150 hover:bg-primary/90"
                >
                  <Navigation className="h-3.5 w-3.5" />
                  {t("getDirections")}
                </OutboundLink>
              )}
              {business.phone && !isMember && (
                <OutboundLink
                  action="phone_click"
                  slug={business.slug}
                  businessId={business.id}
                  category={business.category?.name}
                  href={`tel:${business.phone.replace(/[^0-9+]/g, "")}`}
                  className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs text-foreground transition-colors duration-150 hover:bg-secondary"
                >
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {business.phone}
                </OutboundLink>
              )}
              {business.website && !isMember && (
                <OutboundLink
                  action="website_click"
                  slug={business.slug}
                  businessId={business.id}
                  category={business.category?.name}
                  href={business.website}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs text-foreground transition-colors duration-150 hover:bg-secondary"
                >
                  <Globe className="h-3.5 w-3.5 text-primary" />
                  {business.website.replace(/^https?:\/\//, "")}
                </OutboundLink>
              )}
            </div>
            </>
          )}
          </div>
        </div>
      </section>
      <div id="biz-action-sentinel" aria-hidden="true" />

      {/* ─────────────────────────────────────────────────
          ABOUT THIS PLACE — long-form copy + amenities
         ───────────────────────────────────────────────── */}
      <div className="mt-6">
        <BusinessAbout
          about={business.about}
          amenities={business.amenitiesJson as string[] | null}
          source={{ about: business.aboutSource, amenities: business.amenitiesSource }}
          title={isRealEstate ? t("aboutAgent", { name: business.name.split(" · ")[0].trim() }) : undefined}
        />
      </div>

      {/* ─────────────────────────────────────────────────
          2-COLUMN BODY
         ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <div className={`grid grid-cols-1 gap-8 ${isRealEstate ? "" : "lg:grid-cols-[1fr_320px]"}`}>
          {/* MAIN — active deals OR listings depending on category */}
          <div id="deals" className="scroll-mt-24">
            {(isRealEstate || deals.length > 0) && (
              <div className="mb-6 flex items-end justify-between">
                <h2 className="font-display text-2xl font-semibold tracking-tight">
                  {isRealEstate ? t("listingsHeading") : t("sectionActiveDeals")}
                </h2>
                <p className="text-sm text-muted-foreground tabular-nums">
                  {isRealEstate ? t("statActiveListings", { count: listings.length }) : t("sectionFrom", { name: business.name })}
                </p>
              </div>
            )}
            {isRealEstate ? (
              <>
                {listings.some((l) => l.type === "for-sale") && listings.some((l) => l.type === "for-rent") ? (
                  <div className="space-y-10">
                    <div>
                      <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t("forSaleHeading")}</h3>
                      <PropertyListingGrid listings={listings.filter((l) => l.type === "for-sale")} />
                    </div>
                    <div>
                      <h3 className="mb-4 text-[11px] font-semibold uppercase tracking-[0.2em] text-muted-foreground">{t("forRentHeading")}</h3>
                      <PropertyListingGrid listings={listings.filter((l) => l.type === "for-rent")} />
                    </div>
                  </div>
                ) : (
                  <PropertyListingGrid listings={listings} />
                )}
                {/* Real-estate interest hook: the Monday digest already carries a Homes
                    section, so "new homes by email" is the existing subscribe page. */}
                <p className="mt-4 text-sm text-muted-foreground">
                  {t("homesByEmail")}{" "}
                  <Link href="/subscribe" className="font-semibold text-primary underline-offset-4 hover:underline">
                    {t("homesByEmailCta")}
                  </Link>
                </p>
              </>
            ) : deals.length > 0 ? (
              <DealGrid
                deals={deals}
                viewer={viewer}
                fromPath={`/biz/${params.slug}`}
              />
            ) : (
              <div className="flex flex-col items-start gap-3 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-display text-base font-semibold">{t("noDealsYetTitle")}</p>
                  <p className="mt-0.5 text-sm text-muted-foreground">
                    {t("noDealsYetBody", { name: business.name })}
                  </p>
                </div>
                {viewer.isLocal && (
                  <FollowBusinessButton
                    businessId={business.id}
                    slug={params.slug}
                    isFollowing={viewer.followedBusinessIds.has(business.id)}
                    labels={{ follow: t("follow"), following: t("following") }}
                  />
                )}
                {!viewer.isAuthed && (
                  <Link
                    href={`/login?from=${encodeURIComponent(`/biz/${params.slug}`)}`}
                    className="inline-flex items-center gap-1.5 rounded-full border bg-secondary/50 px-3 py-1.5 text-xs font-medium transition-colors duration-150 hover:bg-secondary"
                  >
                    <Bell className="h-3.5 w-3.5" />
                    {t("follow")}
                  </Link>
                )}
              </div>
            )}

            {hostedEvents.length > 0 && (
              <div className={deals.length > 0 ? "mt-10" : "mt-6"}>
                <div className="mb-4 flex items-end justify-between">
                  <h2 className="font-display text-2xl font-semibold tracking-tight">{t("eventsHeading")}</h2>
                  <p className="text-sm text-muted-foreground">{t("eventsSub", { name: business.name })}</p>
                </div>
                <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  {hostedEvents.map((ev) => (
                    <li key={ev.id}>
                      <Link
                        href={`/events/${ev.id}`}
                        className="group flex h-full gap-3 overflow-hidden rounded-2xl border bg-card p-3 transition-shadow hover:shadow-md"
                      >
                        {ev.imageUrl && (
                          <div className="relative h-24 w-32 shrink-0 overflow-hidden rounded-xl bg-muted">
                            <SafeImage src={ev.imageUrl} alt={ev.title ?? ""} className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105" />
                          </div>
                        )}
                        <div className="min-w-0">
                          <p className="text-[11px] font-semibold uppercase tracking-wide text-primary">{fmtEvent(ev.startsAt)}</p>
                          <p className="mt-0.5 line-clamp-2 font-display text-base font-semibold leading-snug">{ev.title}</p>
                          {ev.location && <p className="mt-1 truncate text-xs text-muted-foreground">{ev.location}</p>}
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {/* A listing with no deals and no story of its own leaves the main column empty
                while the sidebar runs on with a map and opening hours — roughly 400px of white
                space on 205 of the 472 listings. Rather than invent prose to fill it, put the
                neighbours there: useful to someone who landed on a sparse page, and it links
                deeper into the directory. Pages that already have something to say are
                untouched. */}
            {isThin && relatedBusinesses.length > 0 && business.category && (
              <div className="mt-6 rounded-2xl border bg-card p-5">
                <h2 className="font-display text-base font-semibold">
                  {t("moreInCategory", { category: categoryName ?? business.category.name })}
                </h2>
                <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {relatedBusinesses.map((rb) => (
                    <li key={rb.slug}>
                      <Link
                        href={`/biz/${rb.slug}`}
                        className="flex items-center gap-2 rounded-xl border bg-background px-3 py-2 text-sm transition-colors hover:bg-secondary"
                      >
                        <span className="truncate">{rb.name}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* SIDEBAR — map + hours (real estate: contact lives in the header, no sidebar) */}
          {!isRealEstate && <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
            {isRealEstate && (() => {
              // "Maressa Martinez, Realtor · Empire Real Estate Group" → agent + brokerage
              const [agentName, brokerage] = business.name.split(" · ").map((s) => s.trim())
              const avatar = business.logoUrl ?? business.coverUrl ?? null
              const contactEmail =
                business.ownerEmail && !business.ownerEmail.endsWith("lompocdeals.system")
                  ? business.ownerEmail
                  : null
              const showingHref = contactEmail
                ? `mailto:${contactEmail}?subject=${encodeURIComponent(t("requestShowingSubject", { name: agentName }))}`
                : business.phone
                  ? `tel:${business.phone.replace(/[^\d+]/g, "")}`
                  : null
              return (
                <div className="overflow-hidden rounded-2xl border bg-card shadow-sm">
                  <div className="flex items-center gap-3 border-b px-4 py-4">
                    {avatar ? (
                      <SafeImage
                        src={avatar}
                        alt={agentName}
                        className="h-14 w-14 flex-shrink-0 rounded-xl object-cover ring-1 ring-black/[0.06]"
                        fallback={<div className="h-14 w-14 flex-shrink-0 rounded-xl bg-gradient-to-br from-primary to-[#2c0736]" />}
                      />
                    ) : (
                      <div className="flex h-14 w-14 flex-shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-[#2c0736] text-primary-foreground">
                        <Store className="h-6 w-6" />
                      </div>
                    )}
                    <div className="min-w-0">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-primary">{t("agentCardLabel")}</p>
                      <p className="truncate font-display text-base font-semibold leading-tight">{agentName}</p>
                      {brokerage && <p className="truncate text-xs text-muted-foreground">{brokerage}</p>}
                    </div>
                  </div>
                  <div className="space-y-2 px-4 py-3 text-sm">
                    {business.phone && (
                      <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} className="block font-medium hover:text-primary">
                        {business.phone}
                      </a>
                    )}
                    {business.instagramUrl && (
                      <a
                        href={business.instagramUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block text-muted-foreground hover:text-primary"
                      >
                        Instagram
                      </a>
                    )}
                    <p className="text-xs text-muted-foreground">{t("byAppointment")}</p>
                  </div>
                  <div className="flex flex-col gap-2 border-t px-4 py-4">
                    {showingHref && (
                      <a
                        href={showingHref}
                        className="inline-flex items-center justify-center rounded-full bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                      >
                        {t("requestShowing")}
                      </a>
                    )}
                    <Link href="/homes" className="text-center text-sm font-semibold text-primary underline-offset-4 hover:underline">
                      {t("seeAllHomes")}
                    </Link>
                  </div>
                </div>
              )
            })()}
            {business.lat != null && business.lng != null && (
              <div className="overflow-hidden rounded-2xl border shadow-sm">
                <div className="h-64">
                  <BusinessMapLoader
                    lat={business.lat}
                    lng={business.lng}
                    name={business.name}
                  />
                </div>
                {business.address && (
                  <div className="border-t bg-card px-4 py-3 text-xs text-muted-foreground">
                    <MapPin className="mr-1 inline h-3 w-3 text-primary" />
                    {business.address}
                  </div>
                )}
              </div>
            )}
            {!isRealEstate && <BusinessHours hoursJson={business.hoursJson} phone={business.phone} />}
          </aside>}
        </div>
      </section>

      {faqItems.length >= 2 && (
        <section className="mx-auto max-w-3xl px-4 pb-6">
          <FaqSection heading={t("faqHeading", { name: business.name })} items={faqItems} />
          {guideTerm && (
            <p className="mt-3 text-sm">
              <Link href={`/find/${guideTerm.slug}`} className="font-semibold text-primary underline-offset-4 hover:underline">
                {t("guideLink", { title: guideTerm.title[locale] })}
              </Link>
            </p>
          )}
        </section>
      )}

      {/* ─────────────────────────────────────────────────
          CLAIM CTA — demoted below the fold so unclaimed profiles lead with content
         ───────────────────────────────────────────────── */}
      {isUnclaimed && (
        <section className="mx-auto mt-6 max-w-6xl px-4">
          <BusinessClaimCta slug={params.slug} />
        </section>
      )}

      {/* ─────────────────────────────────────────────────
          OWNER CTA — footer link to /partners (all businesses)
         ───────────────────────────────────────────────── */}
      <section className="mx-auto max-w-6xl px-4 pb-10 text-center">
        <Link
          href="/partners"
          className="text-sm text-muted-foreground underline-offset-4 hover:text-primary hover:underline"
        >
          {t("ownerCta")}
        </Link>
      </section>

      {nearbyPlaces.length > 0 && (
        <section className="mx-auto max-w-6xl px-4">
          <NearbyPlaces
            places={nearbyPlaces}
            heading={t("placesNearby")}
            distanceLabels={{
              shortWalk: td("shortWalk"),
              miles: (value: string) => td("milesAway", { miles: value }),
            }}
          />
        </section>
      )}

      {!isThin && relatedBusinesses.length > 0 && business.category && (
        <section className="mx-auto max-w-6xl px-4 pb-10">
          <div className="mt-12 border-t pt-8">
            <h2 className="mb-4 font-display text-xl font-semibold tracking-tight">
              {t("moreInCategory", { category: categoryName ?? business.category.name })}
            </h2>
            <Reveal as="ul" stagger={0.06} className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              {relatedBusinesses.map((rb) => (
                <li key={rb.slug}>
                  <Link href={`/biz/${rb.slug}`} className="group block">
                    <div className="relative overflow-hidden rounded-2xl aspect-[4/3] bg-accent ring-1 ring-black/[0.06] shadow-sm [transition:box-shadow_220ms_ease] group-hover:shadow-md">
                      {rb.photoUrl ? (
                        <SafeImage
                          src={rb.photoUrl}
                          alt={rb.name}
                          className="h-full w-full object-cover [transition:transform_320ms_cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04]"
                          fallback={<div className="h-full w-full bg-gradient-to-br from-muted to-accent" />}
                        />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-accent">
                          <Store className="h-8 w-8 text-muted-foreground/50" />
                        </div>
                      )}
                      {rb.activeDealCount > 0 && (
                        <span className="absolute left-2 top-2 rounded-full bg-gold px-2 py-0.5 text-[10px] font-bold text-gold-foreground shadow">
                          {t("relatedDealCount", { count: rb.activeDealCount })}
                        </span>
                      )}
                    </div>
                    <p className="mt-2 truncate px-0.5 text-sm font-semibold tracking-tight [transition:color_180ms_ease] group-hover:text-primary">
                      {rb.name}
                    </p>
                  </Link>
                </li>
              ))}
            </Reveal>
          </div>
        </section>
      )}
      <FeaturedDeals excludeBusinessId={business.id} />
      <BusinessActionBar
        slug={business.slug}
        businessId={business.id}
        category={business.category?.name}
        phone={business.phone}
        address={isRealEstate ? null : business.address}
        website={business.website}
        hoursJson={isRealEstate ? null : business.hoursJson}
        hasLiveDeal={!isRealEstate && activeDeals.some((d) => !isAlcoholDeal(d.title))}
      />
    </>
  )
}
