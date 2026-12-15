"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Mail } from "lucide-react";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { AuthField } from "@/components/shared/auth-field";
import { BotProtection } from "@/components/shared/bot-protection";
import { Button } from "@/components/ui/button";
import { ValidatedForm } from "@/components/ui/validated-form";
import { useBotProtectionReady } from "@/hooks/use-bot-protection";
import { useAuth } from "@/hooks/use-auth";
import { api } from "@/lib/api";
import { toast } from "@/lib/toast";
import type { LoginResponse } from "@/types/auth";

export default function VerifyEmailPage() {
  const router = useRouter();
  const {
    pendingLoginChallenge: challenge,
    setPendingLoginChallenge,
    completeLogin,
  } = useAuth();
  const [code, setCode] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [now, setNow] = React.useState(Date.now);
  const [resendAt, setResendAt] = React.useState(() => Date.now() + 60_000);
  const verifyReady = useBotProtectionReady("/auth/email/verify");
  const resendReady = useBotProtectionReady("/auth/email/resend");
  const browserReady = verifyReady || resendReady;
  React.useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  const codeLength = challenge?.verificationCodeLength ?? 6;
  const expired =
    !!challenge?.verificationExpiresAt &&
    now >= challenge.verificationExpiresAt;
  const remaining = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const errorToastId = "email-verification-error";

  async function verify(event: React.FormEvent) {
    event.preventDefault();
    if (!challenge?.challengeToken || busy) return;
    setBusy(true);
    try {
      const response = await api.post<LoginResponse>(
        "/auth/email/verify",
        { challengeToken: challenge.challengeToken, code },
        { skipAuth: true },
      );
      setCode("");
      if (response.requiresTwoFactor) {
        setPendingLoginChallenge(response);
        const destination = new URLSearchParams(window.location.search).get(
          "returnTo",
        );
        router.replace(
          destination
            ? `/login?returnTo=${encodeURIComponent(destination)}`
            : "/login",
        );
      } else {
        setPendingLoginChallenge(null);
        await completeLogin(response);
      }
    } catch (error) {
      toast.error("Verification failed", {
        id: errorToastId,
        description:
          (error as Error).message || "Check your code and try again.",
      });
    } finally {
      setBusy(false);
    }
  }
  async function resend() {
    if (!challenge?.challengeToken || busy || remaining) return;
    setBusy(true);
    try {
      const response = await api.post<LoginResponse>(
        "/auth/email/resend",
        { challengeToken: challenge.challengeToken },
        { skipAuth: true },
      );
      setPendingLoginChallenge(response);
      setResendAt(Date.now() + (response.resendAfterSeconds ?? 60) * 1000);
      setCode("");
      toast.success("New code sent");
    } catch (error) {
      toast.error("Could not send code", {
        id: errorToastId,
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
          ? `Enter the code sent to ${challenge.verificationEmail}.`
          : "Sign in to request your verification code."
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
        <ValidatedForm
          presentation="default"
          errorToastId={errorToastId}
          onSubmit={verify}
          className="space-y-5"
        >
          <AuthField
            label="Verification code"
            icon={<Mail className="h-4 w-4" />}
            value={code}
            onChange={(event) =>
              setCode(
                event.target.value.replace(/\D/g, "").slice(0, codeLength),
              )
            }
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern={`[0-9]{${codeLength}}`}
            maxLength={codeLength}
            required
            autoFocus
          />
          <p role="status" className="text-sm text-muted-foreground">
            {expired
              ? "Your code has expired. Sign in again for a new code."
              : "Your code expires in 10 minutes. Check spam if it hasn’t arrived."}
          </p>
          <BotProtection
            path="/auth/email/verify"
            followUpPath="/auth/email/resend"
          />
          <Button
            type="submit"
            className="h-12 w-full rounded-xl"
            disabled={busy || expired || !browserReady}
            loading={busy}
          >
            Verify email
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="min-h-11 w-full rounded-xl"
            disabled={busy || expired || remaining > 0 || !browserReady}
            onClick={resend}
          >
            {remaining ? `Resend code in ${remaining}s` : "Resend code"}
          </Button>
        </ValidatedForm>
      ) : (
        <Button asChild className="h-12 w-full rounded-xl">
          <Link href="/login">Sign in</Link>
        </Button>
      )}
    </AuthFormWrapper>
  );
}
