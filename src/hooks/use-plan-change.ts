"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/components/common/auth-provider";
import { checkoutAttemptMatches, isPlanChangePending, isStalePlanOfferError, planChangeAttemptResolved, planChangeBlockReason } from "@/lib/billing";
import { clearPlanChangeAttempt, getPlanChangeAttempt, parsePlanChangeAttempt, planChangeAttemptSnapshot, savePlanChangeAttempt, subscribePlanChangeAttempts } from "@/lib/plan-change-attempt";
import { ApiError } from "@/services/api";
import { cancelPlanChange, changeSubscriptionPlan, getStoredCheckoutAttempt, getSubscription } from "@/services/billing";
import type { SingleResponse, Subscription } from "@/types/api";

type PlanChangeInput = { planCode: string; offerVersion: string };

export function usePlanChange() {
  const { token, user } = useAuth();
  const userId = user?.id;
  const restricted = Boolean(user?.restricted_access);
  const client = useQueryClient();
  const [error, setError] = useState("");
  const snapshot = useSyncExternalStore(
    subscribePlanChangeAttempts,
    () => userId ? planChangeAttemptSnapshot(userId) : null,
    () => null,
  );
  const attempt = useMemo(() => userId ? parsePlanChangeAttempt(snapshot, userId) : null, [snapshot, userId]);
  const subscription = useQuery({
    queryKey: ["subscription", userId],
    enabled: Boolean(token && userId),
    queryFn: () => getSubscription(token!),
    refetchOnWindowFocus: "always",
  });
  const current = subscription.data?.data;
  const effectivePlan = current?.effective_plan;
  const paidThrough = current?.paid_through;
  const changeReference = current?.plan_change?.reference;
  const changeStatus = current?.plan_change?.status;
  const attemptKey = attempt?.key;
  const attemptResolved = planChangeAttemptResolved(attempt?.planCode, current);
  const pendingChange = isPlanChangePending(current?.plan_change);

  const refreshAccess = useCallback(() => {
    void client.invalidateQueries({ queryKey: ["invoices", userId] });
    if (!restricted) {
      void client.invalidateQueries({ queryKey: ["entitlements", userId] });
      void client.invalidateQueries({ queryKey: ["my-artist", userId] });
      void client.invalidateQueries({ queryKey: ["boost-balance", userId] });
      void client.invalidateQueries({ queryKey: ["boost-ledger", userId] });
    }
  }, [client, userId, restricted]);

  useEffect(() => {
    if (userId && effectivePlan) refreshAccess();
  }, [userId, effectivePlan, paidThrough, changeStatus, refreshAccess]);

  useEffect(() => {
    // Recover a lost mutation response once the server reports the pending change or verified target access.
    if (userId && attemptKey && attemptResolved) {
      clearPlanChangeAttempt(userId);
    }
  }, [userId, attemptKey, attemptResolved]);

  const refresh = subscription.refetch;
  // Poll briefly during payment/reconciliation; scheduled changes refresh on return or manually.
  useEffect(() => {
    if (!userId) return;
    const onVisible = () => {
      if (document.visibilityState === "visible") {
        void refresh();
        refreshAccess();
      }
    };
    document.addEventListener("visibilitychange", onVisible);
    let polls = 0;
    const timer = ((attemptKey && !attemptResolved) || (pendingChange && changeStatus !== "scheduled"))
      ? window.setInterval(() => {
        if (++polls >= 12) window.clearInterval(timer);
        if (document.visibilityState === "visible") void refresh();
      }, 5_000) : undefined;
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      window.clearInterval(timer);
    };
  }, [userId, attemptKey, attemptResolved, pendingChange, changeReference, changeStatus, refresh, refreshAccess]);

  const acceptResponse = (response: SingleResponse<Subscription>) => {
    client.setQueryData(["subscription", userId], response);
    if (userId) clearPlanChangeAttempt(userId);
    refreshAccess();
    setError("");
    void refresh();
  };

  const change = useMutation({
    mutationFn: async (input: PlanChangeInput) => {
      if (!token || !userId || restricted) throw new Error("Sign in with an unrestricted account to change plans.");
      if (getStoredCheckoutAttempt(userId)) throw new Error("Resolve your pending purchase before changing plans.");
      const existing = getPlanChangeAttempt(userId);
      if (existing && !checkoutAttemptMatches(existing, input.planCode, input.offerVersion)) {
        throw new Error("Retry or withdraw your saved plan change before choosing a different plan.");
      }
      if (!existing) {
        const blocked = planChangeBlockReason(client.getQueryData<SingleResponse<Subscription>>(["subscription", userId])?.data);
        if (blocked) throw new Error(blocked);
        if (!["artist_starter", "artist_pro"].includes(input.planCode) || !input.offerVersion) {
          throw new Error("Refresh the plan catalog before choosing a paid plan.");
        }
      }
      const saved = existing ?? { ...input, userId, key: crypto.randomUUID(), createdAt: new Date().toISOString() };
      // Save before the request; retries replay the exact key and terms even after a catalog update.
      savePlanChangeAttempt(saved);
      return changeSubscriptionPlan(saved.planCode, saved.offerVersion, saved.key, token);
    },
    onSuccess: acceptResponse,
    onError: (caught) => {
      if (caught instanceof ApiError && isStalePlanOfferError(caught)) {
        if (userId) clearPlanChangeAttempt(userId);
        void client.invalidateQueries({ queryKey: ["plans"] });
        setError("Plan terms changed. Review the refreshed offer before confirming again.");
      } else {
        setError(caught instanceof Error ? caught.message : "The plan change could not be confirmed. Retry the saved request.");
      }
      void refresh();
    },
  });
  const withdraw = useMutation({
    mutationFn: () => cancelPlanChange(token!),
    onSuccess: acceptResponse,
    onError: (caught) => {
      setError(caught instanceof Error ? caught.message : "The change could not be withdrawn. Please retry.");
      void refresh();
    },
  });

  return { subscription, attempt, change, withdraw, error, setError, refreshAccess };
}
