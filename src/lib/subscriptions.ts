import type { PolicyCatalog, SingleResponse } from "@/types/api";

export function subscriptionsEnabled(response?: SingleResponse<PolicyCatalog> | null) {
  return response?.data?.subscription_enabled === true;
}
