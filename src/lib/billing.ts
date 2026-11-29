import type { CheckoutStatus, Subscription, SubscriptionPlanChange } from "@/types/api";

export function planChangeState(change: SubscriptionPlanChange | null | undefined) {
  if (!change) return "none";
  if (change.status === "applied") return "applied";
  if (change.status === "cancelled" || change.status === "canceled") return "cancelled";
  // Unrecognized states remain blocked until the server confirms a terminal result.
  return "pending";
}

export function isPlanChangePending(change: SubscriptionPlanChange | null | undefined) {
  return planChangeState(change) === "pending";
}

export function planChangeAttemptResolved(planCode: string | undefined, subscription: Subscription | undefined) {
  if (!planCode || !subscription) return false;
  return isPlanChangePending(subscription.plan_change)
    ? subscription.plan_change?.target_plan === planCode
    : subscription.effective_plan === planCode;
}

export function planSelectionState(planCode: string, subscription: Subscription | undefined) {
  if (!subscription) return "unavailable";
  if (subscription.effective_plan === planCode) return "current";
  if (subscription.effective_plan !== "free") return "change";
  return "available";
}

export function planChangeBlockReason(subscription: Subscription | undefined, now = Date.now()) {
  if (!subscription) return "Checking current plan";
  if (isPlanChangePending(subscription.plan_change)) return "Plan change pending";
  if (subscription.renewal_pending) return "Subscription update pending";
  if (subscription.cancel_at_period_end) return "Resume renewal to change plans";
  if (subscription.status !== "active" || subscription.effective_plan === "free"
    || !subscription.paid_through || !(Date.parse(subscription.paid_through) > now)) {
    return "An active paid subscription is required";
  }
  return null;
}

export function isStalePlanOfferError(error: { status?: number; message?: string; errors?: Record<string, string[]> }) {
  return (error.status === 409 || error.status === 422)
    && (Boolean(error.errors?.offer_version) || /offer.*(changed|stale|version)|(?:changed|stale).*offer/i.test(error.message ?? ""));
}

export type CheckoutReconciliationState = "pending" | "reconciling" | "verified" | "terminal";

export function checkoutReconciliationState(status: CheckoutStatus): CheckoutReconciliationState {
  if (["expired", "cancelled", "failed"].includes(status.status)) return "terminal";
  if (status.status === "completed") return status.access_pending ? "reconciling" : "verified";
  return "pending";
}

export function checkoutAttemptMatches(
  attempt: { planCode: string; offerVersion: string } | null,
  planCode: string,
  offerVersion: string,
) {
  return Boolean(attempt && attempt.planCode === planCode && attempt.offerVersion === offerVersion);
}

export const checkoutPollDelays = [0, 1_000, 2_000, 4_000, 8_000, 8_000, 8_000, 8_000, 8_000];
