"use client";
import * as React from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api";
import type { BillingStatus } from "@/types/billing";
import { Button } from "@/components/ui/button";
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
  if (!renewal)
    return (
      <section className="paper-card rounded-2xl p-5">
        <h2 className="font-display text-lg font-semibold">
          Automatic renewal
        </h2>
        <p className="mt-2 text-sm text-ink-soft">
          Off. Your existing subscription renews manually. Automatic renewal
          requires verified card setup and your authorization at checkout.
        </p>
        {data.trialEligible && (
          <p className="mt-2 text-sm text-ink-soft">
            New churches selecting Essentials can receive one free month after
            verified card setup. The US$1-equivalent verification payment is
            refunded in full.
          </p>
        )}
      </section>
    );
  return (
    <section
      className="paper-card space-y-3 rounded-2xl p-5"
      aria-label="Automatic renewal"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-display text-lg font-semibold">
          Automatic renewal
        </h2>
        <strong>
          {renewal.enabled
            ? data.automaticChargingEnabled === false
              ? "Authorized · payments paused"
              : "On"
            : "Off"}
        </strong>
      </div>
      {renewal.enabled && data.automaticChargingEnabled === false && (
        <p className="text-sm text-ink-soft">
          Automatic payments are not active yet. Your card authorization is
          saved, and you can cancel it at any time. Renew manually before your
          access ends if automatic payments are still unavailable.
        </p>
      )}
      {renewal.trialEndsAt && new Date(renewal.trialEndsAt) > new Date() && (
        <p className="text-sm font-medium">
          Your free Essentials month ends{" "}
          {formatRecordDate(new Date(renewal.trialEndsAt))}.
        </p>
      )}
      <p className="text-sm text-ink-soft">
        Verified {renewal.card.brand} ending in {renewal.card.last4} · expires{" "}
        {renewal.card.expiry}
      </p>
      <p className="text-sm text-ink-soft">
        {renewal.enabled
          ? data.automaticChargingEnabled === false
            ? "Renewal due"
            : "Next automatic payment"
          : "Automatic payment cancelled"}
        : {subscriptionMoney(renewal.amount, renewal.currency)}
        {renewal.enabled
          ? ` on ${formatRecordDate(new Date(renewal.nextChargeAt))}`
          : ""}
        .
      </p>
      {renewal.trialStartedAt && (
        <p className="text-sm text-ink-soft">
          Card verification:{" "}
          {subscriptionMoney(
            renewal.verificationAmount,
            renewal.verificationCurrency || renewal.currency,
          )}{" "}
          ·{" "}
          {renewal.refundState === "completed"
            ? "Refund completed"
            : ["pending", "submitted"].includes(renewal.refundState)
              ? "Full refund submitted; bank processing may take time"
              : renewal.refundState === "review"
                ? "Refund awaiting reconciliation; contact support with your payment reference"
                : "Full refund being prepared"}
          .
        </p>
      )}
      {!["active", "cancelled"].includes(renewal.state) && (
        <p role="status" className="text-sm text-amber-700 dark:text-amber-300">
          Payment status: {renewal.state.replaceAll("_", " ")}. Review your
          payment before starting another checkout.
        </p>
      )}
      {!renewal.enabled && (
        <p className="text-sm text-ink-soft">
          Your current access continues until{" "}
          {data.subscription?.paid_until
            ? formatRecordDate(new Date(data.subscription.paid_until))
            : "the current access period ends"}
          . No further automatic payments will be initiated.
        </p>
      )}
      {renewal.enabled && canPay && (
        <Button variant="outline" onClick={() => setConfirm(true)}>
          Cancel automatic renewal
        </Button>
      )}
      <Dialog open={confirm} onOpenChange={setConfirm}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cancel automatic renewal?</DialogTitle>
            <DialogDescription>
              Future automatic payments will stop. Your church keeps access for
              the remainder of its current paid or free period. A payment
              already processing may still complete.
            </DialogDescription>
          </DialogHeader>
          {cancel.isError && (
            <p role="alert" className="text-sm">
              {cancel.error.message}
            </p>
          )}
          <DialogFooter>
            <Button variant="outline" onClick={() => setConfirm(false)}>
              Keep automatic renewal
            </Button>
            <Button disabled={cancel.isPending} onClick={() => cancel.mutate()}>
              {cancel.isPending ? "Cancelling…" : "Confirm cancellation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </section>
  );
}
