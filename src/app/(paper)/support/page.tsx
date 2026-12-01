"use client";

import Link from "next/link";
import { Mail, MessageCircle, BookOpen, Sparkles } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/paper/section";
import { Button } from "@/components/ui/button";
import { useCurrentProfile } from "@/hooks/use-profile";
import { useSupportChat } from "@/components/support/support-chat-provider";
import { number } from "@/lib/paper/format";

/**
 * Support — the Paper desk. The Tawk widget (when configured) owns the
 * floating bubble; this page is the calm front door: live chat, the help
 * centre, and the honest email fallback.
 */
export default function SupportPage() {
  const { data: profile } = useCurrentProfile();
  const { available, openChat } = useSupportChat();

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Support"
        title="We&apos;re a message away."
        description="Real humans, in-app chat, and a help centre written by the people who built this."
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <SectionCard eyebrow="Live chat" title="Talk to a human" className="lg:col-span-1">
          <p className="text-sm leading-relaxed text-ink-soft">
            {available
              ? "Open a conversation with our team. If support chat is off, you can allow it in Cookie preferences first."
              : "Live chat is available to active church administrators. You can reach the same team by email."}
          </p>
          {available && <Button className="mt-4 h-10 w-full gap-2 rounded-lg text-sm" onClick={openChat}>
            <MessageCircle className="size-4" /> Open live chat
          </Button>}
        </SectionCard>

        <SectionCard eyebrow="Help centre" title="Answers before questions" className="lg:col-span-1">
          <p className="text-sm leading-relaxed text-ink-soft">
            Twenty articles on members, attendance, giving, events and more. Search without signing in.
          </p>
          <Button asChild variant="outline" className="mt-4 h-10 w-full gap-2 rounded-lg border-line text-sm">
            <Link href="/help">
              <BookOpen className="size-4" /> Browse the help centre
            </Link>
          </Button>
        </SectionCard>

        <SectionCard eyebrow="Email" title="The quiet fallback" className="lg:col-span-1">
          <p className="text-sm leading-relaxed text-ink-soft">
            Chat not your style? Every message finds the same team, with a thread to keep.
          </p>
          <Button
            asChild
            variant="outline"
            className="mt-4 h-10 w-full gap-2 rounded-lg border-line text-sm"
          >
            <a href="mailto:tickets@churchos.p.tawk.email">
              <Mail className="size-4" /> Email support
            </a>
          </Button>
        </SectionCard>
      </div>

      <div className="paper-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center gap-3">
          <span className="grid size-9 place-items-center rounded-xl bg-brand-soft text-brand">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">
              {profile?.firstName ? `${profile.firstName}, the desk is open.` : "The desk is open."}
            </p>
            <p className="mt-0.5 text-xs text-ink-faint">
              Administrators get the live widget; everyone can reach the email thread. Our target for the first reply is {number(1)} working day.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
