"use client";
import * as React from "react";
import Link from "next/link";
import { AuthFormWrapper } from "@/components/shared/auth-form-wrapper";
import { Button } from "@/components/ui/button";
import { api } from "@/lib/api";
import { getToastErrorMessage } from "@/lib/toast";

export default function ConfirmEmailPage() {
  const [token, setToken] = React.useState("");
  const [state, setState] = React.useState<
    "ready" | "busy" | "success" | "error"
  >("ready");
  const [message, setMessage] = React.useState("");
  React.useEffect(() => {
    const params = new URLSearchParams(window.location.hash.slice(1));
    const access = params.get("access_token");
    const type = params.get("type");
    // Remove provider credentials before making requests or rendering links.
    window.history.replaceState({}, "", window.location.pathname);
    if (access && type === "signup") setToken(access);
    else {
      setState("error");
      setMessage(
        "This confirmation link is invalid or expired. Sign in to request a fresh link.",
      );
    }
  }, []);
  async function confirm() {
    if (!token || state === "busy") return;
    setState("busy");
    try {
      await api.post("/auth/email/confirm", { token }, { skipAuth: true });
      setToken("");
      setState("success");
    } catch (error) {
      setState("error");
      setMessage(
        getToastErrorMessage(error, "Confirmation failed. Please request a new link."),
      );
    }
  }
  return (
    <AuthFormWrapper
      heading={state === "success" ? "Email confirmed" : "Confirm your email"}
      subtitle={
        state === "success"
          ? "Your email address has been verified. Sign in to continue."
          : "Complete your email confirmation to continue setting up your church."
      }
    >
      <div className="space-y-5">
        <p role="status">
          {state === "error"
            ? message
            : state === "success"
              ? "You can now sign in with your password. Your usual security checks still apply."
              : "Select Confirm email to finish. This does not sign you into your workspace."}
        </p>
        {state !== "success" && token && (
          <Button
            className="w-full"
            onClick={confirm}
            loading={state === "busy"}
          >
            Confirm email
          </Button>
        )}
        <Button asChild variant="outline" className="w-full">
          <Link href="/login">Continue to sign in</Link>
        </Button>
      </div>
    </AuthFormWrapper>
  );
}
