import "server-only";

import { redirect } from "next/navigation";
import { subscriptionsEnabled } from "@/lib/subscriptions";
import { API_URL } from "@/services/api";

export async function getSubscriptionsEnabled() {
  try {
    const url = new URL(API_URL.replace(/\/$/, "") + "/policies", process.env.API_BACKEND_URL);
    const response = await fetch(url, {
      cache: "no-store",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(3000),
    });
    return response.ok && subscriptionsEnabled(await response.json());
  } catch {
    // A missing or unreachable policy endpoint must never enable sales.
    return false;
  }
}

export async function requireSubscriptions() {
  if (!(await getSubscriptionsEnabled())) redirect("/feed");
}
