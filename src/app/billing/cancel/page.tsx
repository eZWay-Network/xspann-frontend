import { requireSubscriptions } from "@/lib/subscriptions.server";
import { Suspense } from "react";
import { AppShell } from "@/components/common/app-shell";
import { ProtectedRoute } from "@/components/common/protected-route";
import { CheckoutResult } from "@/components/billing/checkout-result";

export default async function Page() {
  await requireSubscriptions();
  return <AppShell><ProtectedRoute><Suspense><CheckoutResult cancelled /></Suspense></ProtectedRoute></AppShell>;
}
