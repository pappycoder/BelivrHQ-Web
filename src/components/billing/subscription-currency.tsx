"use client";

import { SubscriptionSelect } from "./subscription-select";
import { formatRecordDate } from "@/lib/record-date";
import { LoadingState } from "@/components/shared/loading-state";
import { useSubscriptionPricing } from "@/hooks/use-subscription-pricing";
export function SubscriptionCurrencySwitcher({
  compact = false,
}: {
  compact?: boolean;
}) {
  const pricing = useSubscriptionPricing();
  return (
    <div className="space-y-1.5 text-sm">
      <label className="inline-flex items-center gap-2">
        Currency
        <SubscriptionSelect
          label="Subscription currency"
          className="min-w-28"
          value={pricing.currency}
          onValueChange={pricing.selectCurrency}
          options={pricing.currencies.map((currency) => ({
            value: currency,
            label: currency,
          }))}
        />
      </label>
      {!compact && (
        <p className="text-sm text-muted-foreground">
          USD base prices. Converted totals are rounded up to a whole currency
          unit. Annual savings apply to the USD base.
        </p>
      )}
      {pricing.currency !== "USD" && (
        <p className="text-sm text-muted-foreground">
          {pricing.isError ? (
            "Conversion unavailable. Try again or select USD. "
          ) : pricing.data?.rateUpdatedAt ? (
            compact ? (
              ""
            ) : (
              `Rate updated ${formatRecordDate(new Date(pricing.data.rateUpdatedAt))}. `
            )
          ) : pricing.isPending ? (
            <LoadingState label="Loading conversion" variant="inline" />
          ) : (
            ""
          )}
          <a
            href="https://www.exchangerate-api.com"
            target="_blank"
            rel="noopener noreferrer"
            className="underline"
          >
            Rates by ExchangeRate-API
          </a>
          {pricing.isError && (
            <button
              type="button"
              className="ml-2 underline"
              onClick={() => void pricing.refetch()}
            >
              Retry
            </button>
          )}
        </p>
      )}
    </div>
  );
}
export function SubscriptionStartingPrice() {
  const pricing = useSubscriptionPricing();
  return (
    <>
      Plans from{" "}
      <SubscriptionPrice pricing={pricing} plan="essentials" cycle="monthly" />{" "}
      / month
    </>
  );
}

/** Price content stays a skeleton while a non-USD quote is being fetched. */
export function SubscriptionPrice({
  pricing,
  plan,
  cycle,
}: {
  pricing: Pick<
    ReturnType<typeof useSubscriptionPricing>,
    "currency" | "isPending" | "isError" | "data" | "price"
  >;
  plan: string;
  cycle: "monthly" | "annual";
}) {
  if (
    pricing.currency !== "USD" &&
    !pricing.data?.plans.some((item) => item.id === plan)
  ) {
    return pricing.isPending && !pricing.isError ? (
      <LoadingState label="Loading price" variant="inline" />
    ) : (
      <>Rate unavailable</>
    );
  }
  return <span className="not-italic">{pricing.price(plan, cycle)}</span>;
}
