"use client";
import { ProgressiveSection } from "@/components/shared/progressive-section";
import { ErrorState } from "@/components/shared/error-state";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { observeAcquisition } from "@/lib/acquisition";

import { SubscriptionSelect } from "@/components/billing/subscription-select";
import { PaymentStateCard } from "@/components/billing/payment-state-card";

import { collectionLabel } from "@/lib/collection-label";

import { AutomaticRenewalCard } from "@/components/billing/automatic-renewal-card";
import { RegistrationCheckout } from "@/components/billing/registration-checkout";
import { SubscriptionPrice } from "@/components/billing/subscription-currency";
import { LegalNavigation } from "@/components/legal/legal-navigation";
import { launchPlans } from "@/components/marketing/plans";
import {
  EmptyState,
  ListPaginationFooter,
  ManageHeading,
  RowActions,
} from "@/components/paper/primitives";
import { PageHeader } from "@/components/paper/section";
import { Tag } from "@/components/paper/stat";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { LoadingState } from "@/components/shared/loading-state";
import { RegisterListAdapter } from "@/components/shared/register-list-adapter";
import { SupportChatButton } from "@/components/support/support-chat-button";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/hooks/use-auth";
import { useBillingStatus } from "@/hooks/use-billing";
import {
  subscriptionMoney,
  useSubscriptionPricing,
} from "@/hooks/use-subscription-pricing";
import { api } from "@/lib/api";
import { showCheckoutLoading } from "@/lib/checkout-loading";
import { paymentOutcome } from "@/lib/payment-confirmation";
import { publishPaymentHint, subscribePaymentHints } from "@/lib/payment-sync";
import { subscriptionCheckoutUrl } from "@/lib/subscription-checkout";
import { cn } from "@/lib/utils";
import type {
  BillingCycle,
  BillingQuote,
  BillingStatus,
  SubscriptionGateway,
  SubscriptionPlan,
} from "@/types/billing";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  Check,
  CreditCard,
  ReceiptText,
  RefreshCcw,
  ShieldCheck,
  SlidersHorizontal,
  UserRound,
  UsersRound,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import * as React from "react";
const order = ["essentials", "community", "network", "enterprise"];
const date = (value?: string | null) =>
  value
    ? new Date(value).toLocaleDateString("en-NG", {
        day: "numeric",
        month: "long",
        year: "numeric",
        timeZone: "Africa/Lagos",
      })
    : "Not activated";
export default function SubscriptionPage() {
  const router = useRouter();
  const { isAuthenticated, isLoading } = useAuth();
  const registration = !isAuthenticated;
  const status = useBillingStatus(registration);
  const billing = {
    post: <T,>(path: string, body?: unknown) =>
      api.post<T>(
        registration
          ? path.replace("/billing/", "/billing/registration/")
          : path,
        body,
        { skipAuth: registration },
      ),
  };
  const pricing = useSubscriptionPricing();
  const [paymentChoice, setPaymentChoice] = React.useState<{
    key: string;
    currency: string;
  } | null>(null);
  const client = useQueryClient();
  const [plan, setPlan] =
    React.useState<Exclude<SubscriptionPlan, "enterprise">>("essentials");
  const [cycle, setCycle] = React.useState<BillingCycle>("monthly");
  const [billingStep, setBillingStep] = React.useState(0);
  const [billingProgress, setBillingProgress] = React.useState(0);
  const gateway: SubscriptionGateway = "flutterwave";
  const [message, setMessage] = React.useState("");
  const [reference, setReference] = React.useState("");
  const [missingReference, setMissingReference] = React.useState(false);
  const [manage, setManage] = React.useState(false);
  const [manageRequest, setManageRequest] = React.useState(0);
  const comparison = React.useRef<HTMLElement>(null);
  const manageTrigger = React.useRef<HTMLButtonElement>(null);
  React.useEffect(() => {
    if (!manageRequest || !comparison.current) return;
    comparison.current.focus({ preventScroll: true });
    comparison.current.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "start",
    });
  }, [manageRequest]);
  const [paymentPage, setPaymentPage] = React.useState(1);
  const initialized = React.useRef(false);
  const checkoutWindow = React.useRef<Window | null>(null);
  const preparingWindow = React.useRef(false);
  const confirmed = React.useRef("");
  const paymentWindow = React.useRef(false);
  const registrationFinished = React.useRef(false);
  const finishRegistration = React.useCallback(() => {
    if (registrationFinished.current) return;
    registrationFinished.current = true;
    void fetch("/api/registration-checkout", {
      method: "DELETE",
      headers: { "X-BelivrHQ-Client": "web" },
      signal: AbortSignal.timeout(3000),
    })
      .catch(() => undefined)
      .finally(() => router.replace("/login?registered=1&subscription=active"));
  }, [router]);
  const data = status.data;
  const refresh = async () => {
    await Promise.all([
      client.invalidateQueries({ queryKey: ["platform-subscription"] }),
      client.invalidateQueries({ queryKey: ["current-profile"] }),
    ]);
  };
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    try {
      paymentWindow.current =
        params.get("payment_window") === "1" ||
        sessionStorage.getItem("belivrhq:subscription-payment-window") === "1";
    } catch {
      paymentWindow.current = params.get("payment_window") === "1";
    }
    const ref = params.get("reference") || params.get("tx_ref") || "";
    setMissingReference(
      !!(
        params.has("status") ||
        params.has("tx_ref") ||
        params.has("reference")
      ) && !/^(?:BHQSUB_|COSUB_)[a-f0-9]{32}$/.test(ref),
    );
    if (/^(?:BHQSUB_|COSUB_)[a-f0-9]{32}$/.test(ref)) {
      setReference(ref);
      // The originating tab verifies against the server. The returning popup
      // only closes its own window: a callback is never proof of paid access.
      // Do this before fetching billing because the original tab may already
      // have cleared the shared registration cookie after verification.
      if (paymentWindow.current && params.get("status") === "successful")
        window.close();
    }
    if (params.get("status") === "cancelled")
      setMessage("Payment was cancelled. Your current plan is unchanged.");
    window.history.replaceState(
      null,
      "",
      window.location.pathname +
        (paymentWindow.current ? "?payment_window=1" : ""),
    );
  }, []);
  React.useEffect(() => {
    if (!data || initialized.current) return;
    initialized.current = true;
    if (data.latestPayment) {
      setBillingStep(2);
      setBillingProgress(2);
    }
    const selection = data.latestPayment || data.subscription;
    if (selection?.plan && selection.plan !== "enterprise")
      setPlan(
        (data.latestPayment?.plan as Exclude<SubscriptionPlan, "enterprise">) ||
          (data.subscription?.scheduled_plan as Exclude<
            SubscriptionPlan,
            "enterprise"
          >) ||
          selection.plan,
      );
    setCycle(
      data.subscription?.scheduled_cycle || selection?.cycle || "monthly",
    );
  }, [data]);
  const pending = data?.latestPayment;
  const trackedReference = reference || pending?.reference || "";
  const storageKey = status.churchId
    ? `belivrhq:subscription-payment:${status.churchId}`
    : "";
  React.useEffect(() => {
    if (!storageKey || reference) return;
    try {
      const saved =
        pending?.reference || sessionStorage.getItem(storageKey) || "";
      if (/^(?:BHQSUB_|COSUB_)[a-f0-9]{32}$/.test(saved))
        setReference((current) => current || saved);
    } catch {
      /* Server pending-payment recovery still works without storage. */
    }
  }, [storageKey, reference, pending?.reference]);
  React.useEffect(() => {
    if (!storageKey || !trackedReference) return;
    try {
      sessionStorage.setItem(storageKey, trackedReference);
    } catch {
      /* Optional reload recovery. */
    }
  }, [storageKey, trackedReference]);
  const verification = useQuery({
    queryKey: ["billing-verification", status.churchId, trackedReference],
    queryFn: () =>
      billing.post<BillingStatus>("/billing/verify", {
        reference: trackedReference,
      }),
    enabled: status.canPay && !!trackedReference,
    retry: false,
    refetchInterval: (query) =>
      ["applied", "review", "closed", "revoked"].includes(
        paymentOutcome(query.state.data, trackedReference),
      )
        ? false
        : query.state.error
          ? 15000
          : 5000,
    // Checkout runs in another tab; the original tab must keep verifying even
    // when the provider never redirects after a successful charge.
    refetchIntervalInBackground: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
  });
  const outcome = paymentOutcome(verification.data, trackedReference);
  React.useEffect(() => {
    // Recovery after a verified webhook when the originating tab was reloaded.
    if (!registration || !data?.active || trackedReference) return;
    if (paymentWindow.current) window.close();
    else finishRegistration();
  }, [registration, data?.active, trackedReference, finishRegistration]);
  const refetchVerification = verification.refetch;
  React.useEffect(() => {
    if (!status.canPay || !status.churchId || !trackedReference) return;
    return subscribePaymentHints((hint) => {
      if (
        hint.churchId === status.churchId &&
        hint.reference === trackedReference &&
        confirmed.current !== trackedReference
      )
        void refetchVerification({ cancelRefetch: false });
    });
  }, [status.canPay, status.churchId, trackedReference, refetchVerification]);
  React.useEffect(() => {
    if (!verification.data) return;
    client.setQueryData(status.queryKey, verification.data);
    if (outcome !== "applied" || confirmed.current === trackedReference) return;
    confirmed.current = trackedReference;
    setMessage("");
    if (status.churchId)
      publishPaymentHint({
        churchId: status.churchId,
        reference: trackedReference,
      });
    try {
      sessionStorage.removeItem(storageKey);
    } catch {
      /* Optional reload recovery. */
    }
    if (paymentWindow.current) {
      window.close();
      return;
    }
    checkoutWindow.current?.close();
    window.focus();
    if (registration) {
      finishRegistration();
      return;
    }
    // The receiving tab never trusts the hint as proof: this branch is reached
    // only after its own authenticated server verification returns applied.
    void client.invalidateQueries({ queryKey: ["current-profile"] });
    void client.invalidateQueries({ queryKey: ["notifications"] });
    router.replace("/home");
  }, [
    verification.data,
    client,
    status.churchId,
    status.queryKey,
    outcome,
    trackedReference,
    storageKey,
    router,
    registration,
    finishRegistration,
  ]);
  const availableCurrencies = data?.gatewayCurrencies?.[gateway] ?? ["NGN"];
  const choiceKey = `${pricing.currency}:${gateway}`;
  const paymentCurrency =
    pending?.currency ||
    (paymentChoice?.key === choiceKey &&
    availableCurrencies.includes(paymentChoice.currency)
      ? paymentChoice.currency
      : availableCurrencies.includes(pricing.currency)
        ? pricing.currency
        : availableCurrencies.includes("USD")
          ? "USD"
          : availableCurrencies[0] || "USD");
  const downgrade = !!(
    !pending &&
    data?.active &&
    data.subscription &&
    order.indexOf(plan) < order.indexOf(data.subscription.plan)
  );
  const samePlan = data?.subscription?.plan === plan;
  const [autoRenewConsent, setAutoRenewConsent] = React.useState(false);
  const quote = useQuery({
    queryKey: [
      "billing-quote",
      registration || autoRenewConsent,
      status.churchId,
      paymentCurrency,
      plan,
      cycle,
      gateway,
      data?.subscription?.paid_until,
    ],
    queryFn: () =>
      billing.post<BillingQuote>("/billing/quote", {
        plan,
        cycle,
        gateway,
        currency: paymentCurrency,
        ...(registration || autoRenewConsent ? { autoRenew: true } : {}),
      }),
    enabled:
      status.allowed &&
      !!data &&
      !!data.gateways.length &&
      !!availableCurrencies.length &&
      !downgrade &&
      !pending &&
      !(samePlan && data.active) &&
      (manage || !data.active) &&
      (registration || billingStep === 2),
    retry: false,
    staleTime: 30000,
  });
  React.useEffect(
    () => setAutoRenewConsent(false),
    [plan, cycle, paymentCurrency],
  );
  const refreshQuote = quote.refetch;
  const quoteExpiresAt = quote.data?.expiresAt;
  React.useEffect(() => {
    if (!quoteExpiresAt || pending) return;
    const timer = setTimeout(
      () => void refreshQuote(),
      Math.max(1, Date.parse(quoteExpiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [quoteExpiresAt, pending, refreshQuote]);
  const checkout = useMutation({
    mutationFn: () =>
      billing.post<{ authorizationUrl: string; reference: string }>(
        "/billing/checkout",
        {
          plan: pending?.plan || plan,
          cycle: pending?.cycle || cycle,
          gateway: pending?.gateway || gateway,
          currency: paymentCurrency,
          callbackOrigin: window.location.origin,
          ...(registration || autoRenewConsent || pending?.recurring
            ? { autoRenew: true, recurringConsentVersion: "2026-12-13" }
            : {}),
          ...(!pending ? { quoteId: quote.data?.quoteId } : {}),
        },
      ),
    onSuccess: (result) => {
      const url = subscriptionCheckoutUrl(result.authorizationUrl);
      if (!url) {
        if (preparingWindow.current) checkoutWindow.current?.close();
        preparingWindow.current = false;
        toast.error("Unable to open checkout", {
          description: "Please try again or contact support.",
        });
        return;
      }
      setReference(result.reference);
      setMessage("");
      if (checkoutWindow.current && !checkoutWindow.current.closed) {
        if (preparingWindow.current)
          checkoutWindow.current.location.href = url.href;
      } else
        setMessage(
          "The payment window was closed. Reopen checkout to continue; we’ll still check for a completed payment.",
        );
      preparingWindow.current = false;
    },
    onError: (e) => {
      if (preparingWindow.current) checkoutWindow.current?.close();
      preparingWindow.current = false;
      toast.error("Payment could not be opened", {
        description: getToastErrorMessage(e, "Please try again."),
      });
    },
  });
  const closeCheckout = useMutation({
    onMutate: async () => {
      await client.cancelQueries({
        queryKey: ["billing-verification", status.churchId],
      });
    },
    mutationFn: (paymentReference: string) =>
      billing.post<BillingStatus>("/billing/checkout/close", {
        reference: paymentReference,
      }),
    onSuccess: (result) => {
      client.setQueryData(status.queryKey, result);
      checkoutWindow.current?.close();
      setReference("");
      if (storageKey) {
        try {
          sessionStorage.removeItem(storageKey);
        } catch {
          /* Optional recovery storage. */
        }
      }
      setMessage(
        "Checkout closed. Choose your plan and billing period. Any payment already sent will be checked and reviewed.",
      );
      void client.invalidateQueries({ queryKey: ["platform-subscription"] });
    },
    onError: (error) =>
      toast.error("Unable to close checkout", {
        description: getToastErrorMessage(error, "Please try again."),
      }),
  });
  function openCheckout() {
    if (!checkoutWindow.current || checkoutWindow.current.closed || !pending) {
      const popup = window.open(
        "about:blank",
        "_blank",
        "popup,width=540,height=760",
      );
      if (!popup) {
        setMessage(
          "Allow pop-ups for BelivrHQ, then continue to payment again.",
        );
        return;
      }
      popup.opener = null;
      showCheckoutLoading(popup);
      try {
        popup.sessionStorage.setItem(
          "belivrhq:subscription-payment-window",
          "1",
        );
      } catch {
        /* Optional auto-close on return. */
      }
      checkoutWindow.current = popup;
      preparingWindow.current = true;
    }
    checkoutWindow.current.focus();
    observeAcquisition("checkout_started");
    checkout.mutate();
  }
  function checkPayment(ref: string) {
    if (ref === trackedReference) void verification.refetch();
    else setReference(ref);
  }
  const schedule = useMutation({
    mutationFn: (cancel: boolean) =>
      billing.post<BillingStatus>(
        "/billing/schedule",
        cancel ? {} : { plan, cycle },
      ),
    onSuccess: async () => {
      setMessage("Your renewal preference was saved. No payment was taken.");
      setManage(false);
      await refresh();
    },
    onError: (e) =>
      toast.error("Unable to update your plan", {
        description: getToastErrorMessage(e, "Please try again."),
      }),
  });
  const heading = (
    <PageHeader
      eyebrow="Settings · Subscription"
      title="Plan & Billing"
      description="Manage your plan and payments."
      actions={
        <div className="flex flex-wrap gap-2 [&_button]:h-9 [&_button]:rounded-full [&_button]:text-xs">
          <Button
            variant="outline"
            asChild
            className="h-9 rounded-full border-line text-xs"
          >
            <Link href="/help/subscription-currencies-and-payments">
              Billing guide
            </Link>
          </Button>
          <SupportChatButton />
        </div>
      }
    />
  );
  if (isLoading)
    return (
      <div className="space-y-6">
        {heading}
        {data && <AutomaticRenewalCard data={data} canPay={status.canPay} />}
        <LoadingState label="Loading your account" variant="detail" />
      </div>
    );
  if (registration && outcome === "applied" && paymentWindow.current)
    return (
      <AuthFormWrapper
        heading="Payment confirmed"
        subtitle="You can close this tab and return to the original tab to sign in."
      >
        <Button asChild>
          <Link href="/login?registered=1&subscription=active">
            Continue to sign in
          </Link>
        </Button>
      </AuthFormWrapper>
    );
  if (registration && status.isPending)
    return (
      <AuthFormWrapper
        heading="Activate your workspace"
        subtitle="Just a moment while we prepare your subscription."
      >
        <LoadingState label="Loading registration checkout" variant="detail" />
      </AuthFormWrapper>
    );
  if (registration && status.isError)
    return (
      <AuthFormWrapper
        heading="Continue your setup"
        subtitle="Resume your subscription setup."
      >
        <Button asChild className="h-12 w-full rounded-xl">
          <Link href="/login?returnTo=%2Fsubscription">
            Sign in to manage your plan
          </Link>
        </Button>
        <ErrorState
          title="Unable to load checkout"
          description="Try again if you just created your account."
          onRetry={() => status.refetch()}
          retrying={status.isFetching}
          className="px-4 py-6 sm:py-8"
        />
      </AuthFormWrapper>
    );
  if (!status.allowed && status.accessReady)
    return (
      <div className="space-y-6">
        {heading}
        <section className="paper-card flex flex-col items-center gap-4 rounded-2xl px-6 py-12 text-center">
          <ShieldCheck className="size-8 text-brand" />
          <h2 className="font-display text-xl font-semibold">
            Contact your administrator
          </h2>
          <p className="max-w-lg text-sm leading-relaxed text-ink-soft">
            Your church administrator manages the BelivrHQ subscription. Contact
            them to activate or renew your workspace.
          </p>
          <Button variant="outline" asChild className="rounded-full">
            <Link href="/home">Back to workspace</Link>
          </Button>
        </section>
      </div>
    );
  if (!status.allowed)
    return (
      <div className="space-y-6">
        {heading}
        <LoadingState label="Checking access" variant="detail" />
      </div>
    );
  if (registration && data)
    return (
      <RegistrationCheckout
        autoRenewConsent={autoRenewConsent || !!pending?.recurring}
        onAutoRenewConsent={setAutoRenewConsent}
        data={data}
        plan={plan}
        cycle={cycle}
        currency={paymentCurrency}
        currencies={availableCurrencies}
        onPlan={setPlan}
        onCycle={setCycle}
        onCurrency={(currency) =>
          setPaymentChoice({ key: choiceKey, currency })
        }
        quote={quote.data}
        quoteError={quote.isError ? quote.error.message : undefined}
        quoteFetching={quote.isFetching}
        onQuoteRetry={() => void quote.refetch()}
        reference={trackedReference}
        missingReference={missingReference}
        outcome={outcome}
        verificationError={verification.isError}
        verificationBusy={verification.isFetching}
        message={message}
        checkoutBusy={checkout.isPending}
        closing={closeCheckout.isPending}
        checkoutDisabled={
          (!autoRenewConsent && !pending?.recurring) ||
          data.automaticRenewalAvailable === false ||
          !status.canPay ||
          !data.gateways.length ||
          !availableCurrencies.length ||
          (!pending &&
            (!quote.data?.quoteId ||
              quote.isError ||
              Date.parse(quote.data.expiresAt) <= Date.now()))
        }
        onCheckout={openCheckout}
        onCheck={() => checkPayment(trackedReference)}
        onClose={() => {
          if (pending) closeCheckout.mutate(pending.reference);
        }}
      />
    );
  const payments = data?.payments ?? [];
  const pagedPayments = payments.slice(
    (paymentPage - 1) * 10,
    paymentPage * 10,
  );
  const currentPlanName =
    launchPlans.find((item) => item.id === data?.subscription?.plan)?.name ??
    "Choose your plan";
  return (
    <div className="min-w-0 space-y-5">
      {heading}
      {status.isPending && (
        <LoadingState label="Loading subscription" variant="cards" rows={3} />
      )}
      {status.isError && (
        <ErrorState
          title="Unable to load billing"
          description="Please try again to continue."
          onRetry={() => status.refetch()}
          retrying={status.isFetching}
        />
      )}
      {data?.accessReview && (
        <div
          role="alert"
          className="rounded-2xl border border-gold/30 bg-gold/5 dark:bg-muted p-5 text-sm text-ink"
        >
          A payment has a partial refund or an open dispute. Access funded by
          that payment is held for BelivrHQ review. Other paid periods remain
          available. Contact support with the payment reference shown below.
        </div>
      )}
      {(trackedReference || missingReference) && (
        <PaymentStateCard
          outcome={missingReference && !trackedReference ? "missing" : outcome}
          reference={trackedReference}
          amount={pending?.amount}
          currency={pending?.currency}
          plan={pending?.plan}
          connectionError={verification.isError}
        />
      )}
      {message && (
        <p
          role="status"
          className="rounded-xl border border-line bg-card px-5 py-4 text-sm text-ink-soft"
        >
          {message}
        </p>
      )}
      {data && (
        <>
          {(data.active || data.subscription?.paid_until) && (
            <>
              <section
                aria-label="Current subscription"
                className="paper-card overflow-hidden rounded-2xl"
              >
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line bg-muted/20 p-5 sm:p-6">
                  <div className="flex items-center gap-3">
                    <span className="grid size-12 place-items-center rounded-xl bg-brand-soft text-brand">
                      <CreditCard className="size-5" />
                    </span>
                    <div>
                      <p className="rule-label">Current subscription</p>
                      <h2 className="mt-1 font-display text-2xl font-semibold">
                        {currentPlanName}
                      </h2>
                    </div>
                  </div>
                  <Tag tone={data.active ? "moss" : "gold"} dot>
                    {data.active
                      ? "Active"
                      : data.subscription?.paid_until
                        ? "Renewal required"
                        : "Not activated"}
                  </Tag>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-6">
                  <div>
                    <p className="text-sm text-ink-soft">
                      {data.subscription?.paid_until ? (
                        <>
                          Renew by{" "}
                          <strong className="text-ink">
                            {date(data.subscription.paid_until)}
                          </strong>
                          .
                        </>
                      ) : (
                        "Choose a plan to activate your church workspace."
                      )}
                    </p>
                    <p className="mt-1 text-xs leading-relaxed text-ink-faint">
                      Automatic renewals require your explicit card
                      authorization. You can turn them off in Settings →
                      Billing.
                    </p>
                  </div>
                  <Button
                    className="h-9 gap-2 rounded-full text-xs"
                    ref={manageTrigger}
                    aria-controls="plan-comparison"
                    aria-expanded={manage || !data.active || !!pending}
                    onClick={() => {
                      setManage(true);
                      setManageRequest((value) => value + 1);
                    }}
                  >
                    <SlidersHorizontal className="size-3.5" />
                    {data.active ? "Manage plan" : "Choose a plan and renew"}
                  </Button>
                </div>
                {data.subscription?.scheduled_plan && (
                  <div className="mx-5 mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gold-soft/30 p-4 sm:mx-6">
                    <div>
                      <p className="text-sm font-semibold capitalize">
                        Next renewal: {data.subscription.scheduled_plan} ·{" "}
                        {data.subscription.scheduled_cycle}
                      </p>
                      <p className="mt-1 max-w-2xl text-xs leading-relaxed text-ink-soft">
                        Current access continues until expiry. Existing records
                        will be kept; lower allowances block new additions.
                        Renew at the selected plan to complete the change.
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      className="h-8 rounded-full text-xs"
                      disabled={!status.canPay || schedule.isPending}
                      onClick={() => schedule.mutate(true)}
                    >
                      Cancel scheduled change
                    </Button>
                  </div>
                )}
              </section>
              <div className="grid gap-3 md:grid-cols-3">
                {(["members", "staff", "locations"] as const).map(
                  (resource) => {
                    const used = data.usage?.[resource] ?? 0,
                      limit = data.limits?.[resource] ?? 0;
                    const percent =
                      limit > 0 ? Math.min(100, (used / limit) * 100) : 0;
                    const Icon =
                      resource === "members"
                        ? UsersRound
                        : resource === "staff"
                          ? UserRound
                          : Building2;
                    return (
                      <section
                        key={resource}
                        className="paper-card rounded-2xl p-5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <h2 className="rule-label">
                            {resource === "staff" ? "Staff accounts" : resource}
                          </h2>
                          <Icon className="size-4 text-brand" />
                        </div>
                        <p className="num mt-4 font-display text-2xl font-semibold">
                          {used.toLocaleString()}{" "}
                          <span className="ml-1.5 font-sans text-xs font-normal text-ink-faint">
                            / {limit > 0 ? limit.toLocaleString() : "Unlimited"}
                          </span>
                        </p>
                        <div
                          role="progressbar"
                          aria-label={`${resource} allowance`}
                          aria-valuenow={used}
                          aria-valuemin={0}
                          aria-valuemax={Math.max(limit, used, 1)}
                          aria-valuetext={`${used} used${limit > 0 ? ` of ${limit}` : ", no limit"}`}
                          className="my-3 h-1.5 overflow-hidden rounded-full bg-muted"
                        >
                          <div
                            className={cn(
                              "h-full rounded-full",
                              percent >= 90 ? "bg-gold" : "bg-brand",
                            )}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <p className="text-xs text-ink-soft">
                          {resource === "members"
                            ? "Non-archived directory records"
                            : resource === "locations"
                              ? "Includes your headquarters"
                              : `${data.usage?.pendingInvitations ?? 0} pending ${collectionLabel(data.usage?.pendingInvitations ?? 0, "invitations")} included`}
                        </p>
                        {limit > 0 && (used >= limit || percent >= 80) && (
                          <p className="mt-2 text-xs text-gold">
                            {used >= limit
                              ? "Allowance reached. Review your plan to add more."
                              : "Approaching your allowance."}
                          </p>
                        )}
                      </section>
                    );
                  },
                )}
              </div>
            </>
          )}
          {(manage || !data.active || pending) && (
            <section
              id="plan-comparison"
              ref={comparison}
              tabIndex={-1}
              aria-label="Manage plan"
              className="scroll-mt-24 space-y-5 outline-none"
            >
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <h2 className="font-display text-xl font-semibold">
                    Your subscription
                  </h2>
                </div>
                {data.active && !pending && (
                  <Button
                    type="button"
                    variant="ghost"
                    className="rounded-full"
                    onClick={() => {
                      setManage(false);
                      manageTrigger.current?.focus();
                    }}
                  >
                    Close comparison
                  </Button>
                )}
              </div>
              {pending && (
                <p
                  role="status"
                  className="rounded-xl border border-brand/20 bg-brand-soft/20 p-4 text-sm leading-relaxed text-ink-soft"
                >
                  You can compare plans and billing periods while a payment is
                  pending. Your saved checkout is for{" "}
                  <strong className="capitalize text-ink">
                    {pending.plan}
                  </strong>
                  , {pending.cycle === "annual" ? "yearly" : "monthly"}, at{" "}
                  <strong className="text-ink">
                    {subscriptionMoney(
                      pending.amount,
                      pending.currency || "NGN",
                    )}
                  </strong>
                  . Check its status or resume that checkout below.
                </p>
              )}
              <ProgressiveSection
                step={1}
                title="Choose a plan"
                summary={launchPlans.find((item) => item.id === plan)?.name}
                open={billingStep === 0}
                completed={billingProgress > 0}
                onOpen={() => setBillingStep(0)}
              >
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {launchPlans.map((item) => {
                    const selected = plan === item.id,
                      current =
                        data.active && data.subscription?.plan === item.id,
                      catalog = data.catalog?.find(
                        (entry) => entry.id === item.id,
                      );
                    return (
                      <article
                        key={item.id}
                        className={cn(
                          "paper-card flex min-w-0 flex-col rounded-2xl border p-5",
                          selected
                            ? "border-brand/40 bg-brand-soft/20"
                            : "border-line",
                        )}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <h3 className="font-display text-lg font-semibold">
                            {item.name}
                          </h3>
                          {selected ? (
                            <Tag tone="brand">Selected</Tag>
                          ) : current ? (
                            <Tag tone="neutral">Current</Tag>
                          ) : null}
                        </div>
                        <p className="mt-2 min-h-10 text-xs leading-relaxed text-ink-soft">
                          {item.description}
                        </p>
                        <p className="mt-4 font-display text-3xl font-semibold tracking-tight">
                          {item.id === "enterprise" ? (
                            "Let’s talk"
                          ) : (
                            <SubscriptionPrice
                              pricing={pricing}
                              plan={item.id}
                              cycle={cycle}
                            />
                          )}
                        </p>
                        {item.id !== "enterprise" && (
                          <p className="mt-1 text-xs text-ink-faint">
                            per {cycle === "annual" ? "year" : "month"}
                          </p>
                        )}
                        <p className="mt-4 border-y border-line py-3 text-xs leading-relaxed text-ink-soft">
                          {catalog?.limits
                            ? `${catalog.limits.members === -1 ? "Unlimited members" : `${catalog.limits.members.toLocaleString()} ${collectionLabel(catalog.limits.members, "members")}`} · ${catalog.limits.locations === -1 ? "Unlimited locations" : `${catalog.limits.locations} locations`} · ${catalog.limits.staff === -1 ? "Unlimited staff" : `${catalog.limits.staff} staff accounts`}`
                            : item.capacity}
                        </p>
                        {item.features.length > 0 && (
                          <details className="mt-3 text-xs text-ink-soft">
                            <summary className="cursor-pointer text-brand">
                              Plan details
                            </summary>
                            <ul className="mt-2 space-y-2">
                              {item.features.map((feature) => (
                                <li
                                  key={feature}
                                  className="flex items-start gap-2"
                                >
                                  <Check className="mt-0.5 size-3.5 shrink-0 text-brand" />
                                  {feature}
                                </li>
                              ))}
                            </ul>
                          </details>
                        )}
                        <div className="mt-auto pt-5">
                          {item.id === "enterprise" ? (
                            <>
                              <p className="mb-3 text-xs text-ink-faint">
                                Contact BelivrHQ sales for an agreed quote.
                              </p>
                              <Button
                                asChild
                                variant="outline"
                                className="h-9 w-full rounded-full text-xs"
                              >
                                <Link href="/help/contact-support">
                                  Talk to sales
                                </Link>
                              </Button>
                            </>
                          ) : (
                            <Button
                              className="h-9 w-full rounded-full text-xs"
                              aria-pressed={selected}
                              variant={selected ? "default" : "outline"}
                              onClick={() => {
                                setPlan(item.id as typeof plan);
                                setBillingStep(1);
                                setBillingProgress((value) =>
                                  Math.max(value, 1),
                                );
                              }}
                            >
                              {current ? "Current plan" : `Choose ${item.name}`}
                            </Button>
                          )}
                        </div>
                      </article>
                    );
                  })}
                </div>
              </ProgressiveSection>
              <ProgressiveSection
                step={2}
                title="Billing options"
                summary={`${cycle === "annual" ? "Yearly" : "Monthly"} · ${paymentCurrency}`}
                open={billingStep === 1}
                completed={billingProgress > 1}
                disabled={billingProgress < 1}
                onOpen={() => setBillingStep(1)}
              >
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1.5 text-sm">
                    Billing period
                    <SubscriptionSelect
                      label="Billing period"
                      className="h-11 w-full"
                      value={cycle}
                      onValueChange={(value) => setCycle(value as BillingCycle)}
                      options={[
                        { value: "monthly", label: "Monthly" },
                        { value: "annual", label: "Yearly · save 5%" },
                      ]}
                    />
                  </label>
                  {!downgrade && (
                    <label className="grid gap-1.5 text-sm">
                      Payment currency
                      <SubscriptionSelect
                        label="Payment currency"
                        className="h-11 w-full"
                        value={paymentCurrency}
                        disabled={!!pending}
                        onValueChange={(currency) => {
                          pricing.selectCurrency(currency);
                          setPaymentChoice({
                            key: `${currency}:${gateway}`,
                            currency,
                          });
                        }}
                        options={(pending
                          ? [pending.currency || "NGN"]
                          : availableCurrencies
                        ).map((currency) => ({
                          value: currency,
                          label: currency,
                        }))}
                      />
                    </label>
                  )}
                </div>
                <Button
                  type="button"
                  onClick={() => {
                    setBillingStep(2);
                    setBillingProgress(2);
                  }}
                >
                  Review payment
                </Button>
              </ProgressiveSection>
              <ProgressiveSection
                step={3}
                title="Review and pay"
                summary={`${launchPlans.find((item) => item.id === plan)?.name} · ${cycle === "annual" ? "Yearly" : "Monthly"}`}
                open={billingStep === 2}
                disabled={billingProgress < 2}
                onOpen={() => setBillingStep(2)}
              >
                <section
                  aria-label="Payment review"
                  className="paper-card overflow-hidden rounded-2xl"
                >
                  <div className="border-b border-line bg-muted/20 px-5 py-4 sm:px-6">
                    <h2 className="mt-1 font-display text-xl font-semibold">
                      {pending ? "Your pending payment" : "Review your plan"}
                    </h2>
                  </div>
                  <div className="grid gap-6 p-5 md:grid-cols-[minmax(0,0.8fr)_minmax(0,1.2fr)] sm:p-6">
                    <div className="space-y-4">
                      <div>
                        <p className="rule-label">
                          {pending ? "Pending checkout plan" : "Selected plan"}
                        </p>
                        <p className="mt-2 font-display text-xl font-semibold capitalize">
                          {pending?.plan || plan}
                        </p>
                        <p className="mt-1 text-xs text-ink-soft">
                          {(pending?.cycle || cycle) === "annual"
                            ? "Annual billing"
                            : "Monthly billing"}{" "}
                          · {pending?.currency || paymentCurrency}
                        </p>
                        {pending &&
                          (plan !== pending.plan ||
                            cycle !== pending.cycle) && (
                            <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                              The comparison above shows{" "}
                              <span className="capitalize">{plan}</span>,{" "}
                              {cycle === "annual" ? "yearly" : "monthly"}. This
                              pending payment keeps its original plan, period
                              and amount.
                            </p>
                          )}
                      </div>
                      <div className="flex gap-2 rounded-xl bg-brand-soft/25 p-3 text-xs leading-relaxed text-ink-soft">
                        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-brand" />
                        <p>Pay securely with Flutterwave.</p>
                        {paymentCurrency !== pricing.currency && (
                          <p className="text-xs text-muted-foreground">
                            Prices shown in {pricing.currency}. Your payment is
                            in {paymentCurrency}.
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="min-w-0 space-y-4 rounded-xl bg-muted/25 p-4 sm:p-5">
                      {downgrade ? (
                        <>
                          <h3 className="font-display text-lg font-semibold">
                            Schedule for your next renewal
                          </h3>
                          <p className="text-sm leading-relaxed text-ink-soft">
                            Your current plan continues until{" "}
                            {date(data.subscription?.paid_until)}. Records will
                            be retained, and additions beyond the new allowance
                            will be blocked. No charge today.
                          </p>
                          <Button
                            className="rounded-full"
                            disabled={!status.canPay || schedule.isPending}
                            onClick={() => schedule.mutate(false)}
                          >
                            Schedule downgrade
                          </Button>
                        </>
                      ) : (
                        <>
                          <h3 className="flex items-center gap-2 text-sm font-semibold">
                            <CreditCard className="size-4 text-brand" />
                            {pending
                              ? "Pending payment"
                              : samePlan && data.active
                                ? "Renew subscription"
                                : data.active
                                  ? "Upgrade now"
                                  : "Activate subscription"}
                          </h3>
                          {!pending &&
                            data.automaticRenewalAvailable &&
                            !data.renewal?.enabled && (
                              <label className="flex items-start gap-3 text-sm">
                                <input
                                  type="checkbox"
                                  checked={autoRenewConsent}
                                  onChange={(event) =>
                                    setAutoRenewConsent(event.target.checked)
                                  }
                                />
                                <span>
                                  Authorize verified-card automatic renewal at
                                  the quoted amount and currency. Cancel from
                                  Settings → Billing at any time.
                                  {data.automaticChargingEnabled === false && (
                                    <>
                                      {" "}
                                      Automatic payments are currently paused.
                                      If they remain unavailable before your
                                      access ends, cancel the saved
                                      authorization in Billing and renew
                                      manually.
                                    </>
                                  )}
                                </span>
                              </label>
                            )}
                          {pending ? (
                            <p className="text-sm text-ink-soft">
                              Amount due:{" "}
                              <strong className="block pt-2 font-display text-3xl font-semibold text-ink">
                                {subscriptionMoney(
                                  pending.amount,
                                  pending.currency || "NGN",
                                )}
                              </strong>
                            </p>
                          ) : quote.data && !quote.isError ? (
                            <>
                              <p className="font-display text-3xl font-semibold">
                                {subscriptionMoney(
                                  quote.data.amount,
                                  quote.data.currency || paymentCurrency,
                                )}{" "}
                                <span className="font-sans text-xs font-normal text-ink-soft">
                                  due
                                </span>
                              </p>
                              <p className="text-sm leading-relaxed text-ink-soft">
                                {quote.data.intent === "upgrade"
                                  ? "Prorated upgrade for the remaining paid period. Your renewal deadline stays the same."
                                  : "Full subscription period. Automatic renewal applies only when explicitly authorized."}{" "}
                                Renew by {date(quote.data.renewBy)}.
                              </p>
                              <p className="text-xs leading-relaxed text-ink-faint">
                                Price locked until{" "}
                                {new Date(
                                  quote.data.expiresAt,
                                ).toLocaleTimeString("en-NG", {
                                  timeZone: "Africa/Lagos",
                                })}
                                .{" "}
                                {quote.data.currency !== "USD" && (
                                  <>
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
                            </>
                          ) : samePlan && data.active ? (
                            <p className="text-sm leading-relaxed text-ink-soft">
                              Your plan is active. Choose a larger plan to
                              upgrade now, or renew after{" "}
                              {date(data.subscription?.paid_until)}.
                            </p>
                          ) : quote.isError ? (
                            <ErrorState
                              title="Unable to calculate your payment"
                              description={getToastErrorMessage(
                                quote.error,
                                "Please try again.",
                              )}
                              onRetry={() => quote.refetch()}
                              retrying={quote.isFetching}
                              className="px-4 py-5 sm:py-6"
                            />
                          ) : !data.gateways.length ||
                            !availableCurrencies.length ? (
                            <p role="status" className="text-sm text-ink-soft">
                              Checkout is being configured. Contact BelivrHQ.
                            </p>
                          ) : (
                            <LoadingState
                              label="Calculating your payment"
                              variant="inline"
                              className="h-9"
                            />
                          )}
                          <div className="space-y-2 rounded-xl border border-line bg-card/60 p-3 text-xs leading-relaxed text-ink-soft">
                            <p>
                              Review the amount and billing period before
                              continuing. Automatic renewal is optional.
                            </p>
                            <LegalNavigation label="Checkout legal information" />
                          </div>
                          <Button
                            className="h-10 w-full gap-2 rounded-full text-sm"
                            disabled={
                              !status.canPay ||
                              checkout.isPending ||
                              (!pending &&
                                (quote.isError ||
                                  (samePlan && data.active) ||
                                  !quote.data?.quoteId ||
                                  quote.isFetching ||
                                  Date.parse(quote.data.expiresAt) <=
                                    Date.now())) ||
                              !data.gateways.length
                            }
                            onClick={openCheckout}
                          >
                            <CreditCard className="size-4" />
                            {pending
                              ? "Resume secure checkout"
                              : "Continue to payment"}
                          </Button>
                          <p className="text-xs leading-relaxed text-ink-faint">
                            Payment opens securely in a separate window.
                          </p>
                        </>
                      )}
                      {!status.canPay && (
                        <p className="text-xs text-ink-soft">
                          Your account can view billing. A billing administrator
                          can make payments or change renewal preferences.
                        </p>
                      )}
                      {pending && status.canPay && (
                        <div className="space-y-2">
                          <Button
                            variant="outline"
                            className="w-full rounded-full text-xs"
                            disabled={
                              closeCheckout.isPending || checkout.isPending
                            }
                            onClick={() =>
                              closeCheckout.mutate(pending.reference)
                            }
                          >
                            Close checkout and change plan
                          </Button>
                          <p className="text-xs text-ink-faint">
                            Closing checkout does not refund a payment already
                            sent. A late payment will go to BelivrHQ for review.
                          </p>
                        </div>
                      )}
                      {(reference || pending) && (
                        <Button
                          variant="outline"
                          className="w-full rounded-full text-xs"
                          disabled={!status.canPay || verification.isFetching}
                          onClick={() =>
                            checkPayment(reference || pending!.reference)
                          }
                        >
                          Check my payment
                        </Button>
                      )}
                    </div>
                  </div>
                </section>
              </ProgressiveSection>
            </section>
          )}
          <details
            aria-label="Subscription payment history"
            className="paper-card overflow-hidden rounded-2xl"
          >
            <summary className="flex cursor-pointer list-none items-center gap-3 border-b border-line px-5 py-4">
              <ReceiptText className="size-5 text-brand" />
              <div>
                <h2 className="font-display text-lg font-semibold">
                  Payment history
                </h2>
                <p className="mt-1 text-xs text-ink-soft">
                  Previous subscription payments.
                </p>
              </div>
            </summary>
            {!payments.length ? (
              <EmptyState
                icon={<ReceiptText />}
                title="No subscription payments yet"
                description="Payments will appear here after checkout."
              />
            ) : (
              <>
                <RegisterListAdapter
                  tableId="subscription-payments"
                  label="Subscription payments"
                  records={pagedPayments}
                  recordKey="reference"
                  recordType="subscriptionPayment"
                  className="min-w-[900px]"
                >
                  <div className="rule-label grid grid-cols-[minmax(0,1.6fr)_1fr_1.2fr_1fr_1.3fr_auto] items-center gap-3 border-b border-line px-5 py-3">
                    <span>Reference</span>
                    <span>Plan</span>
                    <span>Date</span>
                    <span>Amount</span>
                    <span>Status</span>
                    <ManageHeading />
                  </div>
                  {pagedPayments.map((payment) => (
                    <div
                      key={payment.reference}
                      className="group grid grid-cols-[minmax(0,1.6fr)_1fr_1.2fr_1fr_1.3fr_auto] items-center gap-3 border-b border-line/70 px-5 py-4 text-xs"
                    >
                      <span
                        title={payment.reference}
                        className="truncate font-mono text-[11px] text-ink-soft"
                      >
                        {payment.reference}
                      </span>
                      <span className="capitalize">{payment.plan}</span>
                      <span className="text-ink-faint">
                        {date(payment.created_at)}
                      </span>
                      <span className="num font-semibold">
                        {subscriptionMoney(
                          payment.amount,
                          payment.currency || "NGN",
                        )}
                      </span>
                      <span>
                        <Tag
                          tone={
                            payment.application_status === "review" ||
                            payment.lifecycle?.access === "review"
                              ? "gold"
                              : payment.status === "success"
                                ? "moss"
                                : payment.status === "failed"
                                  ? "rose"
                                  : "neutral"
                          }
                        >
                          {payment.application_status === "review" ||
                          payment.lifecycle?.access === "review"
                            ? "Held for review. Contact support"
                            : payment.lifecycle?.access === "revoked"
                              ? "Access removed"
                              : payment.checkout_closed_at
                                ? `Checkout ${payment.checkout_close_reason || "closed"}`
                                : payment.status}
                        </Tag>
                      </span>
                      <RowActions
                        actions={[
                          status.canPay &&
                            ["pending", "failed"].includes(payment.status) && {
                              label: "Check payment",
                              icon: <RefreshCcw />,
                              onSelect: () => checkPayment(payment.reference),
                            },
                        ]}
                      />
                    </div>
                  ))}
                </RegisterListAdapter>
                <ListPaginationFooter
                  page={paymentPage}
                  perPage={10}
                  total={payments.length}
                  onPageChange={setPaymentPage}
                  itemName="payments"
                />
              </>
            )}
          </details>
          {data.active && (!trackedReference || outcome === "applied") && (
            <Link
              href="/home"
              className="inline-flex items-center gap-2 text-xs text-brand hover:underline"
            >
              <ArrowLeft className="size-3.5" />
              Back to workspace
            </Link>
          )}
        </>
      )}
    </div>
  );
}
