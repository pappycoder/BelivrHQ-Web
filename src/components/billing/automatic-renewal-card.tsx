"use client";

import * as React from "react";
import Link from "next/link";
import { CreditCard, Wifi } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BillingStatus } from "@/types/billing";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { subscriptionMoney } from "@/hooks/use-subscription-pricing";
import { formatRecordDate } from "@/lib/record-date";

export function AutomaticRenewalCard({
  data,
  canPay,
}: {
  data: BillingStatus;
  canPay: boolean;
}) {
  const client = useQueryClient();
  const [confirm, setConfirm] = React.useState(false);
  const cancel = useMutation({
    mutationFn: () => api.post<BillingStatus>("/billing/renewal/cancel", {}),
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ["platform-subscription"] });
      void client.invalidateQueries({ queryKey: ["church-usage"] });
      setConfirm(false);
    },
  });
  const renewal = data.renewal;
  const enabled = renewal?.enabled ?? false;
  const paused = enabled && data.automaticChargingEnabled === false;
  const trial =
    renewal?.trialEndsAt && new Date(renewal.trialEndsAt) > new Date();

  return (
    <section
      className="paper-card rounded-2xl p-5 sm:p-6"
      aria-label="Payment method"
    >
      <h2 className="font-display text-lg font-semibold">Payment method</h2>
      <div className="mt-5 grid items-start gap-6 lg:grid-cols-[minmax(0,360px)_minmax(0,1fr)] lg:gap-8">
        {renewal ? (
          <div
            className="relative isolate flex aspect-[1.586] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-2xl border border-white/15 bg-slate-950 p-6 text-white shadow-lg sm:p-7"
            aria-label={`${renewal.card.brand} ending in ${renewal.card.last4}`}
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-24 -z-10 size-72 rounded-full border border-white/10 bg-white/5"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-32 -right-24 -z-10 size-80 rounded-full border border-white/10 bg-white/5"
            />
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm font-semibold tracking-wide">
                BelivrHQ
              </span>
              <Wifi
                aria-hidden="true"
                className="size-5 rotate-90 text-white/70"
              />
            </div>
            <div className="space-y-4">
              <p
                className="whitespace-nowrap font-mono text-sm tracking-[0.08em] sm:text-lg"
                aria-label={`Card number ending in ${renewal.card.last4}`}
              >
                <span aria-hidden="true">•••• •••• •••• </span>
                {renewal.card.last4}
              </p>
              <div className="flex items-end justify-between gap-4">
                <div>
                  <p className="text-[10px] font-medium uppercase tracking-widest text-white/60">
                    Expires
                  </p>
                  <p className="mt-1 font-mono text-sm">
                    {renewal.card.expiry}
                  </p>
                </div>
                <span className="text-base font-semibold uppercase tracking-wider">
                  {renewal.card.brand}
                </span>
              </div>
            </div>
          </div>
        ) : (
          <div className="flex aspect-[1.586] w-full max-w-[360px] flex-col items-center justify-center gap-3 rounded-2xl border border-dashed border-line bg-muted/30 text-ink-soft">
            <CreditCard aria-hidden="true" className="size-8" />
            <p className="text-sm">No saved card</p>
          </div>
        )}

        <div className="min-w-0 space-y-4">
          <div className="flex min-h-11 items-center justify-between gap-4">
            <div>
              <label
                htmlFor="automatic-renewal"
                className="text-sm font-semibold"
              >
                Automatic renewal
              </label>
              <p className="mt-1 text-xs text-ink-soft">
                {enabled ? "On" : "Off"}
                {paused ? " · Payments paused" : ""}
              </p>
            </div>
            <Switch
              id="automatic-renewal"
              checked={enabled}
              disabled={!canPay || cancel.isPending}
              onCheckedChange={() => {
                cancel.reset();
                setConfirm(true);
              }}
              aria-describedby="renewal-summary"
            />
          </div>
          <p
            id="renewal-summary"
            className="text-sm leading-relaxed text-ink-soft"
          >
            {renewal && enabled ? (
              <>
                {subscriptionMoney(renewal.amount, renewal.currency)} due{" "}
                {formatRecordDate(new Date(renewal.nextChargeAt))}.
              </>
            ) : renewal ? (
              <>
                Access until{" "}
                {data.subscription?.paid_until
                  ? formatRecordDate(new Date(data.subscription.paid_until))
                  : "the end of your current period"}
                .
              </>
            ) : (
              "Set up your card at secure checkout."
            )}
          </p>
          {paused && (
            <p className="text-xs text-ink-soft">
              Renew manually while automatic payments are paused.
            </p>
          )}
          {trial && renewal?.trialEndsAt && (
            <p className="text-xs text-ink-soft">
              Free trial ends {formatRecordDate(new Date(renewal.trialEndsAt))}.
            </p>
          )}
          {renewal?.trialStartedAt && (
            <div className="border-t border-line pt-4 text-xs text-ink-soft">
              <span>
                {subscriptionMoney(
                  renewal.verificationAmount,
                  renewal.verificationCurrency || renewal.currency,
                )}{" "}
                verification ·{" "}
              </span>
              {renewal.refundState === "completed" ? (
                "Refund completed"
              ) : ["pending", "submitted"].includes(renewal.refundState) ? (
                "Refund processing"
              ) : renewal.refundState === "review" ? (
                <Link
                  href="/help/contact-support"
                  className="font-medium text-primary underline underline-offset-4"
                >
                  Refund needs review
                </Link>
              ) : (
                "Refund being prepared"
              )}
            </div>
          )}
          {renewal && !["active", "cancelled"].includes(renewal.state) && (
            <p
              role="status"
              className="text-xs text-amber-700 dark:text-amber-300"
            >
              Payment {renewal.state.replaceAll("_", " ")} · review before
              another checkout.
            </p>
          )}
        </div>
      </div>
      <Dialog
        open={confirm}
        onOpenChange={(open) => {
          if (!cancel.isPending) setConfirm(open);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {enabled
                ? "Cancel automatic renewal?"
                : "Set up automatic renewal?"}
            </DialogTitle>
            <DialogDescription>
              {enabled
                ? "Future automatic payments will stop. Your church keeps access for the remainder of its current paid or free period. A payment already processing may still complete."
                : "Continue to secure checkout to verify your card and authorize future payments. Automatic renewal stays off until setup is complete."}
            </DialogDescription>
          </DialogHeader>
          {cancel.isError && (
            <p role="alert" className="text-sm">
              {cancel.error.message}
            </p>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              disabled={cancel.isPending}
              onClick={() => setConfirm(false)}
            >
              {enabled ? "Keep automatic renewal" : "Not now"}
            </Button>
            {enabled ? (
              <Button
                disabled={cancel.isPending}
                onClick={() => cancel.mutate()}
              >
                {cancel.isPending ? "Cancelling…" : "Confirm cancellation"}
              </Button>
            ) : (
              <Button asChild>
                <Link href="/subscription">Continue to checkout</Link>
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
