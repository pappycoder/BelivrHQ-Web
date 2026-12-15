"use client";

import * as React from "react";
import Link from "next/link";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { BotProtection } from "@/components/shared/bot-protection";
import { Button } from "@/components/ui/button";
import { useBotProtectionReady } from "@/hooks/use-bot-protection";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { LoginResponse } from "@/types/auth";

export default function VerifyEmailPage() {
  const { pendingLoginChallenge: challenge, setPendingLoginChallenge } =
    useAuth();
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(Date.now);
  const [resendAt, setResendAt] = React.useState(
    () => Date.now() + (challenge?.resendAfterSeconds ?? 60) * 1000,
  );
  const ready = useBotProtectionReady("/auth/email/resend");
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const expired =
    !!challenge?.verificationExpiresAt &&
    now >= challenge.verificationExpiresAt;
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000));
  async function resend(event: React.FormEvent) {
    event.preventDefault();
    if (!challenge?.challengeToken || busy || remaining || expired) return;
    setBusy(true);
    try {
      const response = await api.post<LoginResponse>(
        "/auth/email/resend",
        { challengeToken: challenge.challengeToken },
        { skipAuth: true },
      );
      setPendingLoginChallenge(response);
      setResendAt(Date.now() + (response.resendAfterSeconds ?? 60) * 1000);
      if (response.verificationEmailSent)
        toast.success("Confirmation email sent", {
          id: "confirmation-email-sent",
          description: "Open the link in your inbox to verify your email.",
        });
      else
        toast.info("Check your confirmation email", {
          description: "Please wait before requesting another link.",
        });
    } catch (error) {
      toast.error("Could not resend confirmation email", {
        id: "email-verification-error",
        description: (error as Error).message,
      });
    } finally {
      setBusy(false);
    }
  }
  return (
    <AuthFormWrapper
      heading="Verify your email"
      subtitle={
        challenge?.requiresEmailVerification
          ? `Open the confirmation link sent to ${challenge.verificationEmail}, then return to sign in.`
          : "Sign in to receive a confirmation link."
      }
      footer={
        <Link
          href="/login"
          onClick={() => setPendingLoginChallenge(null)}
          className="font-medium text-primary hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      {challenge?.requiresEmailVerification ? (
        <form onSubmit={resend} className="space-y-5">
          <p role="status" className="text-sm text-muted-foreground">
            {expired
              ? "Sign in again to request another link. Your existing confirmation email may still be valid."
              : challenge.verificationDelivery === "unavailable"
                ? "We couldn’t send a new link. Try resending, or check your earlier confirmation email."
                : challenge.verificationEmailSent
                  ? "Confirmation email sent. Check your inbox and spam folder."
                  : "Check your inbox and spam folder. You can request another link shortly."}
          </p>
          <BotProtection path="/auth/email/resend" />
          <Button
            type="submit"
            className="h-12 w-full rounded-xl"
            disabled={busy || expired || remaining > 0 || !ready}
            loading={busy}
          >
            {remaining
              ? `Resend link in ${remaining}s`
              : "Resend confirmation link"}
          </Button>
        </form>
      ) : (
        <Button asChild className="h-12 w-full rounded-xl">
          <Link href="/login">Sign in</Link>
        </Button>
      )}
    </AuthFormWrapper>
  );
}
