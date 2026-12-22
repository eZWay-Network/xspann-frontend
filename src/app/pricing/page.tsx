import { requireSubscriptions } from "@/lib/subscriptions.server";
import { AppShell } from "@/components/common/app-shell";
import { PricingPage } from "@/components/billing/pricing-page";

export default async function Page() {
  await requireSubscriptions();
  return <AppShell><PricingPage /></AppShell>;
}
