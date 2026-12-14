"use client";

import { ErrorState } from "@/components/shared/error-state";
import { notifyFormError } from "@/lib/form-errors";
import { getToastErrorMessage, toast } from "@/lib/toast";
import { ValidatedForm } from "@/components/ui/validated-form";

import { LoadingState } from "@/components/shared/loading-state";

import { BotProtection } from "@/components/shared/bot-protection";
import { useBotProtectionReady } from "@/hooks/use-bot-protection";

import * as React from "react";
import Link from "next/link";
import { CheckCircle } from "lucide-react";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { AuthField } from "@/components/shared/auth-field";
import { Button } from "@/components/ui/button";
import { useAcceptInvitation } from "@/hooks/use-auth";

export default function AcceptInvitationPage() {
  const [token, setToken] = React.useState("");
  const [ready, setReady] = React.useState(false);
  const [password, setPassword] = React.useState("");
  const [confirmation, setConfirmation] = React.useState("");
  const [invalidConfirmation, setInvalidConfirmation] = React.useState(false);
  const errorToastId = "invitation-form-error";
  const accept = useAcceptInvitation();
  const extracted = React.useRef(false);
  React.useEffect(() => {
    if (extracted.current) return;
    extracted.current = true;
    // Keep the bearer token out of HTTP requests/referrers and remove it from browser history.
    const hash = new URLSearchParams(window.location.hash.slice(1));
    setToken(hash.get("token_hash") || "");
    window.history.replaceState(null, "", window.location.pathname);
    setReady(true);
  }, []);
  const captchaReady = useBotProtectionReady("/auth/accept-invitation");
  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (password.length < 8) {
      notifyFormError(["Use at least 8 characters."], errorToastId);
      return;
    }
    if (password !== confirmation) {
      setInvalidConfirmation(true);
      notifyFormError(["Passwords do not match."], errorToastId);
      return;
    }
    setInvalidConfirmation(false);
    toast.dismiss(errorToastId);
    accept.mutate(
      { token, newPassword: password },
      {
        onError: (failure) =>
          toast.error("Unable to accept invitation", {
            id: errorToastId,
            description: getToastErrorMessage(
              failure,
              "Try again or request a new password link.",
            ),
          }),
      },
    );
  };
  return (
    <AuthFormWrapper
      heading={
        accept.isSuccess
          ? "You’re ready to join your team"
          : "Accept your invitation"
      }
      subtitle={
        accept.isSuccess ? undefined : "Set a password for your account."
      }
    >
      {!ready ? (
        <LoadingState
          label="Loading invitation"
          variant="form"
          rows={3}
          className="p-0 sm:p-0"
        />
      ) : accept.isSuccess ? (
        <div className="space-y-5 text-center">
          <CheckCircle className="mx-auto h-12 w-12 text-primary" />
          <p>Your password is set. Sign in to open your church workspace.</p>
          <Button asChild className="w-full">
            <Link href="/login">Sign In</Link>
          </Button>
        </div>
      ) : !token ? (
        <div className="space-y-4">
          <ErrorState
            title="Invitation unavailable"
            description="Open the link in your email or request a new one."
            action={
              <Button asChild>
                <Link href="/forgot-password">Request a password link</Link>
              </Button>
            }
          />
        </div>
      ) : (
        <ValidatedForm
          presentation="default"
          errorToastId={errorToastId}
          onSubmit={submit}
          className="space-y-5"
        >
          <AuthField
            label="Your Password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            disabled={accept.isPending}
          />
          <AuthField
            label="Confirm Password"
            type="password"
            autoComplete="new-password"
            value={confirmation}
            onChange={(e) => {
              setConfirmation(e.target.value);
              setInvalidConfirmation(false);
            }}
            aria-invalid={invalidConfirmation || undefined}
            required
            disabled={accept.isPending}
          />
          <p className="text-xs text-muted-foreground">
            Use at least 8 characters.
          </p>
          <BotProtection path="/auth/accept-invitation" />
          <Button
            type="submit"
            className="w-full"
            disabled={accept.isPending || !captchaReady}
          >
            {accept.isPending
              ? "Setting up your account..."
              : "Accept invitation & set password"}
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            <Link
              href="/forgot-password"
              className="text-primary hover:underline"
            >
              Invitation expired? Request a password link
            </Link>
          </p>
        </ValidatedForm>
      )}
    </AuthFormWrapper>
  );
}
