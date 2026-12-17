import { Link } from "@/i18n/navigation"
import { ArrowRight } from "lucide-react"
import { getTranslations } from "next-intl/server"
import { SafeImage } from "@/components/safe-image"
import { newsCoverUrl } from "@/lib/news-cover"
import { deriveTopic } from "@/lib/news-topics"
import type { BlogPostCard } from "@/lib/queries"

/**
 * Homepage "Lompoc News" — a magazine front page: one lead story with a big
 * cover, then the next newest as compact rows. Stories come from the news desk
 * plus the "Learning from Lompoc" history pieces (getHomeNewsStories).
 * Server component, no cookies; links carry ?src=home-news for attribution.
 * Hidden entirely with fewer than two stories so the page never shows a gap.
 */

const TZ = "America/Los_Angeles"
const dayKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ })

export async function HomeNewsSection({ stories, locale }: { stories: BlogPostCard[]; locale: string }) {
  if (stories.length < 2) return null
  const t = await getTranslations({ locale, namespace: "home" })
  const es = locale === "es"

  const today = dayKey(new Date())
  const yesterday = dayKey(new Date(Date.now() - 86_400_000))
  const when = (d: Date | null) => {
    if (!d) return ""
    const k = dayKey(new Date(d))
    if (k === today) return t("newsToday")
    if (k === yesterday) return t("newsYesterday")
    return new Date(d).toLocaleDateString(es ? "es-US" : "en-US", { month: "short", day: "numeric", timeZone: TZ })
  }
  const kicker = (s: BlogPostCard) => {
    if (s.category === "local-history") return `📜 ${t("newsHistoryKicker")}`
    const tp = deriveTopic(s.tags, s.titleEn)
    return `${tp.emoji} ${es ? tp.es : tp.en}`
  }
  const href = (s: BlogPostCard) => `/blog/${s.slug}?src=home-news`

  const [lead, ...rest] = stories
  const more = rest.slice(0, 4)

  return (
    <section className="relative overflow-hidden bg-[#1d0423] text-white">
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0"
        style={{
          backgroundImage:
            "radial-gradient(55% 60% at 100% 0%, rgba(101,12,117,0.75) 0%, transparent 70%), radial-gradient(45% 50% at 0% 100%, rgba(11,153,47,0.18) 0%, transparent 70%)",
        }}
      />
      <div className="relative mx-auto max-w-7xl px-4 py-10 sm:py-16">
        <div className="mb-6 flex items-end justify-between gap-4 sm:mb-8">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.14em] text-gold ring-1 ring-white/15">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#0B992F] opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-[#0B992F]" />
              </span>
              {t("newsEyebrow")}
            </p>
            <h2 className="mt-3 font-display text-4xl font-bold tracking-tight sm:text-5xl">{t("newsHeading")}</h2>
            <p className="mt-2 max-w-xl text-sm text-white/70 sm:text-base">{t("newsSubheading")}</p>
          </div>
          <Link
            href="/news?src=home-news"
            className="hidden shrink-0 items-center gap-1.5 rounded-full bg-gold px-5 py-2.5 text-sm font-bold text-[#1d0423] transition-transform hover:scale-[1.03] sm:inline-flex"
          >
            {t("newsSeeAll")} <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
          {/* Lead story */}
          <Link
            href={href(lead)}
            className="group relative flex min-h-[420px] flex-col justify-end overflow-hidden rounded-3xl bg-black shadow-2xl ring-1 ring-white/10 sm:min-h-[460px] lg:col-span-7 lg:min-h-[520px]"
          >
            <SafeImage
              src={newsCoverUrl({ ...lead, title: lead.titleEn })}
              alt={lead.title}
              optWidth={1080}
              className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black via-black/55 to-black/0" />
            <div className="relative p-5 sm:p-8">
              <div className="mb-3 flex flex-wrap items-center gap-2 text-[11px] font-bold uppercase tracking-wider">
                <span className="rounded-full bg-gold px-2.5 py-1 text-[#1d0423]">{t("newsTopStory")}</span>
                <span className="text-white/85">{kicker(lead)}</span>
              </div>
              <h3 className="font-display text-[1.7rem] font-bold leading-[1.1] tracking-tight sm:text-4xl">
                {lead.title}
              </h3>
              {lead.excerpt && (
                <p className="mt-3 line-clamp-2 max-w-2xl text-sm text-white/80 sm:text-base">{lead.excerpt}</p>
              )}
              <div className="mt-4 flex items-center gap-3 text-sm">
                <span className="text-white/60">{when(lead.publishedAt)}</span>
                <span className="inline-flex items-center gap-1 font-semibold text-gold">
                  {t("newsReadStory")} <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
            </div>
          </Link>

          {/* More stories */}
          <ul className="flex flex-col divide-y divide-white/10 lg:col-span-5">
            {more.map((s) => (
              <li key={s.id} className="py-3 first:pt-0 last:pb-0 lg:py-4">
                <Link href={href(s)} className="group flex items-center gap-4">
                  <div className="relative aspect-[4/3] w-28 shrink-0 overflow-hidden rounded-xl bg-white/5 ring-1 ring-white/10 sm:w-36">
                    <SafeImage
                      src={newsCoverUrl({ ...s, title: s.titleEn })}
                      alt=""
                      optWidth={384}
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-[11px] font-bold uppercase tracking-wider text-gold">{kicker(s)}</p>
                    <h3 className="mt-1 line-clamp-3 text-[15px] font-semibold leading-snug text-white group-hover:text-gold sm:text-base">
                      {s.title}
                    </h3>
                    <p className="mt-1 text-xs text-white/50">{when(s.publishedAt)}</p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <Link
          href="/news?src=home-news"
          className="mt-6 flex h-12 w-full items-center justify-center gap-1.5 rounded-full bg-gold text-sm font-bold text-[#1d0423] sm:hidden"
        >
          {t("newsSeeAll")} <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    </section>
  )
}
