import { requireSubscriptions } from "@/lib/subscriptions.server";
import { AppShell } from "@/components/common/app-shell";
import { ProtectedRoute } from "@/components/common/protected-route";
import { BillingSettings } from "@/components/billing/billing-settings";

export default async function Page() {
  await requireSubscriptions();
  return <AppShell><ProtectedRoute><BillingSettings /></ProtectedRoute></AppShell>;
}
