"use client";

import Link from "next/link";
import { Mail, MessageCircle, BookOpen, Bot, ArrowUpRight } from "lucide-react";
import { PageHeader, SectionCard } from "@/components/paper/section";
import { Button } from "@/components/ui/button";
import { useCurrentProfile } from "@/hooks/use-profile";
import { useSupportChat } from "@/components/support/support-chat-provider";
import { AssistantLauncher } from "@/components/assistant/assistant-launcher";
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
        title="A little clarity. A helping hand."
        description="Find your next step with the BelivrHQ assistant, practical guides and the people behind the product."
      />

      <section aria-labelledby="support-assistant-title" className="paper-card relative overflow-hidden rounded-3xl border border-primary/20 bg-primary/5 p-6 sm:p-8">
        <div aria-hidden="true" className="pointer-events-none absolute -right-12 -top-16 size-64 rounded-full bg-primary/10 blur-3xl" />
        <div className="relative grid items-center gap-6 sm:grid-cols-[auto_minmax(0,1fr)_auto]">
          <span className="grid size-16 place-items-center rounded-3xl border border-primary/20 bg-primary/10 text-primary"><Bot className="size-9" aria-hidden="true" /></span>
          <div><p className="mb-2 text-xs font-semibold uppercase tracking-wider text-primary">MEET YOUR WORKSPACE COMPANION</p><h2 id="support-assistant-title" className="text-2xl font-semibold">Less searching. A clearer next step.</h2><p className="mt-3 max-w-xl text-sm leading-relaxed text-muted-foreground">Understand a workflow, find the right guide or check your access. Ask BelivrHQ uses our product references, with AI assistance when available.</p><div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs font-medium text-primary"><span>Answers with references</span><span>Guidance for your access</span><span>One place for help</span></div></div>
          <AssistantLauncher />
        </div>
      </section>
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
            <ArrowUpRight className="size-4" />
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
