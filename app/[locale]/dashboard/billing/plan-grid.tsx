"use client"

import { useState } from "react"
import { useTranslations } from "next-intl"
import { Check } from "lucide-react"
import type { BillingInterval, TierKey } from "@/lib/stripe"
import BillingActions from "./billing-actions"

export type PlanCard = {
  key: TierKey
  name: string
  price: number
  yearPrice: number
  features: readonly string[]
}

type Props = {
  plans: PlanCard[]
  currentTier: TierKey
  /** A subscriptions row exists (any status). */
  hasSub: boolean
  /** Tier on the subscriptions row (not the effective/comped tier). */
  subTier: TierKey | null
  /** Live cadence of the paying subscription, when Stripe told us. */
  currentInterval: BillingInterval | null
  /** Paid tier by courtesy override, no subscription row. */
  compedNoSub: boolean
  monthsFree: number
  /** Yearly prices exist in Stripe; false hides the Annual option entirely. */
  annualAvailable: boolean
}

/**
 * Plan grid with a Monthly / Annual toggle. Pure client state — the server
 * page decides who the member is; this only decides which price they see.
 */
export default function PlanGrid({
  plans,
  currentTier,
  hasSub,
  subTier,
  currentInterval,
  compedNoSub,
  monthsFree,
  annualAvailable,
}: Props) {
  const t = useTranslations("dashboardBilling")
  const [interval, setCadence] = useState<BillingInterval>(currentInterval === "year" ? "year" : "month")
  const annual = annualAvailable && interval === "year"
  const payingMonthly = annualAvailable && hasSub && subTier !== null && subTier !== "free" && currentInterval === "month"

  return (
    <div className="space-y-5">
      {/* Monthly / Annual toggle */}
      {annualAvailable && (
      <div className="flex flex-col items-center gap-2">
        <div role="group" aria-label={t("billingCadence")} className="inline-flex rounded-full border bg-card p-1 shadow-sm">
          {(["month", "year"] as const).map((i) => (
            <button
              key={i}
              type="button"
              aria-pressed={interval === i}
              onClick={() => setCadence(i)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                interval === i ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i === "month" ? t("monthly") : t("annual")}
              {i === "year" && (
                <span
                  className={`ml-2 rounded-full px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                    interval === i ? "bg-primary-foreground/20" : "bg-success/15 text-success"
                  }`}
                >
                  {t("monthsFree", { count: monthsFree })}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {plans.map((tier) => {
          const key = tier.key
          const paid = key !== "free"
          const price = annual ? tier.yearPrice : tier.price
          const isCurrent = currentTier === key
          return (
            <div
              key={key}
              className={`relative flex flex-col rounded-3xl border bg-card p-6 shadow-sm transition ${
                isCurrent ? "border-primary ring-1 ring-primary/30" : ""
              }`}
            >
              {key === "standard" && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full border border-primary/30 bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                  {t("mostPopular")}
                </div>
              )}
              <div className="flex-1">
                <div className="font-display text-lg font-semibold">{tier.name}</div>
                <div className="mt-1">
                  {!paid ? (
                    <span className="font-display text-3xl font-bold">Free</span>
                  ) : (
                    <>
                      <span className="font-display text-3xl font-bold">${price.toFixed(2)}</span>
                      <span className="text-sm text-muted-foreground">{annual ? t("perYear") : "/mo"}</span>
                    </>
                  )}
                </div>
                {paid && (
                  <p className={`mt-1.5 text-xs font-semibold ${annual ? "text-success" : "text-primary"}`}>
                    {annual
                      ? t("annualNote", { monthly: (tier.yearPrice / 12).toFixed(2) })
                      : t("trial", { price: tier.price.toFixed(2) })}
                  </p>
                )}
                <ul className="mt-4 space-y-2">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2 text-sm">
                      <Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      {f}
                    </li>
                  ))}
                </ul>
              </div>
              <div className="mt-6 space-y-2">
                {isCurrent ? (
                  compedNoSub && paid ? (
                    // Their plan is a courtesy override — one button to make it
                    // permanent by adding a card. Checkout carries no trial.
                    <BillingActions
                      hasSubscription={false}
                      mode="subscribe"
                      tier={key}
                      interval={interval}
                      label={t("keepPlan", { name: tier.name })}
                    />
                  ) : (
                    <>
                      <div className="w-full rounded-xl bg-primary/10 py-2 text-center text-sm font-medium text-primary">
                        {t("currentPlanLabel")}
                      </div>
                      {paid && payingMonthly && subTier === key && (
                        <BillingActions
                          hasSubscription
                          mode="subscribe"
                          tier={key}
                          interval="year"
                          variant="secondary"
                          label={t("switchToAnnual", { count: monthsFree })}
                        />
                      )}
                    </>
                  )
                ) : !paid ? (
                  // Reached only when the effective tier is paid (the current-plan
                  // branch handles free). A downgrade must go through Stripe's
                  // cancel flow, so route to the billing portal instead of firing a
                  // subscribe(free) checkout. Comps have no sub to manage.
                  hasSub ? <BillingActions hasSubscription mode="manage" /> : null
                ) : (
                  <BillingActions
                    hasSubscription={hasSub}
                    mode="subscribe"
                    tier={key}
                    interval={interval}
                    label={
                      hasSub && subTier && subTier !== "free"
                        ? t("switchTo", { name: tier.name })
                        : key === "premium"
                          ? t("getPlus")
                          : t("getStarted")
                    }
                  />
                )}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
