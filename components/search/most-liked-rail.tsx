import { Building2 } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { SafeImage } from "@/components/safe-image"
import { LikeButton } from "@/components/like-button"
import { Reveal } from "@/components/motion/reveal"

export type MostLikedCard = {
  id: number
  name: string
  slug: string
  photoUrl: string | null
  logoUrl: string | null
  category: string
  likesLabel: string
}

/**
 * "Most liked this week" — a sideways rail of the places neighbors tapped the
 * heart on. Renders nothing with fewer than three: a rail of one or two reads
 * as a gap, and member surfaces never showcase gaps.
 */
export function MostLikedRail({ title, subtitle, cards }: { title: string; subtitle: string; cards: MostLikedCard[] }) {
  if (cards.length < 3) return null
  return (
    <section className="border-t py-8 sm:py-14" data-section="most-liked">
      <div className="mx-auto max-w-7xl px-4">
        <div className="mb-5 sm:mb-7">
          <h2 className="font-display text-3xl font-bold tracking-tight">{title}</h2>
          <p className="mt-1 text-muted-foreground">{subtitle}</p>
        </div>
        <Reveal
          as="ul"
          stagger={0.06}
          className="scrollbar-none -mx-4 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:gap-5"
        >
          {cards.map((b) => {
            const src = b.photoUrl ?? b.logoUrl
            const blank = (
              <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-muted to-accent text-muted-foreground">
                <Building2 className="h-8 w-8" aria-hidden />
              </div>
            )
            return (
              <li key={b.id} className="group relative w-[62%] flex-shrink-0 snap-start sm:w-56 lg:w-60">
                <Link href={`/biz/${b.slug}`} className="block [transition:transform_120ms_cubic-bezier(0.23,1,0.32,1)] active:scale-[0.98]">
                  <div className="relative aspect-[4/3] overflow-hidden rounded-2xl bg-accent shadow-sm ring-1 ring-black/[0.06] [transition:box-shadow_220ms_ease] group-hover:shadow-md">
                    {src ? (
                      <SafeImage
                        src={src}
                        alt={b.name}
                        optWidth={640}
                        className={`h-full w-full [transition:transform_320ms_cubic-bezier(0.23,1,0.32,1)] group-hover:scale-[1.04] ${b.photoUrl ? "object-cover" : "object-contain p-6"}`}
                        fallback={blank}
                      />
                    ) : (
                      blank
                    )}
                  </div>
                  <p className="mt-2.5 truncate px-0.5 text-sm font-semibold tracking-tight [transition:color_180ms_ease] group-hover:text-primary">{b.name}</p>
                  <p className="truncate px-0.5 text-xs text-muted-foreground">
                    {b.category ? `${b.category} · ` : ""}
                    {b.likesLabel}
                  </p>
                </Link>
                {/* Outside the link on purpose: a button never nests inside an anchor. */}
                <LikeButton type="business" id={b.id} variant="overlay" className="absolute right-2 top-2" />
              </li>
            )
          })}
        </Reveal>
      </div>
    </section>
  )
}
