"use client";

import * as React from "react";
import { ProgressiveSection } from "@/components/shared/progressive-section";
import { ErrorState } from "@/components/shared/error-state";

import { SubscriptionSelect } from "./subscription-select";
import { PaymentStateCard } from "./payment-state-card";

import { collectionLabel } from "@/lib/collection-label";

import Link from "next/link";
import { Check, ShieldCheck } from "lucide-react";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { LoadingState } from "@/components/shared/loading-state";
import { Button } from "@/components/ui/button";
import { launchPlans } from "@/components/marketing/plans";
import { subscriptionMoney } from "@/hooks/use-subscription-pricing";
import { paymentOutcome } from "@/lib/payment-confirmation";
import { cn } from "@/lib/utils";
import type {
  BillingCycle,
  BillingQuote,
  BillingStatus,
  SubscriptionPlan,
} from "@/types/billing";

type Plan = Exclude<SubscriptionPlan, "enterprise">;
interface Props {
  autoRenewConsent: boolean;
  onAutoRenewConsent: (value: boolean) => void;
  data: BillingStatus;
  plan: Plan;
  cycle: BillingCycle;
  currency: string;
  currencies: string[];
  onPlan: (plan: Plan) => void;
  onCycle: (cycle: BillingCycle) => void;
  onCurrency: (currency: string) => void;
  quote?: BillingQuote;
  quoteError?: string;
  quoteFetching: boolean;
  onQuoteRetry: () => void;
  reference: string;
  missingReference?: boolean;
  outcome: ReturnType<typeof paymentOutcome>;
  verificationError: boolean;
  verificationBusy: boolean;
  message: string;
  checkoutBusy: boolean;
  checkoutDisabled: boolean;
  closing: boolean;
  onCheckout: () => void;
  onCheck: () => void;
  onClose: () => void;
}

/** Registration presentation only; the subscription page owns payment state. */
export function RegistrationCheckout(props: Props) {
  const { data, plan, cycle, currency, quote, reference, outcome } = props;
  const pending = data.latestPayment;
  const [section, setSection] = React.useState(2);
  const reviewing =
    outcome === "review" || outcome === "revoked" || data.accessReview;
  const busy = props.checkoutBusy || props.closing;
  const total = pending
    ? { amount: pending.amount, currency: pending.currency }
    : quote;
  const selected = launchPlans.find(
    (item) => item.id === (pending?.plan || plan),
  );
  return (
    <AuthFormWrapper
      heading="Activate your workspace"
      subtitle="Verify your card to complete setup."
    >
      <div className="space-y-5" data-registration-checkout>
        <p className="text-xs text-muted-foreground">
          Step 5 of 5 · Verify card
        </p>

        {(reference || props.missingReference) && (
          <PaymentStateCard
            outcome={props.missingReference && !reference ? "missing" : outcome}
            reference={reference}
            amount={pending?.amount}
            currency={pending?.currency}
            plan={pending?.plan}
            connectionError={props.verificationError}
          />
        )}
        {reviewing && !reference && (
          <p
            role="alert"
            className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm leading-relaxed"
          >
            Your payment needs a BelivrHQ review. Please{" "}
            <Link
              href="/help/contact-support"
              className="font-medium text-primary underline"
            >
              contact support
            </Link>{" "}
            before making another payment.
          </p>
        )}
        {props.message && (
          <p
            role="status"
            className="rounded-xl border bg-card/60 p-3 text-sm leading-relaxed text-muted-foreground"
          >
            {props.message}
          </p>
        )}

        <ProgressiveSection
          step={1}
          title="Your plan"
          summary={selected?.name}
          open={section === 0}
          completed={section > 0}
          disabled={busy}
          onOpen={() => setSection(0)}
        >
          <fieldset disabled={busy} className="space-y-2">
            <legend className="sr-only">Choose your plan</legend>
            {launchPlans
              .filter((item) => item.id !== "enterprise")
              .map((item) => {
                const limits = data.catalog?.find(
                  (entry) => entry.id === item.id,
                )?.limits;
                return (
                  <label
                    key={item.id}
                    className={cn(
                      "flex cursor-pointer items-center gap-3 rounded-xl border bg-card/40 px-4 py-3 transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring",
                      plan === item.id
                        ? "border-primary bg-primary/5"
                        : "border-input hover:border-primary/40",
                    )}
                  >
                    <input
                      type="radio"
                      name="registration-plan"
                      value={item.id}
                      checked={plan === item.id}
                      onChange={() => {
                        props.onPlan(item.id as Plan);
                        setSection(1);
                      }}
                      className="sr-only"
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {item.name}
                      </span>
                      <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
                        {limits
                          ? `${limits.members === -1 ? "Unlimited members" : `${limits.members.toLocaleString()} ${collectionLabel(limits.members, "members")}`} · ${limits.locations === -1 ? "Unlimited locations" : `${limits.locations} locations`} · ${limits.staff === -1 ? "Unlimited staff" : `${limits.staff} staff`}`
                          : item.capacity}
                      </span>
                    </span>
                    <span
                      aria-hidden
                      className={cn(
                        "flex size-5 shrink-0 items-center justify-center rounded-full border",
                        plan === item.id
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-input",
                      )}
                    >
                      {plan === item.id && <Check className="size-3.5" />}
                    </span>
                  </label>
                );
              })}
          </fieldset>
        </ProgressiveSection>

        <ProgressiveSection
          step={2}
          title="Billing options"
          summary={`${cycle === "annual" ? "Yearly" : "Monthly"} · ${currency}`}
          open={section === 1}
          completed={section > 1}
          disabled={busy}
          onOpen={() => setSection(1)}
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <label className="space-y-1.5 text-sm font-medium">
              Billing period
              <SubscriptionSelect
                label="Billing period"
                className="h-12 w-full"
                value={cycle}
                disabled={busy}
                onValueChange={(value) => props.onCycle(value as BillingCycle)}
                options={[
                  { value: "monthly", label: "Monthly" },
                  { value: "annual", label: "Yearly · save 5%" },
                ]}
              />
            </label>
            <label className="space-y-1.5 text-sm font-medium">
              Payment currency
              <SubscriptionSelect
                label="Payment currency"
                className="h-12 w-full"
                value={currency}
                disabled={!!pending || busy}
                onValueChange={props.onCurrency}
                options={(pending ? [pending.currency] : props.currencies).map(
                  (value) => ({ value, label: value }),
                )}
              />
            </label>
          </div>

          <Button
            type="button"
            className="w-full"
            onClick={() => setSection(2)}
          >
            Review payment
          </Button>
        </ProgressiveSection>

        <ProgressiveSection
          step={3}
          title="Verify your card"
          summary={selected?.name}
          open={section === 2}
          disabled={busy}
          onOpen={() => setSection(2)}
        >
          <section aria-label="Payment review" className="space-y-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-semibold">
                  {pending ? "Your pending payment" : "Your subscription"}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  {selected?.name} ·{" "}
                  {(pending?.cycle || cycle) === "annual"
                    ? "Yearly"
                    : "Monthly"}
                </p>
              </div>
              <div className="w-full min-w-0 text-left sm:w-auto sm:text-right">
                {total && (pending || !props.quoteError) ? (
                  <>
                    <p className="font-display text-2xl font-semibold tracking-tight">
                      {subscriptionMoney(total.amount, total.currency)}
                    </p>
                    <p className="text-sm text-muted-foreground">due today</p>
                  </>
                ) : !props.currencies.length || !data.gateways.length ? (
                  <p role="status" className="text-sm text-muted-foreground">
                    Checkout is being configured. Contact BelivrHQ.
                  </p>
                ) : props.quoteError ? (
                  <ErrorState
                    title="Unable to calculate your payment"
                    description={props.quoteError}
                    onRetry={props.onQuoteRetry}
                    retrying={props.quoteFetching}
                    className="px-4 py-5 sm:py-6"
                  />
                ) : (
                  <LoadingState
                    label="Calculating your payment"
                    variant="inline"
                  />
                )}
              </div>
            </div>
            {pending && (pending.plan !== plan || pending.cycle !== cycle) && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                This pending payment keeps its original plan, period and amount.
                Close checkout below to pay for a different selection.
              </p>
            )}
            {quote && !pending && !props.quoteError && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                Price locked until{" "}
                {new Date(quote.expiresAt).toLocaleTimeString("en-NG", {
                  timeZone: "Africa/Lagos",
                })}
                .
                {quote.currency !== "USD" && (
                  <>
                    {" "}
                    <a
                      href="https://www.exchangerate-api.com"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline"
                    >
                      Rates by ExchangeRate-API
                    </a>
                    . Converted total rounded up.
                  </>
                )}
              </p>
            )}
            <p className="flex gap-2 text-sm text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
              We save a payment token, never your card number or CVV.
            </p>
          </section>

          <section
            className="space-y-3 border-t border-line pt-4"
            aria-label="Automatic renewal authorization"
          >
            {quote?.recurring?.trial ? (
              <>
                <h2 className="font-semibold">
                  Your first Essentials month is free
                </h2>
                <p className="text-sm">
                  Today: {subscriptionMoney(quote.amount, quote.currency)} for
                  card verification, refunded in full. Bank processing may take
                  time. After one free month:{" "}
                  {subscriptionMoney(
                    quote.recurring.renewalAmount,
                    quote.currency,
                  )}{" "}
                  per {cycle === "annual" ? "year" : "month"}.
                </p>
              </>
            ) : (
              <p className="text-sm">
                Pay{" "}
                {total
                  ? subscriptionMoney(total.amount, total.currency)
                  : "the displayed amount"}{" "}
                today. Your verified card will then be charged{" "}
                {quote?.recurring
                  ? subscriptionMoney(
                      quote.recurring.renewalAmount,
                      quote.currency,
                    )
                  : "the displayed renewal amount"}{" "}
                per {cycle === "annual" ? "year" : "month"} until you cancel.
              </p>
            )}
            {data.automaticChargingEnabled === false && (
              <p className="rounded-xl border border-primary/20 bg-primary/5 p-3 text-sm">
                Automatic charges are paused. Renew manually until they are
                enabled. You can cancel authorization from Billing.
              </p>
            )}
            <label className="flex items-start gap-3 text-sm">
              <input
                type="checkbox"
                className="mt-1 size-4"
                checked={props.autoRenewConsent}
                onChange={(event) =>
                  props.onAutoRenewConsent(event.target.checked)
                }
                disabled={!!pending}
              />
              <span>
                I authorize the displayed payment and future automatic renewals.
                I can cancel automatic renewal from my church billing dashboard.
              </span>
            </label>
            {data.automaticRenewalAvailable === false && (
              <p role="alert" className="text-sm">
                Automatic card billing is not yet enabled. Contact BelivrHQ to
                complete registration.
              </p>
            )}
          </section>
          <div className="space-y-3">
            <Button
              type="button"
              className="h-12 w-full rounded-xl"
              onClick={props.onCheckout}
              disabled={
                !props.autoRenewConsent ||
                data.automaticRenewalAvailable === false ||
                props.checkoutDisabled ||
                !!reviewing ||
                busy ||
                (props.quoteFetching && !pending)
              }
            >
              {props.checkoutBusy
                ? "Opening secure checkout…"
                : pending
                  ? "Resume secure checkout"
                  : quote?.recurring?.trial
                    ? "Verify card & start free month"
                    : "Verify card & pay"}
            </Button>
            <p className="text-center text-sm leading-relaxed text-muted-foreground">
              Flutterwave opens securely in a separate window.
            </p>
            {reference && (
              <Button
                type="button"
                variant="outline"
                className="h-10 w-full rounded-xl"
                disabled={props.verificationBusy || busy}
                onClick={props.onCheck}
              >
                Check my payment
              </Button>
            )}
            {pending && (
              <div className="space-y-2">
                <button
                  type="button"
                  className="w-full text-center text-sm font-medium text-primary underline-offset-4 hover:underline disabled:opacity-50"
                  onClick={props.onClose}
                  disabled={busy}
                >
                  Close checkout and change plan
                </button>
                <p className="text-center text-sm leading-relaxed text-muted-foreground">
                  Closing does not refund a payment already sent. Late payments
                  go to BelivrHQ for review.
                </p>
              </div>
            )}
          </div>
          <details className="text-sm leading-relaxed text-muted-foreground">
            <summary className="cursor-pointer">
              Payment and refund terms
            </summary>
            <p className="pt-2">
              Before paying, review the exact amount, currency and period. The
              Terms of Service include cancellation and refund rules, a customer
              indemnity and liability limits, subject to mandatory legal rights.
              Automatic renewal can be cancelled from Settings → Billing. Your
              current access continues until its paid or free period ends.
            </p>
          </details>
        </ProgressiveSection>
      </div>
    </AuthFormWrapper>
  );
}
