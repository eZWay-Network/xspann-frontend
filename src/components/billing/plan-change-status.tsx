"use client";

import { ExternalLink, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/common/auth-provider";
import type { usePlanChange } from "@/hooks/use-plan-change";
import { isPlanChangePending, planChangeAttemptResolved, planChangeState } from "@/lib/billing";

export function PlanChangeStatus({ billing, busy = false }: { billing: ReturnType<typeof usePlanChange>; busy?: boolean }) {
  const { user } = useAuth();
  const { subscription, change, withdraw, error } = billing;
  const current = subscription.data?.data;
  const attempt = planChangeAttemptResolved(billing.attempt?.planCode, current) ? null : billing.attempt;
  // A new saved request takes precedence over a historical completed change.
  const record = isPlanChangePending(current?.plan_change) || !attempt ? current?.plan_change : null;
  const state = planChangeState(record);
  const pending = state === "pending";
  const working = busy || change.isPending || withdraw.isPending;
  const target = (record?.target_plan ?? attempt?.planCode ?? "").replaceAll("_", " ");
  const heading = state === "applied" ? "Plan change completed"
    : state === "cancelled" ? "Plan change withdrawn"
      : record?.status === "scheduled" ? "Plan change scheduled" : "Plan change in progress";
  const message = state === "applied" ? "Your plan change has been applied. No further payment action is needed for this change."
    : state === "cancelled" ? "This plan change was withdrawn. Your current subscription details show your access."
      : record?.status === "scheduled" ? "Your current plan stays active until renewal."
        : record?.payment_url ? "Complete the payment to continue your upgrade. Your access changes only after payment is verified."
          : "We’re checking the plan change. You can refresh its status here.";

  if (!record && !attempt && !error) return null;

  return <div className="space-y-3">
    {(record || attempt) && <section role="status" className={`rounded-2xl border p-5 ${state === "applied" ? "border-emerald-500/25 bg-emerald-500/[0.07]" : "border-violet-500/25 bg-violet-500/[0.07]"}`}>
      <h2 className="font-semibold">{heading}</h2>
      <p className="mt-2 text-sm capitalize">{target}{record ? ` · ${record.status.replaceAll("_", " ")}` : " · awaiting confirmation"}</p>
      {record?.effective_at && state !== "cancelled" && <p className="mt-1 text-sm text-[var(--muted)]">Effective date: {new Date(record.effective_at).toLocaleString()}</p>}
      <p className="mt-2 text-sm text-[var(--muted)]">{message}</p>
      {record?.reference && <p className="mt-2 break-all text-xs text-[var(--muted)]">Reference: {record.reference}</p>}
      {(pending || attempt) && <div className="mt-4 flex flex-wrap gap-3">
        {pending && record?.payment_url && !user?.restricted_access && !working && <a href={record.payment_url} target="_blank" rel="noreferrer" className="primary-button">Complete upgrade payment <ExternalLink size={14} /></a>}
        {attempt && !pending && !user?.restricted_access && <button type="button" disabled={working} onClick={() => change.mutate(attempt)} className="primary-button">{change.isPending && <LoaderCircle size={15} className="animate-spin" />} Retry saved plan change</button>}
        <button type="button" disabled={subscription.isFetching || working} onClick={() => void subscription.refetch()} className="h-10 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold">Refresh status</button>
        {pending && <button type="button" disabled={working} onClick={() => withdraw.mutate()} className="h-10 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold">{withdraw.isPending && <LoaderCircle size={15} className="mr-2 inline animate-spin" />} Withdraw pending change</button>}
      </div>}
      {pending && <p className="mt-3 text-xs text-[var(--muted)]">Only unpaid upgrades and unapplied downgrades can be withdrawn.</p>}
    </section>}
    {error && <p role="alert" className="rounded-xl border border-pink-500/20 bg-pink-500/10 p-4 text-sm text-pink-500">{error}</p>}
  </div>;
}
