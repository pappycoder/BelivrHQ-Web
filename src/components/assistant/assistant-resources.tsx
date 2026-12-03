"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, BookOpen, Mail, MessageCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { helpArticles } from "@/lib/help/catalog";
import { searchHelpArticles } from "@/lib/help/search";

const index = helpArticles.map(article => ({ ...article, searchText: article.summary }));

export function AssistantGuides({ close }: { close: () => void }) {
  const [query, setQuery] = useState("");
  const matches = searchHelpArticles(index, query);
  return <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
    <p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">THE HELP LIBRARY</p>
    <h3 className="text-lg font-semibold">A clear path through the everyday.</h3>
    <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Practical guides from the people who built BelivrHQ.</p>
    <div className="relative my-5"><Search aria-hidden="true" className="pointer-events-none absolute left-3 top-3.5 size-4 text-muted-foreground" /><input aria-label="Search assistant guides" placeholder="Search guides…" value={query} onChange={event => setQuery(event.target.value)} className="h-11 w-full rounded-xl border bg-background py-2 pl-10 pr-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-primary" /></div>
    <p role="status" className="mb-3 text-xs text-muted-foreground">{matches.length} guides</p>
    <div className="space-y-2">{matches.map(article => <Link key={article.slug} href={`/help/${article.slug}`} onClick={close} className="group flex gap-3 rounded-2xl border bg-card/60 p-4 transition-colors hover:border-primary/40 hover:bg-primary/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"><span className="grid size-9 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary"><BookOpen className="size-4" /></span><span className="min-w-0 flex-1"><span className="block text-sm font-semibold">{article.title}</span><span className="mt-1 block text-sm leading-relaxed text-muted-foreground">{article.summary}</span><span className="mt-2 block text-xs text-primary">{article.minutes} min read</span></span><ArrowUpRight className="mt-1 size-4 shrink-0 text-muted-foreground group-hover:text-primary" /></Link>)}</div>
    {!matches.length && <div className="rounded-2xl border border-dashed p-6 text-center"><BookOpen className="mx-auto mb-3 size-6 text-primary" /><p className="text-sm font-medium">No matching guides</p><p className="mt-2 text-sm text-muted-foreground">Try a broader search, or ask the assistant.</p><Button className="mt-4" variant="outline" onClick={() => setQuery("")}>Clear search</Button></div>}
  </div>;
}

export function AssistantSupport({ available, openChat, close }: { available: boolean; openChat: () => void; close: () => void }) {
  return <div className="min-h-0 flex-1 space-y-5 overflow-y-auto overscroll-contain p-5">
    <div><p className="mb-1 text-xs font-semibold uppercase tracking-wider text-primary">PEOPLE BEHIND THE PRODUCT</p><h3 className="text-lg font-semibold">When you need a human.</h3><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Choose the right next step for your question.</p></div>
    <div className="rounded-2xl border bg-primary/5 p-5"><span className="mb-4 grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary"><MessageCircle className="size-5" /></span><h4 className="font-semibold">Talk to BelivrHQ</h4><p className="mt-2 text-sm leading-relaxed text-muted-foreground">{available ? "Open a conversation with our support team. You may be asked to allow support chat in Cookie preferences first." : "Live chat is available to active church administrators. Your church administrator can contact our team on your behalf."}</p>{available && <Button className="mt-4 w-full" onClick={openChat}>Open live chat<ArrowUpRight className="size-4" /></Button>}</div>
    <div className="rounded-2xl border bg-card/60 p-5"><Mail className="mb-3 size-5 text-primary" /><h4 className="font-semibold">Send us an email</h4><p className="mt-2 text-sm leading-relaxed text-muted-foreground">Share what happened and where you got stuck. Keep passwords and sensitive church records out of your message.</p><Button asChild variant="outline" className="mt-4 w-full"><a href="mailto:tickets@churchos.p.tawk.email">Email support<ArrowUpRight className="size-4" /></a></Button></div>
    <p className="rounded-xl bg-muted/40 p-4 text-sm leading-relaxed text-muted-foreground">For staff permissions, branch assignments or access to church records, start with your church administrator.</p>
    <Button asChild variant="ghost" className="w-full"><Link href="/help" onClick={close}><BookOpen className="size-4" />Browse the full Help Centre</Link></Button>
  </div>;
}
