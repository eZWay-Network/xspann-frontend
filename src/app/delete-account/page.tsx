import type { Metadata } from "next";
import { AppShell } from "@/components/common/app-shell";
import { ProtectedRoute } from "@/components/common/protected-route";
import { DeleteAccountPage } from "@/components/settings/delete-account-page";

export const metadata: Metadata = {
  title: "Account deletion — XPN social",
  description: "Request and confirm deletion of your XPN social account by email.",
};

export default function Page() {
  return (
    <AppShell>
      <ProtectedRoute>
        <DeleteAccountPage />
      </ProtectedRoute>
    </AppShell>
  );
}
