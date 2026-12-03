import type { Metadata } from "next";
import { AppShell } from "@/components/common/app-shell";
import { ProtectedRoute } from "@/components/common/protected-route";
import { DeletionSettingsPage } from "@/components/settings/deletion-settings-page";

export const metadata: Metadata = {
  title: "Delete account — XPN social",
  description: "Review, export and permanently delete your XPN social account.",
};

export default function Page() {
  return (
    <AppShell>
      <ProtectedRoute>
        <DeletionSettingsPage googleClientId={process.env.GOOGLE_CLIENT_ID ?? ""} />
      </ProtectedRoute>
    </AppShell>
  );
}
