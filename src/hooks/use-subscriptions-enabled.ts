"use client";

import { useQuery } from "@tanstack/react-query";
import { subscriptionsEnabled } from "@/lib/subscriptions";
import { getPolicies } from "@/services/account";

export function useSubscriptionsEnabled() {
  const policies = useQuery({ queryKey: ["policies"], queryFn: getPolicies });
  return policies.isSuccess && subscriptionsEnabled(policies.data);
}
