"use client";
import { GlassDisclosure } from "@/components/shared/glass-disclosure";

import { FormActions } from "@/components/shared/form-actions";

import { formatStatusLabel } from "@/lib/status-label";



import { LoadingState } from "@/components/shared/loading-state";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUp, ArrowUpRight, Bot, BookOpen, CheckCircle2, MessageCircle, RotateCcw, ShieldCheck } from "lucide-react";
import { AssistantGuides, AssistantSupport } from "./assistant-resources";
import { navTrail } from "@/lib/paper-nav";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Textarea } from "@/components/ui/textarea";
import { api } from "@/lib/api";
import { useAuth } from "@/hooks/use-auth";
import { useCurrentProfile } from "@/hooks/use-profile";
import { usePermissions } from "@/hooks/use-permissions";
import { useSupportChat } from "@/components/support/support-chat-provider";
import { authorizationScopeKey } from "@/lib/authorization-cache";
import { checkRule, matchRoutePermission } from "@/lib/route-permissions";
import { featureForPath } from "@/lib/plan-features";
import { getToastErrorMessage } from "@/lib/toast";
import type { CurrentProfile } from "@/hooks/use-profile";

interface Reply {
  answer: string; mode: "ai" | "guides"; notice?: string; knowledgeVersion: string;
  sources: { id: string; title: string; path?: string }[];
  navigation: { title: string; path: string; trail: string }[];
  access: { label: string; status: string; detail: string }[];
}
interface Context {
  mode: "ai" | "guides";
  scope: { roles: string[]; location: string; plan: string; subscriptionActive: boolean };
  limits: { churchDailyQuestions: number; userDailyQuestions: number; resetTimezone: string };
}
interface Turn { id: number; question: string; reply?: Reply; error?: string; }
const SUGGESTIONS = ["Explain this page", "What can I access on this page?", "How do I approve form submissions?", "How do table display controls work?"];

type Launcher = "header" | "floating" | "card";

export function AskBelivrHQ({ launcher = "header", hideLauncher = false }: { launcher?: Launcher; hideLauncher?: boolean }) {
  const { isAuthenticated } = useAuth();
  const { data: profile, isError } = useCurrentProfile();
  const { ready } = usePermissions();
  if (!isAuthenticated || !ready || isError || !profile || profile.status !== "active") return null;
  return <AssistantPanel key={authorizationScopeKey(profile) + JSON.stringify(profile.role)} profile={profile} launcher={launcher} hideLauncher={hideLauncher} />;
}
function AssistantPanel({ profile, launcher, hideLauncher }: { profile: CurrentProfile; launcher: Launcher; hideLauncher: boolean }) {
  const [open, setOpen] = useState(false);
  const externalTrigger = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (launcher !== "floating") return;
    const show = () => { externalTrigger.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; setOpen(true); };
    window.addEventListener("belivrhq:open-assistant", show);
    return () => window.removeEventListener("belivrhq:open-assistant", show);
  }, [launcher]);
  const [tab, setTab] = useState("assistant");
  const [context, setContext] = useState<Context | null>(null);
  const [contextError, setContextError] = useState("");
  const [contextAttempt, setContextAttempt] = useState(0);
  const [question, setQuestion] = useState("");
  const [turns, setTurns] = useState<Turn[]>([]);
  const [pending, setPending] = useState(false);
  const sequence = useRef(0);
  const active = useRef<AbortController | null>(null);
  const end = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const page = matchRoutePermission(pathname)?.prefix ?? "/home";
  const { canAny } = usePermissions();
  const trail = navTrail(pathname);
  const pageLabel = trail.leaf?.title ?? trail.module?.title ?? "Your workspace";
  const { available, openChat, setChatSuppressed } = useSupportChat();

  useEffect(() => {
    if (!open) return;
    setChatSuppressed(true);
    return () => setChatSuppressed(false);
  }, [open, setChatSuppressed]);

  useEffect(() => () => { active.current?.abort(); }, []);
  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    setContextError(""); setContext(null);
    const timeout = window.setTimeout(() => {
      controller.abort();
      setContext(null);
      setContextError("BelivrHQ took too long to verify assistant access. Please retry.");
    }, 15000);
    api.get<Context>("/assistant/context", { signal: controller.signal }).then(value => {
      if (!value || !["ai", "guides"].includes(value.mode) || !value.scope || !value.limits)
        throw new Error("BelivrHQ couldn’t load assistant access. Please retry.");
      if (!controller.signal.aborted) setContext(value);
    }).catch(error => {
      if (!controller.signal.aborted) { setContext(null); setContextError(getToastErrorMessage(error, "We couldn’t verify assistant access. Please retry.")); }
    }).finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, [open, contextAttempt]);
  useEffect(() => { end.current?.scrollIntoView({ block: "nearest", behavior: "smooth" }); }, [turns, pending, tab]);

  function safeNavigation(path: string) {
    if (!path.startsWith("/") || path.startsWith("//") || /[?#[\]\\\u0000-\u001f]/.test(path)) return false;
    const rule = matchRoutePermission(path);
    if (!rule || rule.prefix !== path || !checkRule(rule, canAny)) return false;
    const feature = featureForPath(path) ?? (/^\/departments(?:\/|$)/.test(path) ? "groups" : undefined);
    return !feature || profile.planFeatures?.includes(feature) === true;
  }
  async function send(text = question) {
    const cleaned = text.trim();
    if (!context || pending || active.current || cleaned.length === 0 || cleaned.length > 1200) return;
    const id = ++sequence.current;
    const controller = new AbortController();
    active.current = controller;
    const history = turns.filter(turn => turn.reply).slice(-3).map(turn => turn.question.slice(0, 600));
    setTurns(previous => [...previous.slice(-19), { id, question: cleaned }]);
    setQuestion(""); setPending(true);
    const timeout = window.setTimeout(() => {
      if (active.current !== controller) return;
      controller.abort(); active.current = null;
      setPending(false); setQuestion(cleaned);
      setTurns(previous => previous.map(turn => turn.id === id ? { ...turn, error: "BelivrHQ took too long to answer. Your question is saved below; please try again." } : turn));
    }, 35000);
    try {
      const reply = await api.post<Reply>("/assistant/message", { question: cleaned, page, history }, { signal: controller.signal });
      if (!controller.signal.aborted) setTurns(previous => previous.map(turn => turn.id === id ? { ...turn, reply } : turn));
    } catch (error) {
      if (!controller.signal.aborted) {
        setTurns(previous => previous.map(turn => turn.id === id ? { ...turn, error: getToastErrorMessage(error, "We couldn’t answer that question. Please try again.") } : turn));
        setQuestion(cleaned);
      }
    } finally {
      window.clearTimeout(timeout);
      if (active.current === controller) { active.current = null; setPending(false); }
    }
  }
  function reset() {
    active.current?.abort(); active.current = null;
    setPending(false); setTurns([]); setQuestion("");
  }
  return <Sheet open={open} onOpenChange={setOpen}>
    <SheetTrigger asChild><Button hidden={hideLauncher} variant={launcher === "card" ? "default" : "outline"} size={launcher === "header" ? "sm" : "default"} aria-label="Ask BelivrHQ" data-support-launcher={launcher === "floating" ? true : undefined} className={launcher === "floating" ? "fixed bottom-[calc(env(safe-area-inset-bottom)+4.5rem)] right-4 z-30 h-12 gap-2.5 rounded-full border-primary/25 bg-card/95 p-1.5 pr-4 text-foreground shadow-xl backdrop-blur-xl transition-transform hover:-translate-y-0.5 md:bottom-6 md:right-5" : launcher === "card" ? "h-11 gap-2 rounded-xl px-5" : "gap-2 border-primary/25"}>
      <span className={launcher === "floating" ? "grid size-9 shrink-0 place-items-center rounded-full bg-primary text-primary-foreground" : "contents"}><Bot className={launcher === "floating" ? "size-5" : "size-4"} aria-hidden="true" /></span><span className={launcher === "header" ? "hidden lg:inline" : "text-left"}>Ask BelivrHQ{launcher === "floating" && <span className="block text-xs font-normal text-muted-foreground">Assistant & help</span>}</span>
    </Button></SheetTrigger>
    <SheetContent onCloseAutoFocus={event => { if (externalTrigger.current?.isConnected) { event.preventDefault(); externalTrigger.current.focus(); externalTrigger.current = null; } }} data-assistant-panel data-paper-root className="inset-y-auto bottom-4 right-4 z-[2000] h-[min(780px,calc(100dvh-2rem))] w-[min(480px,calc(100vw-2rem))] gap-0 overflow-hidden rounded-3xl border p-0 max-sm:inset-0 max-sm:h-dvh max-sm:w-full max-sm:rounded-none sm:max-w-[480px]" aria-describedby="ask-belivrhq-description">
      <SheetHeader className="shrink-0 gap-3 border-b p-5 pr-12">
        <div className="flex items-center gap-3"><span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary"><Bot className="size-6" aria-hidden="true" /></span><div><SheetTitle>Ask BelivrHQ</SheetTitle><p className="mt-1 text-xs font-medium text-primary">Your workspace companion</p></div></div>
        <SheetDescription id="ask-belivrhq-description">Answers, practical guides and a helping hand, all in one place.</SheetDescription>
      </SheetHeader>
      <div className="shrink-0 px-5 py-3"><div role="tablist" aria-label="Assistant and help" className="grid grid-cols-3 gap-1 rounded-xl border bg-muted/50 p-1">{[{id:"assistant",label:"Assistant",Icon:Bot},{id:"guides",label:"Guides",Icon:BookOpen},{id:"support",label:"Support",Icon:MessageCircle}].map(({id,label,Icon}) => <button key={id} type="button" role="tab" id={`assistant-tab-${id}`} aria-selected={tab===id} aria-controls={`assistant-panel-${id}`} tabIndex={tab===id?0:-1} onClick={() => setTab(id)} onKeyDown={event => { const ids=["assistant","guides","support"]; const next=event.key==="ArrowRight"?(ids.indexOf(tab)+1)%3:event.key==="ArrowLeft"?(ids.indexOf(tab)+2)%3:event.key==="Home"?0:event.key==="End"?2:-1;if(next>=0){event.preventDefault();setTab(ids[next]);document.getElementById(`assistant-tab-${ids[next]}`)?.focus();}}} className={`flex min-h-10 items-center justify-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tab===id?"bg-primary text-primary-foreground shadow-sm":"text-muted-foreground hover:bg-background hover:text-foreground"}`}><Icon className="size-4" aria-hidden="true" />{label}</button>)}</div></div>
      {tab === "guides" && <div role="tabpanel" id="assistant-panel-guides" aria-labelledby="assistant-tab-guides" className="flex min-h-0 flex-1"><AssistantGuides close={() => setOpen(false)} /></div>}
      {tab === "support" && <div role="tabpanel" id="assistant-panel-support" aria-labelledby="assistant-tab-support" className="flex min-h-0 flex-1"><AssistantSupport available={available} close={() => setOpen(false)} openChat={() => { setOpen(false); window.setTimeout(() => { setChatSuppressed(false); openChat(); },0); }} /></div>}
      {tab === "assistant" && <div role="tabpanel" id="assistant-panel-assistant" aria-labelledby="assistant-tab-assistant" className="flex min-h-0 flex-1 flex-col">
        <div className="shrink-0 border-b px-5 pb-3 text-sm text-muted-foreground">
          <p className="flex items-center gap-2 text-xs font-medium"><ShieldCheck className="size-3.5 text-primary" />{context?.mode === "ai" ? "AI assisted" : "Product guidance"}<span aria-hidden="true">·</span><span className="truncate">{pageLabel}</span></p>
          <p className="mt-1 text-xs">{context?.scope.location ?? "Checking your access"} · Guidance only. Cannot read or change church records.</p>
          {context?.mode === "ai" && <p className="mt-2 text-xs leading-relaxed">Your question and selected product guidance are sent to OpenAI. Keep questions general; avoid personal records, passwords and secrets.</p>}
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 py-5" role="log" aria-label="BelivrHQ assistant conversation" aria-live="polite" aria-relevant="additions text">
          {contextError ? <div role="alert" className="space-y-3 rounded-xl border p-4 text-sm"><p>{contextError}</p><Button variant="outline" size="sm" onClick={() => setContextAttempt(value => value + 1)}>Retry assistant</Button><p><Link href="/help" onClick={() => setOpen(false)} className="underline">Open Help Centre</Link></p></div> : !context ? <LoadingState label="Checking your access" variant="detail" className="p-0 sm:p-0" /> : turns.length === 0 ? <div className="space-y-5">
            <div className="rounded-2xl border border-primary/15 bg-primary/5 p-5"><span className="mb-4 grid size-12 place-items-center rounded-2xl bg-primary/10 text-primary"><Bot className="size-7" /></span><h3 className="font-semibold">What would you like to understand?</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Find a page, understand your access, or get steps for a BelivrHQ workflow. Answers include their references.</p></div>
            <div className="grid gap-2 sm:grid-cols-2">{SUGGESTIONS.map(suggestion => <Button key={suggestion} variant="outline" className="h-auto justify-start whitespace-normal rounded-xl px-3 py-3 text-left text-sm" onClick={() => void send(suggestion)}>{suggestion}<ArrowUpRight className="ml-auto size-4 shrink-0 text-primary" /></Button>)}</div>
          </div> : <div className="space-y-6">{turns.map(turn => <article key={turn.id} className="space-y-3">
            <p className="ml-8 break-words rounded-2xl rounded-tr-sm bg-primary px-4 py-3 text-sm text-primary-foreground">{turn.question}</p>
            {turn.error && <p role="alert" className="rounded-xl border border-destructive/30 p-3 text-sm">{turn.error}</p>}
            {turn.reply && <div className="space-y-3">
              <p className="text-sm font-semibold uppercase tracking-wide text-muted-foreground">{turn.reply.mode === "ai" ? "AI-assisted answer" : "Verified BelivrHQ guidance"}</p>
              {turn.reply.notice && <p role="status" className="rounded-lg bg-muted p-3 text-sm">{turn.reply.notice}</p>}
              <p className="whitespace-pre-wrap break-words text-sm leading-7">{turn.reply.answer}</p>
              {turn.reply.access.length > 0 && <GlassDisclosure  className="" title="Verified access checks"><ul className="mt-3 space-y-3">{turn.reply.access.map((item, index) => <li key={index} className="text-sm"><p className="flex items-start gap-2 font-medium"><CheckCircle2 className="mt-0.5 size-3 shrink-0" /><span className="break-all">{item.label} · {formatStatusLabel(item.status)}</span></p><p className="mt-1 leading-5 text-muted-foreground">{item.detail}</p></li>)}</ul></GlassDisclosure>}
              {turn.reply.navigation.filter(item => safeNavigation(item.path)).length > 0 && <div className="flex flex-wrap gap-2">{turn.reply.navigation.filter(item => safeNavigation(item.path)).map(item => <Button key={item.path} asChild variant="outline" size="sm"><Link href={item.path} onClick={() => setOpen(false)} title={item.trail}>Open {item.title}</Link></Button>)}</div>}
              {turn.reply.sources.length > 0 && <div className="space-y-2 border-t pt-3"><p className="flex items-center gap-1.5 text-sm font-medium"><BookOpen className="size-3" />References</p>{turn.reply.sources.map(source => source.path && /^\/help(?:\/[a-z0-9-]+)?$/.test(source.path) ? <Link key={source.id} href={source.path} onClick={() => setOpen(false)} className="block text-sm leading-5 text-primary underline underline-offset-2">{source.title}</Link> : <p key={source.id} className="text-sm leading-5 text-muted-foreground">{source.title} · BelivrHQ product reference</p>)}</div>}
            </div>}
          </article>)}</div>}
          {pending && <LoadingState label="Finding your next step" variant="detail" className="mt-4 rounded-2xl border bg-muted/20" />}
          <div ref={end} />
        </div>
        <form data-paper-form-fields className="shrink-0 space-y-2 border-t bg-background/80 p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" onSubmit={event => { event.preventDefault(); void send(); }}>
          <label htmlFor="belivrhq-question" className="sr-only">Your BelivrHQ question</label>
          <Textarea rows={2} id="belivrhq-question" aria-describedby="belivrhq-question-hint" value={question} onChange={event => setQuestion(event.target.value)} maxLength={1200} placeholder="Ask about BelivrHQ…" disabled={!context || pending} className="max-h-28 min-h-16 resize-none" onKeyDown={event => { if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); void send(); } }} />
          <div id="belivrhq-question-hint" className="text-sm text-muted-foreground">{!context ? (contextError ? "Retry assistant access to send a question." : <LoadingState label="Checking access before you can send" variant="inline" />) : pending ? <LoadingState label="Waiting for an answer" variant="inline" /> : question.trim().length === 0 ? "Type a question to send." : "Press Enter to send, or Shift+Enter for a new line."}</div>
          <FormActions placement="inline"><Button type="button" variant="ghost" size="sm" onClick={reset} disabled={!turns.length}><RotateCcw className="size-3.5" />New conversation</Button><Button type="submit" size="sm" disabled={!context || pending || question.trim().length === 0} aria-label="Send BelivrHQ question"><ArrowUp className="size-4" />Send</Button></FormActions>
          <p className="text-xs leading-relaxed text-muted-foreground">{context?.mode === "ai" ? `Daily AI allowance: up to ${context.limits.userDailyQuestions} per person, ${context.limits.churchDailyQuestions} per church. Subject to availability.` : "Answers include BelivrHQ product references."}</p>
          <p className="sr-only">Conversation stays in this tab and clears when your access changes.</p>
        </form>
      </div>}
    </SheetContent>
  </Sheet>;
}
