"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Cookie, LockKeyhole, MessageCircle, Activity } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Switch } from "@/components/ui/switch";
import { COOKIE_SETTINGS_EVENT, readConsent, saveConsent, subscribeConsent, type CookieChoices } from "@/lib/cookie-consent";

export function CookieSettingsButton({ className }: { className?: string }) {
  return <button type="button" className={className} onClick={() => window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT))}>Cookie settings</button>;
}

export function CookiePreferences() {
  const [notice, setNotice] = useState(false);
  const [open, setOpen] = useState(false);
  const [choices, setChoices] = useState<CookieChoices>({ support: false, diagnostics: false, analytics: false });
  const [storageWarning, setStorageWarning] = useState(false);
  useEffect(() => {
    const sync = () => {
      const saved = readConsent();
      setNotice(!saved);
      setChoices({ support: saved?.support ?? false, diagnostics: saved?.diagnostics ?? false, analytics: saved?.analytics ?? false });
    };
    const show = () => { sync(); setOpen(true); };
    sync();
    const unsubscribe = subscribeConsent(sync);
    window.addEventListener(COOKIE_SETTINGS_EVENT, show);
    return () => { unsubscribe(); window.removeEventListener(COOKIE_SETTINGS_EVENT, show); };
  }, []);
  function commit(next: CookieChoices) {
    setStorageWarning(!saveConsent(next));
    setNotice(false);
    setOpen(false);
  }
  return <>
    {notice && !open && <section aria-label="Cookie choices" data-cookie-notice className="print:hidden fixed inset-x-0 bottom-0 z-[1900] flex max-h-[65dvh] w-full flex-col gap-4 overflow-y-auto border-t bg-card px-5 pt-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-card-foreground shadow-xl backdrop-blur-xl sm:flex-row sm:items-center sm:gap-8 sm:px-[5%] sm:pt-6 sm:pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <div className="min-w-0 flex-1"><div className="mb-2 flex items-center gap-2 font-semibold"><Cookie className="size-4 text-primary" />Your privacy, your choice</div>
        <p className="text-sm leading-relaxed text-muted-foreground">We use essential storage to keep the app working. Choose whether to allow support chat, analytics and optional diagnostics. <Link href="/privacy-policy#cookies" className="underline underline-offset-4">Privacy Policy</Link></p></div>
      <div className="flex shrink-0 flex-wrap items-center gap-2"><Button variant="outline" size="sm" onClick={() => commit({ support: false, diagnostics: false, analytics: false })}>Reject optional</Button><Button size="sm" className="min-h-11 px-5 font-semibold" onClick={() => commit({ support: true, diagnostics: true, analytics: true })}>Accept optional</Button><Button variant="ghost" size="sm" onClick={() => setOpen(true)}>Customize</Button></div>
    </section>}
    {storageWarning && <div role="status" className="fixed bottom-24 left-3 z-[1900] max-w-sm rounded-xl border bg-card p-4 text-sm shadow-lg">Your browser could not save your choices. They apply to this page session only.<Button variant="ghost" size="sm" onClick={() => setStorageWarning(false)}>Dismiss</Button></div>}
    <Dialog open={open} onOpenChange={setOpen}><DialogContent className="flex flex-col overflow-hidden sm:max-w-xl">
      <DialogHeader className="shrink-0"><div className="mb-1 flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary"><Cookie className="size-5" /></div><DialogTitle>Cookie preferences</DialogTitle><DialogDescription>Choose what you share. Optional services stay off until you allow them. You can change your choices anytime in Cookie settings.</DialogDescription></DialogHeader>
      <div className="min-h-0 space-y-4 overflow-y-auto">
      <div className="divide-y rounded-xl border bg-muted/20 px-4">
        <div className="flex items-start gap-3 py-4"><LockKeyhole className="mt-1 size-4 shrink-0 text-primary" /><div className="flex-1"><h3 className="text-sm font-semibold">Essential</h3><p className="mt-1 text-sm leading-relaxed text-muted-foreground">Sign-in, security, theme and your privacy choices. Always active so the app works.</p></div><span className="text-xs font-medium text-primary">Always on</span></div>
        {([{ key: "analytics", title: "Analytics", Icon: Activity, description: "Help us understand campaign visits, registration and checkout. No advertising pixels or form contents. Turning this off clears this tab’s campaign information." }, { key: "support", title: "Support chat", Icon: MessageCircle, description: "Allow Tawk.to to load for eligible administrators. It may store chat cookies and receive device information. Turning it off closes the chat." }, { key: "diagnostics", title: "Optional diagnostics", Icon: Activity, description: "Allow Sentry browser error and performance reports when configured, including masked replay if enabled. Essential server security logs are unaffected." }] as const).map(({ key, title, Icon, description }) => <div key={key} className="flex items-start gap-3 py-4"><Icon className="mt-1 size-4 shrink-0 text-primary" /><div className="flex-1"><label htmlFor={`cookie-${key}`} className="text-sm font-semibold">{title}</label><p id={`cookie-${key}-description`} className="mt-1 text-sm leading-relaxed text-muted-foreground">{description}</p></div><div className="flex min-h-11 min-w-11 items-center justify-end"><Switch id={`cookie-${key}`} aria-describedby={`cookie-${key}-description`} checked={choices[key]} onCheckedChange={value => setChoices(current => ({ ...current, [key]: value }))} /></div></div>)}
      </div>
      <p className="text-xs leading-relaxed text-muted-foreground">Choices are saved on this browser for 180 days. Settings apply separately on each device and domain. Removing optional permission does not erase information already sent to a provider. <Link href="/privacy-policy#cookies" className="underline underline-offset-4">Read our Privacy Policy</Link>.</p>
      </div>
      <div className="flex shrink-0 flex-wrap justify-end gap-2 border-t pt-4"><Button variant="outline" onClick={() => commit({ support: false, diagnostics: false, analytics: false })}>Reject optional</Button><Button variant="outline" onClick={() => commit({ support: true, diagnostics: true, analytics: true })}>Accept optional</Button><Button onClick={() => commit(choices)}>Save preferences</Button></div>
    </DialogContent></Dialog>
  </>;
}
