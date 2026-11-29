"use client";

import { ExternalLink, LoaderCircle } from "lucide-react";
import { useAuth } from "@/components/common/auth-provider";
import type { usePlanChange } from "@/hooks/use-plan-change";

export function PlanChangeStatus({ billing, busy = false }: { billing: ReturnType<typeof usePlanChange>; busy?: boolean }) {
  const { user } = useAuth();
  const { subscription, attempt, change, withdraw, error } = billing;
  const pending = subscription.data?.data.plan_change;
  const working = busy || change.isPending || withdraw.isPending;
  const target = (pending?.target_plan ?? attempt?.planCode ?? "").replaceAll("_", " ");

  if (!pending && !attempt && !error) return null;

  return <div className="space-y-3">
    {(pending || attempt) && <section role="status" className="rounded-2xl border border-violet-500/25 bg-violet-500/[0.07] p-5">
      <h2 className="font-semibold">{pending?.status === "scheduled" ? "Plan change scheduled" : "Plan change in progress"}</h2>
      <p className="mt-2 text-sm capitalize">{target}{pending ? ` · ${pending.status.replaceAll("_", " ")}` : " · awaiting confirmation"}</p>
      {pending?.effective_at && <p className="mt-1 text-sm text-[var(--muted)]">Effective date: {new Date(pending.effective_at).toLocaleString()}</p>}
      <p className="mt-2 text-sm text-[var(--muted)]">{pending?.status === "scheduled"
        ? "Your current plan stays active until renewal."
        : pending?.payment_url
          ? "Complete the payment to continue your upgrade. Your access changes only after payment is verified."
          : "We’re checking the plan change. Your current access is shown below. You can refresh its status here."}</p>
      {pending?.reference && <p className="mt-2 break-all text-xs text-[var(--muted)]">Reference: {pending.reference}</p>}
      <div className="mt-4 flex flex-wrap gap-3">
        {pending?.payment_url && !user?.restricted_access && !working && <a href={pending.payment_url} target="_blank" rel="noreferrer" className="primary-button">Complete upgrade payment <ExternalLink size={14} /></a>}
        {attempt && !pending && !user?.restricted_access && <button type="button" disabled={working} onClick={() => change.mutate(attempt)} className="primary-button">{change.isPending && <LoaderCircle size={15} className="animate-spin" />} Retry saved plan change</button>}
        <button type="button" disabled={subscription.isFetching || working} onClick={() => void subscription.refetch()} className="h-10 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold">Refresh status</button>
        {pending && <button type="button" disabled={working} onClick={() => withdraw.mutate()} className="h-10 rounded-xl border border-[var(--line)] px-4 text-sm font-semibold">{withdraw.isPending && <LoaderCircle size={15} className="mr-2 inline animate-spin" />} Withdraw pending change</button>}
      </div>
      <p className="mt-3 text-xs text-[var(--muted)]">Only unpaid upgrades and unapplied downgrades can be withdrawn.</p>
    </section>}
    {error && <p role="alert" className="rounded-xl border border-pink-500/20 bg-pink-500/10 p-4 text-sm text-pink-500">{error}</p>}
  </div>;
}
