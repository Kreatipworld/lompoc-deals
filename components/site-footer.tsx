import { Link } from "@/i18n/navigation"
import { BrandLogo } from "@/components/brand-logo"
import { LocaleSwitcher } from "@/components/locale-switcher"
import { SubscribeForm } from "@/components/subscribe-form"
import { ReportBug } from "@/components/report-bug"
import { getTranslations } from "next-intl/server"

export async function SiteFooter() {
  const t = await getTranslations("footer")
  const year = new Date().getFullYear()

  return (
    <footer className="mt-16 border-t bg-secondary/40">
      <div className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-5">
          <div className="space-y-3">
            <Link href="/" className="flex items-center" aria-label="Lompoc Locals">
              <BrandLogo className="h-9 w-auto" />
            </Link>
            <p className="text-sm text-muted-foreground">{t("tagline")}</p>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-tight">
              {t("browse")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/" className="hover:text-foreground">
                  {t("latestDeals")}
                </Link>
              </li>
              <li>
                <Link href="/businesses" className="hover:text-foreground">
                  {t("businessDirectory")}
                </Link>
              </li>
              <li>
                <Link href="/map" className="hover:text-foreground">
                  {t("mapView")}
                </Link>
              </li>
              <li>
                <Link href="/events" className="hover:text-foreground">
                  {t("lompocEvents")}
                </Link>
              </li>
              <li>
                <Link href="/things-to-do" className="hover:text-foreground">
                  {t("thingsToDo")}
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-foreground">
                  {t("search")}
                </Link>
              </li>
              <li>
                <Link href="/blog" className="hover:text-foreground">
                  {t("blog")}
                </Link>
              </li>
              <li>
                <Link href="/members" className="hover:text-foreground">
                  {t("officialPartners")}
                </Link>
              </li>
              <li>
                <Link
                  href="/category/food-drink"
                  className="hover:text-foreground"
                >
                  {t("foodDrink")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-tight">
              {t("forBusinesses")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/partners" className="hover:text-foreground">
                  {t("whyList")}
                </Link>
              </li>
              <li>
                <Link href="/signup" className="hover:text-foreground">
                  {t("listYourBusiness")}
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-foreground">
                  {t("signIn")}
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/profile"
                  className="hover:text-foreground"
                >
                  {t("dashboard")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-tight">
              {t("forLocals")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/locals" className="hover:text-foreground">
                  {t("whyJoin")}
                </Link>
              </li>
              <li>
                <Link href="/signup/user" className="hover:text-foreground">
                  {t("joinFree")}
                </Link>
              </li>
              <li>
                <Link href="/subscribe" className="hover:text-foreground">
                  {t("weeklyDigest")}
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3">
            <h3 className="font-display text-sm font-semibold tracking-tight">
              {t("legal")}
            </h3>
            <ul className="space-y-2 text-sm text-muted-foreground">
              <li>
                <Link href="/privacy" className="hover:text-foreground">
                  {t("privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/terms" className="hover:text-foreground">
                  {t("termsOfService")}
                </Link>
              </li>
              <li>
                <Link href="/blog/our-mission-and-story" className="hover:text-foreground">
                  {t("about")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-foreground">
                  {t("contact")}
                </Link>
              </li>
              <li>
                <ReportBug source="footer" variant="link" />
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t pt-8 sm:flex-row sm:items-center sm:justify-between sm:gap-8">
          <div className="space-y-1">
            <h3 className="font-display text-sm font-semibold tracking-tight">
              {t("stayInTouch")}
            </h3>
            <p className="text-sm text-muted-foreground">
              {t("newsletterIntro")}
            </p>
          </div>
          <div className="w-full sm:max-w-sm">
            <SubscribeForm />
          </div>
        </div>

        <div className="mt-10 flex flex-col items-center justify-between gap-2 border-t pt-6 text-xs text-muted-foreground sm:flex-row">
          <p>{t("copyright", { year })}</p>
          <LocaleSwitcher />
          <p>{t("madeWith")}</p>
        </div>
      </div>
    </footer>
  )
}
