import { annualAvailable } from "@/lib/stripe"
import { db } from "@/db/client"
import { Store } from "lucide-react"
import { Link } from "@/i18n/navigation"
import { getTranslations } from "next-intl/server"
import type { Metadata } from "next"
import { BusinessSignupWizard } from "./business-signup-wizard"

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("signupBusiness")
  return {
    title: t("metaTitle"),
    description: t("metaDescription"),
  }
}

export type Category = { id: number; name: string; slug: string }

export default async function BusinessSignupPage({
  searchParams,
}: {
  searchParams: { step?: string; canceled?: string; plan?: string; interval?: string }
}) {
  const t = await getTranslations("signupBusiness")

  const categories = await db.query.categories.findMany({
    orderBy: (c, { asc }) => [asc(c.name)],
    columns: { id: true, name: true, slug: true },
  })

  // step param is 1-indexed for URLs, 0-indexed internally
  const rawStep = parseInt(searchParams.step ?? "1", 10)
  const initialStep = Math.min(Math.max(rawStep - 1, 0), 2)
  const showCanceled = searchParams.canceled === "1"
  // ?plan=plus (or premium) preselects Plus — the realtor road. Everything
  // else lands on Growth, the default membership.
  const initialPlan: "standard" | "premium" | undefined =
    searchParams.plan === "plus" || searchParams.plan === "premium"
      ? "premium"
      : searchParams.plan === "growth" || searchParams.plan === "standard"
        ? "standard"
        : undefined
  // ?interval=year preselects annual billing (2 months free); default monthly.
  const initialInterval = searchParams.interval === "year" ? ("year" as const) : undefined

  return (
    <>
      <div className="flex flex-col items-center gap-3 text-center">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
          <Store className="h-7 w-7" />
        </div>
        <div className="space-y-1">
          <h1 className="font-display text-3xl font-semibold tracking-tight">
            {t("pageTitle")}
          </h1>
          <p className="text-sm text-muted-foreground">
            {t("pageSubtitle")}
          </p>
          {/* The realtor road (?plan=plus): say what they are signing up for before
              step 1 asks for an account, so the ad click never lands on a blank form. */}
          {initialPlan === "premium" && (
            <p
              data-plan="plus"
              className="mx-auto mt-2 max-w-md rounded-2xl border border-gold/50 bg-gold/[0.12] px-4 py-2.5 text-xs font-medium leading-relaxed text-foreground"
            >
              {t("plusRoadNote")}
            </p>
          )}
          {/* Duplicate guard: most Lompoc businesses are already listed — an
              owner who signs up fresh here would create a second page. */}
          <p className="text-xs text-muted-foreground">
            {t("alreadyListed")}{" "}
            <Link href="/businesses" className="font-medium text-primary hover:underline">
              {t("alreadyListedCta")} →
            </Link>
          </p>
        </div>
      </div>

      <div className="mt-8">
        <BusinessSignupWizard
          categories={categories}
          initialStep={initialStep}
          initialPlan={initialPlan}
          initialInterval={initialInterval}
          annualAvailable={annualAvailable()}
          showCanceled={showCanceled}
        />
      </div>
    </>
  )
}
