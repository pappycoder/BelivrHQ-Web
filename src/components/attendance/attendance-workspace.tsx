"use client";

import { useEffect, useState, type ReactNode } from "react";
import { ClipboardList, Info, Users } from "lucide-react";
import styles from "./attendance-workspace.module.css";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";

/** Both methods describe one gathering; neither is a prerequisite for the other. */
export function AttendanceWorkspace({
  name,
  scope,
  children,
  canSeeHeadcount = true,
  canSeePeople = true,
  peopleValue = "individual",
  headcountValue = "general",
  defaultValue,
  busy = false,
  sidebar,
  desk = false,
  peopleCount,
  peopleDescription = "Check in members and visitors by name.",
}: {
  name: string;
  scope: string;
  children: ReactNode;
  canSeeHeadcount?: boolean;
  canSeePeople?: boolean;
  peopleValue?: string;
  headcountValue?: string;
  defaultValue?: string;
  busy?: boolean;
  sidebar?: ReactNode;
  desk?: boolean;
  peopleCount?: number;
  peopleDescription?: string;
}) {
  const [value, setValue] = useState(
    defaultValue ?? (canSeePeople ? peopleValue : headcountValue),
  );
  useEffect(() => {
    if (
      canSeeHeadcount &&
      new URLSearchParams(window.location.search).get("tab") === "reported"
    )
      setValue(headcountValue);
  }, [canSeeHeadcount, headcountValue]);
  if (desk)
    return (
      <Tabs value={value} onValueChange={setValue} className={styles.desk}>
        <div className={styles.layout}>
          <section
            className={`paper-card ${styles.main}`}
            aria-label="Attendance workspace"
          >
            <header className={styles.header}>
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-2 font-display text-xl font-semibold">
                  {value === peopleValue
                    ? "Attendance roster"
                    : "Reported headcount"}
                  {value === peopleValue && peopleCount !== undefined && (
                    <span className={styles.count}>{peopleCount} {peopleCount === 1 ? "person" : "people"}</span>
                  )}
                </h2>
                <p className="mt-1 text-sm text-ink-muted">
                  {value === peopleValue
                    ? "Record people by name"
                    : "Record the room total"}
                </p>
              </div>
              <div className={styles.method}>
                <span className="mb-1 block text-xs font-medium text-ink-muted">
                  Attendance method
                </span>
                <TabsList
                  variant="default"
                  aria-label="Attendance method"
                  className={styles.switch}
                >
                  {canSeePeople && (
                    <TabsTrigger
                      value={peopleValue}
                      disabled={busy}
                      aria-label="Check in people"
                      className={styles.option}
                    >
                      <Users className="size-4" />
                      People
                    </TabsTrigger>
                  )}
                  {canSeeHeadcount && (
                    <TabsTrigger
                      value={headcountValue}
                      disabled={busy}
                      aria-label="Record headcount"
                      className={styles.option}
                    >
                      <ClipboardList className="size-4" />
                      Headcount
                    </TabsTrigger>
                  )}
                </TabsList>
              </div>
            </header>
            <p className={styles.hint}>
              <Info className="mt-0.5 size-4 shrink-0" />
              <span>
                {value === peopleValue
                  ? peopleDescription
                  : "Record the room total without selecting people."}{" "}
                Named check-ins and headcounts are saved separately, never added
                together.
              </span>
            </p>
            {children}
          </section>
          {sidebar}
        </div>
      </Tabs>
    );
  return (
    <Tabs value={value} onValueChange={setValue} className="min-w-0 space-y-4">
      <section
        className="paper-card rounded-2xl p-4 sm:p-5"
        aria-label="Attendance workspace"
      >
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-widest text-ink-faint">
              {scope} · Attendance
            </p>
            <h2 className="mt-1 break-words font-display text-lg font-semibold">
              {name}
            </h2>
          </div>
          <span className="rounded-full border border-line px-3 py-1 text-sm text-ink-muted">
            Choose either method
          </span>
        </div>
        <TabsList
          aria-label="Attendance method"
          className="grid h-auto w-full grid-cols-1 gap-3 overflow-visible bg-transparent p-0 group-data-[orientation=horizontal]/tabs:h-auto sm:grid-cols-2"
        >
          {canSeePeople && (
            <TabsTrigger
              disabled={busy}
              value={peopleValue}
              className="h-auto justify-start gap-3 whitespace-normal rounded-xl border border-line p-4 text-left data-[state=active]:border-brand data-[state=active]:bg-brand/10 data-[state=active]:shadow-none"
            >
              <Users className="size-5 shrink-0 text-brand" />
              <span>
                <span className="block text-sm font-semibold">
                  Check in people
                </span>
                <span className="mt-1 block text-sm font-normal leading-relaxed text-ink-muted">
                  Record members and visitors by name.
                </span>
              </span>
            </TabsTrigger>
          )}
          {canSeeHeadcount && (
            <TabsTrigger
              disabled={busy}
              value={headcountValue}
              className="h-auto justify-start gap-3 whitespace-normal rounded-xl border border-line p-4 text-left data-[state=active]:border-brand data-[state=active]:bg-brand/10 data-[state=active]:shadow-none"
            >
              <ClipboardList className="size-5 shrink-0 text-brand" />
              <span>
                <span className="block text-sm font-semibold">
                  Record headcount
                </span>
                <span className="mt-1 block text-sm font-normal leading-relaxed text-ink-muted">
                  Save the room total without selecting people.
                </span>
              </span>
            </TabsTrigger>
          )}
        </TabsList>
        <p className="mt-4 text-sm leading-relaxed text-ink-muted">
          Use either method independently. Named attendance and headcounts stay
          separate and are never added together. Attendance saved here applies
          only to this gathering and date.
        </p>
      </section>
      {children}
    </Tabs>
  );
}
