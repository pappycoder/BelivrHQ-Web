"use client";
import Link from "next/link";
import { ArrowUpRight, HardDrive, RefreshCw, LockKeyhole } from "lucide-react";
import { useChurchUsage } from "@/hooks/use-church-usage";
import { PageHeader } from "@/components/paper/section";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { PageQueryError } from "@/components/shared/page-query-error";
import { formatRecordDate } from "@/lib/record-date";
import type { UsageResource } from "@/types/usage";

const integer = new Intl.NumberFormat("en");
const planLabel = (plan: string) =>
  plan.charAt(0).toUpperCase() + plan.slice(1);
function amount(value: number, kind: string) {
  if (kind !== "bytes") return integer.format(value);
  if (value >= 1e9) return `${Number((value / 1e9).toFixed(2))} GB`;
  if (value >= 1e6) return `${Number((value / 1e6).toFixed(2))} MB`;
  return `${integer.format(value)} bytes`;
}
function UsageRow({ item, plan }: { item: UsageResource; plan: string }) {
  const limited = item.included && item.limit >= 0;
  const full = item.status === "reached" || item.status === "over_limit";
  const warning = full || item.status === "approaching";
  return (
    <li
      className="border-t border-line px-5 py-4"
      data-usage-resource={item.key}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <p className="font-medium">{item.label}</p>
          {!item.included ? (
            <p className="mt-1 text-sm text-ink-soft">
              Not included in your {planLabel(plan)} plan. Upgrade to{" "}
              {planLabel(item.upgradePlan)} to access this feature.
            </p>
          ) : (
            <p className="num mt-1 text-sm text-ink-soft">
              <strong className="text-ink">
                {amount(item.used, item.kind)}
              </strong>{" "}
              /{" "}
              {item.limit === -1 ? "Unlimited" : amount(item.limit, item.kind)}
              {item.kind === "monthly"
                ? " this subscription month"
                : item.kind === "per_record"
                  ? " maximum fields on a form"
                  : ""}
            </p>
          )}
          {item.kind === "records" && item.used > 0 && (
            <p className="mt-1 text-xs text-ink-faint">
              {integer.format(Math.max(0, item.used - item.archived))}{" "}
              unarchived · {integer.format(item.archived)} archived · all
              retained records count
            </p>
          )}
          {!item.included && item.used > 0 && (
            <p className="mt-1 text-xs text-ink-faint">
              {amount(item.used, item.kind)} retained from previous usage.
            </p>
          )}
          {item.resetAt && item.included && (
            <p className="mt-1 text-xs text-ink-faint">
              Resets {formatRecordDate(new Date(item.resetAt))}
            </p>
          )}
        </div>
        {!item.included ? (
          <Link
            href="/subscription"
            className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-brand"
          >
            Upgrade <ArrowUpRight size={15} />
          </Link>
        ) : (
          <span
            className={`rounded-full border px-3 py-1 text-xs ${warning ? "border-amber-500/40 text-amber-700 dark:text-amber-300" : "border-line text-ink-soft"}`}
          >
            {item.status === "unlimited"
              ? "Unlimited"
              : item.status === "over_limit"
                ? "Over plan limit"
                : full
                  ? "Limit reached"
                  : warning
                    ? "Approaching limit"
                    : "Included"}
          </span>
        )}
      </div>
      {limited && (
        <div
          className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted"
          role="progressbar"
          aria-label={`${item.label} usage`}
          aria-valuenow={Math.min(item.used, item.limit)}
          aria-valuemin={0}
          aria-valuemax={item.limit || 1}
          aria-valuetext={`${amount(item.used, item.kind)} of ${amount(item.limit, item.kind)}`}
        >
          <div
            className={`h-full rounded-full ${warning ? "bg-amber-500" : "bg-brand"}`}
            style={{
              width: `${item.limit ? Math.min(100, (item.used / item.limit) * 100) : 100}%`,
            }}
          />
        </div>
      )}
      {full && (
        <p className="mt-2 text-sm text-ink-soft">
          Upgrade your plan to add more.{" "}
          <Link
            href="/subscription"
            className="font-medium text-brand underline underline-offset-4"
          >
            Upgrade plan
          </Link>
        </p>
      )}
    </li>
  );
}
export default function TotalUsagePage() {
  const query = useChurchUsage();
  if (!query.accessReady) return <Skeleton className="h-64 rounded-2xl" />;
  if (!query.allowed)
    return (
      <div className="paper-card rounded-2xl p-8">
        <LockKeyhole className="mb-3" />
        <h1 className="font-display text-2xl">
          Total Usage is for church administrators
        </h1>
        <p className="mt-2 text-ink-soft">
          Contact your church administrator to review usage or upgrade your
          church plan.
        </p>
      </div>
    );
  if (query.isError) return <PageQueryError title="Total Usage" />;
  if (!query.data) return <Skeleton className="h-64 rounded-2xl" />;
  const data = query.data;
  const storage = data.resources.find((item) => item.key === "storage")!;
  const groups = [...new Set(data.resources.map((item) => item.group))];
  return (
    <div className="space-y-6">
      <PageHeader
        title="Total Usage"
        description="Your church’s records, monthly allowances, and available features."
        actions={
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              onClick={() => void query.refetch()}
              aria-label="Refresh usage"
            >
              <RefreshCw size={16} />
            </Button>
            <Button asChild>
              <Link href="/subscription">
                Upgrade plan <ArrowUpRight size={16} />
              </Link>
            </Button>
          </div>
        }
      />
      <div className="grid gap-4 md:grid-cols-3" data-tour-usage-summary>
        <div className="paper-card rounded-2xl p-5">
          <p className="rule-label">Current plan</p>
          <p className="mt-2 font-display text-2xl">{planLabel(data.plan)}</p>
          <p className="mt-2 text-sm text-ink-soft">
            {data.active
              ? "Active subscription"
              : data.readOnly
                ? "Expired · viewing only"
                : "Subscription inactive"}
          </p>
          <Link
            href="/settings/billing"
            className="mt-3 inline-flex min-h-11 items-center text-sm text-brand"
          >
            Manage subscription →
          </Link>
        </div>
        <div className="paper-card rounded-2xl p-5">
          <p className="rule-label">Subscription month</p>
          <p className="mt-2 font-medium">
            {formatRecordDate(new Date(data.periodStart))} –{" "}
            {formatRecordDate(new Date(data.periodEnd))}
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Monthly allowances reset each subscription month, including on
            annual billing.
          </p>
        </div>
        <div className="paper-card rounded-2xl p-5">
          <p className="rule-label flex items-center gap-2">
            <HardDrive size={15} /> Uploaded storage
          </p>
          <p className="num mt-2 font-display text-2xl">
            {amount(storage.used, "bytes")}{" "}
            <span className="text-base text-ink-faint">
              /{" "}
              {storage.limit === -1
                ? "Unlimited"
                : amount(storage.limit, "bytes")}
            </span>
          </p>
          <p className="mt-2 text-sm text-ink-soft">
            Includes {amount(data.storageReserved, "bytes")} reserved for
            uploads. Recent upload links can reserve storage for up to three hours. External media links use no uploaded storage.
          </p>
        </div>
      </div>
      <div className="rounded-2xl border border-line bg-muted/30 px-5 py-4 text-sm leading-relaxed text-ink-soft">
        Usage is shared across all church locations. Archived records still
        count toward your record limits. Monthly usage is retained when records
        are removed. Message and call provider charges apply separately.
      </div>
      <div className="grid items-start gap-5 xl:grid-cols-2" data-tour-usage-resources>
        {groups.map((group) => (
          <section
            className="paper-card overflow-hidden rounded-2xl"
            key={group}
            aria-label={group}
          >
            <h2 className="px-5 py-4 font-display text-lg font-semibold">
              {group}
            </h2>
            <ul>
              {data.resources
                .filter((item) => item.group === group)
                .map((item) => (
                  <UsageRow key={item.key} item={item} plan={data.plan} />
                ))}
            </ul>
          </section>
        ))}
      </div>
      <section className="paper-card rounded-2xl p-5">
        <h2 className="font-display text-lg font-semibold">
          Other plan services
        </h2>
        <ul className="mt-3 space-y-3">
          {data.capabilities.map((item) => (
            <li
              key={item.key}
              className="flex flex-wrap justify-between gap-2 text-sm"
            >
              <span className="capitalize">
                {item.key.replaceAll("_", " ")}
              </span>
              <span>
                {item.included ? (
                  "Included"
                ) : (
                  <Link href="/subscription" className="text-brand">
                    Not included · Upgrade to Network
                  </Link>
                )}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
