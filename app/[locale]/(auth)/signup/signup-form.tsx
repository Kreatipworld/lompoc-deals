"use client"

import { useFormState, useFormStatus } from "react-dom"
import { Link } from "@/i18n/navigation"
import { Mail, Lock, Heart, Store, Crown } from "lucide-react"
import { signupAction, type FormState } from "@/lib/auth-actions"

/**
 * The button says what happens, and names the business when we know it: someone arriving from an
 * outreach email is deciding whether to claim *their shop*, not whether to create an account.
 * "Claim J's Glass Co" is the same action described from their side of the screen.
 */
function SubmitButton({ label, pendingLabel }: { label: string; pendingLabel: string }) {
  const { pending } = useFormStatus()
  return (
    <button
      type="submit"
      disabled={pending}
      className="inline-flex h-11 w-full items-center justify-center rounded-full bg-primary px-4 text-sm font-medium text-primary-foreground shadow-sm transition-[transform,background-color,opacity] duration-150 hover:bg-primary/90 active:scale-[0.97] disabled:pointer-events-none disabled:opacity-50"
    >
      <span className="truncate">{pending ? pendingLabel : label}</span>
    </button>
  )
}

export function SignupForm({
  claimSlug,
  defaultPlan,
  defaultInterval,
  defaultEmail,
  showCanceled,
  submitLabel,
  submitPendingLabel,
}: {
  claimSlug?: string | null
  defaultPlan?: string | null
  /** ?interval=year sends a paid-plan signup to the annual price (2 months free). */
  defaultInterval?: string | null
  /** Invite links pre-associate the owner's email — they only pick a password. */
  defaultEmail?: string | null
  showCanceled?: boolean
  submitLabel?: string
  submitPendingLabel?: string
} = {}) {
  const [state, action] = useFormState<FormState, FormData>(
    signupAction,
    undefined
  )

  const isPremiumDefault = defaultPlan === "premium"
  // ?plan=standard is the "master Growth link": business role preselected and
  // signup flows password → Stripe card in one motion (server gates by role).
  const isGrowthDefault = defaultPlan === "standard"

  return (
    <form action={action} className="space-y-5">
      {claimSlug && <input type="hidden" name="claimSlug" value={claimSlug} />}
      {/* A signup link that names a paid plan (claim invite OR the master Growth
          link) sends the new owner straight from password to the Stripe card
          form. The server only honors it for business-role signups. */}
      {(defaultPlan === "standard" || defaultPlan === "premium") && (
        <input type="hidden" name="checkoutPlan" value={defaultPlan} />
      )}
      {defaultInterval === "year" && <input type="hidden" name="checkoutInterval" value="year" />}

      {showCanceled && (
        <p className="rounded-lg bg-amber-50 border border-amber-200 px-3 py-2 text-sm text-amber-800">
          Payment was cancelled. You can try again or sign up with a free account.
        </p>
      )}

      {/* Role toggle — hidden when claiming (claim forces business role) */}
      {!claimSlug && (
        <div className="grid grid-cols-3 gap-2">
          <label className="cursor-pointer">
            <input
              type="radio"
              name="role"
              value="local"
              defaultChecked={!isPremiumDefault && !isGrowthDefault}
              className="peer sr-only"
            />
            <div className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-background p-3 transition hover:border-primary/40 peer-checked:border-primary peer-checked:bg-primary/5">
              <Heart className="h-5 w-5 text-primary" />
              <div className="text-xs font-semibold">I&apos;m a local</div>
              <div className="text-[10px] text-muted-foreground text-center">
                Save favorites
              </div>
            </div>
          </label>
          <label className="cursor-pointer">
            <input
              type="radio"
              name="role"
              value="business"
              defaultChecked={isGrowthDefault}
              className="peer sr-only"
            />
            <div className="flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-background p-3 transition hover:border-primary/40 peer-checked:border-primary peer-checked:bg-primary/5">
              <Store className="h-5 w-5 text-primary" />
              <div className="text-xs font-semibold">I own a business</div>
              <div className="text-[10px] text-muted-foreground text-center">
                Post your deals
              </div>
            </div>
          </label>
          <label className="cursor-pointer">
            <input
              type="radio"
              name="role"
              value="premium"
              defaultChecked={isPremiumDefault}
              className="peer sr-only"
            />
            <div className="relative flex flex-col items-center gap-1.5 rounded-2xl border-2 border-border bg-background p-3 transition hover:border-gold/60 peer-checked:border-gold peer-checked:bg-gold/10">
              <Crown className="h-5 w-5 text-gold" />
              <div className="text-xs font-semibold">Go Plus</div>
              <div className="text-[10px] text-muted-foreground text-center">
                $99.99/mo
              </div>
            </div>
          </label>
        </div>
      )}
      {claimSlug && (
        <input type="hidden" name="role" value="business" />
      )}

      <div className="space-y-2">
        <label htmlFor="email" className="text-sm font-medium text-foreground">
          Email
        </label>
        <div className="relative">
          <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            defaultValue={defaultEmail ?? undefined}
            placeholder="you@example.com"
            className="h-11 w-full rounded-full border border-input bg-background pl-10 pr-4 text-sm outline-none ring-primary/20 transition focus:border-primary focus:ring-4"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label htmlFor="password" className="text-sm font-medium text-foreground">
          Password
        </label>
        <div className="relative">
          <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={6}
            required
            placeholder="At least 6 characters"
            className="h-11 w-full rounded-full border border-input bg-background pl-10 pr-4 text-sm outline-none ring-primary/20 transition focus:border-primary focus:ring-4"
          />
        </div>
      </div>

      {state?.error && (
        <p className="form-message-enter rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      )}

      <SubmitButton
        label={submitLabel ?? "Create account"}
        pendingLabel={submitPendingLabel ?? "Creating account…"}
      />

      <p className="text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-primary hover:underline">
          Sign in
        </Link>
      </p>
    </form>
  )
}
