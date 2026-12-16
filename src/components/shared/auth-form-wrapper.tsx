"use client";
import { LegalNavigation } from "@/components/legal/legal-navigation";
import Link from "next/link";
import { Mail } from "lucide-react";
import { SUPPORT_EMAIL, supportEmailLink } from "@/lib/support";
import { motion } from "motion/react";
import { BrandLogo } from "@/components/shared/brand-logo";

interface AuthFormWrapperProps {
  heading: string;
  subtitle?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
}
export function AuthFormWrapper({
  heading,
  subtitle,
  children,
  footer,
}: AuthFormWrapperProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="space-y-7"
    >
      <Link
        href="/"
        aria-label="BelivrHQ home"
        className="mx-auto flex w-fit items-center gap-2 text-lg font-semibold lg:hidden"
      >
        <BrandLogo wordmarkClassName="h-11 w-auto" />
      </Link>
      <div className="space-y-3">
        <h1 className="text-3xl font-semibold tracking-[-.04em] sm:text-4xl">
          {heading}
        </h1>
        {subtitle && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
        )}
      </div>
      {children}
      {footer && (
        <div className="pt-2 text-center text-sm text-muted-foreground">
          {footer}
        </div>
      )}
      <div className="text-center">
        <p className="mb-2 text-xs text-muted-foreground">
          Need help with your account?
        </p>
        <a
          className="inline-flex min-h-11 max-w-full items-center justify-center gap-3 rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 text-left text-primary transition-colors hover:border-primary/40 hover:bg-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
          href={supportEmailLink("BelivrHQ account help")}
        >
          <Mail aria-hidden="true" className="size-5 shrink-0" />
          <span className="min-w-0">
            <span className="block text-sm font-semibold">Contact us</span>
            <span className="block break-all text-xs">{SUPPORT_EMAIL}</span>
          </span>
        </a>
      </div>
      <LegalNavigation className="justify-center pt-3 text-muted-foreground" />
    </motion.div>
  );
}
