"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Download, LoaderCircle, Mail, ReceiptText, ShieldCheck, Trash2 } from "lucide-react";
import { useSubscriptionsEnabled } from "@/hooks/use-subscriptions-enabled";
import { GoogleSignIn } from "@/components/forms/google-sign-in";
import { useAuth } from "@/components/common/auth-provider";
import { useTheme } from "@/components/common/theme-provider";
import { ApiError } from "@/services/api";
import { reauthenticate, requestDeletion } from "@/services/account";
import { cx } from "@/lib/format";

type ReauthMethod = "password" | "google";

export function DeletionSettingsPage({ googleClientId }: { googleClientId: string }) {
  const subscriptions = useSubscriptionsEnabled();
  const { theme } = useTheme();
  const { token, user, logout } = useAuth();
  const router = useRouter();
  const isDark = theme === "dark";
  const [method, setMethod] = useState<ReauthMethod>("password");
  const [password, setPassword] = useState("");
  const [googleToken, setGoogleToken] = useState("");
  const [mfaCode, setMfaCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const panelClass = isDark
    ? "border-violet-200/10 bg-[#151515]/92 text-white"
    : "border-zinc-200 bg-white text-zinc-950";
  const mutedClass = isDark ? "text-violet-100/55" : "text-zinc-500";

  async function handleDelete() {
    if (!token) return;
    const confirmed = window.confirm(
      "Request permanent account deletion? Access is revoked as soon as the request is accepted.",
    );
    if (!confirmed) return;

    setBusy(true);
    setError("");
    try {
      if (method === "password" && !password) throw new Error("Enter your current password.");
      if (method === "google" && !googleToken) throw new Error("Confirm your linked Google account first.");
      const credentials = {
        ...(method === "password" ? { password } : {}),
        ...(method === "google" ? { google_token: googleToken } : {}),
        ...(mfaCode ? { mfa_code: mfaCode } : {}),
      };
      const proof = await reauthenticate("delete_account", credentials, token);
      const response = await requestDeletion(proof.data.proof, token);
      const reference = response.data.reference;
      await logout();
      router.replace(`/account-deletion-requested?reference=${encodeURIComponent(reference)}`);
    } catch (caught) {
      setError(caught instanceof ApiError || caught instanceof Error ? caught.message : "Could not request deletion.");
      setBusy(false);
    }
  }

  return (
    <section className="page-content modern-scrollbar h-full overflow-y-auto px-5 sm:px-8">
      <div className="mx-auto max-w-4xl">
        <p className="text-sm font-semibold text-[var(--royal)]">Account safety</p>
        <h1 className="mt-1 text-3xl font-semibold">Delete your account</h1>
        <p className="mt-2 text-sm leading-6 text-[var(--muted)]">
          Permanently remove your XPN social account and the data attached to it. This cannot be undone, so read
          each step before you continue.
        </p>

        {user?.restricted_access && (
          <p className={cx("mt-5 rounded-xl border border-amber-500/20 bg-amber-500/10 p-4 text-sm", isDark ? "text-amber-300" : "text-amber-700")}>
            This account has restricted access. Deletion remains available to you.
          </p>
        )}

        <section className={cx("mt-7 rounded-2xl border p-6", panelClass)}>
          <h2 className="text-lg font-semibold">Before you delete</h2>
          <div className={cx("mt-4 grid gap-3", subscriptions ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
            <PreDeleteCard
              icon={<Download size={18} />}
              title="Export your data"
              body="Download a copy of your account data while you still can."
              href="/settings/privacy"
              linkLabel="Go to export"
              mutedClass={mutedClass}
            />
            {subscriptions && (
              <PreDeleteCard
                icon={<ReceiptText size={18} />}
                title="Stop renewals"
                body="Cancel an active paid plan first. Deletion does not issue refunds."
                href="/settings/billing"
                linkLabel="Manage billing"
                mutedClass={mutedClass}
              />
            )}
            <PreDeleteCard
              icon={<ShieldCheck size={18} />}
              title="See what we keep"
              body="Read how retention, deletion and your rights work."
              href="/privacy"
              linkLabel="Privacy Policy"
              mutedClass={mutedClass}
            />
          </div>
        </section>

        <section className={cx("mt-5 rounded-2xl border p-6", panelClass)}>
          <h2 className="text-lg font-semibold">What happens next</h2>
          <ol className="mt-4 space-y-3">
            {[
              "Confirm your identity with your current password or a fresh linked Google credential — and an MFA code if one is required for your account.",
              "Once the request is accepted, your session is revoked immediately and you are signed out of XPN social on every device.",
              "You are taken to a confirmation screen with your deletion reference. Keep it if you need to follow up.",
              "Account cleanup begins: your profile, posts, messages and other account data are scheduled for removal. Limited records are kept only where safety, fraud prevention or the law requires it.",
            ].map((step, index) => (
              <li key={step} className="flex gap-3 text-sm leading-6 text-[var(--muted)]">
                <span className={cx("mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold", isDark ? "bg-white/[0.07] text-violet-200" : "bg-violet-50 text-violet-700")}>
                  {index + 1}
                </span>
                {step}
              </li>
            ))}
          </ol>
        </section>

        <section className={cx("mt-5 rounded-2xl border p-6", panelClass)}>
          <h2 className="text-lg font-semibold">Confirm and delete</h2>
          <p className={cx("mt-1 text-sm", mutedClass)}>
            Reauthentication is required because deletion cannot be reversed.
          </p>

          <div className="mt-5 flex gap-2">
            <MethodButton active={method === "password"} onClick={() => setMethod("password")}>
              Password
            </MethodButton>
            {googleClientId && (
              <MethodButton active={method === "google"} onClick={() => setMethod("google")}>
                Google
              </MethodButton>
            )}
          </div>

          {method === "password" ? (
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Current password"
              className="studio-input mt-4 max-w-md"
            />
          ) : (
            <div className="mt-4 max-w-md">
              <GoogleSignIn
                clientId={googleClientId}
                isDark={isDark}
                onCredential={(credential) => {
                  setGoogleToken(credential);
                  setError("");
                }}
              />
            </div>
          )}

          <input
            value={mfaCode}
            onChange={(event) => setMfaCode(event.target.value.replace(/\D/g, "").slice(0, 6))}
            inputMode="numeric"
            placeholder="MFA code, if required"
            className="studio-input mt-3 max-w-md"
          />

          {error && (
            <p role="alert" className="mt-4 max-w-xl rounded-xl border border-rose-400/25 bg-rose-500/10 px-4 py-3 text-sm font-medium text-rose-500">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              disabled={busy || !token}
              onClick={() => void handleDelete()}
              className={cx(
                "inline-flex h-11 items-center gap-2 rounded-xl border border-pink-500/30 px-5 text-sm font-bold transition hover:bg-pink-500/10 disabled:cursor-not-allowed disabled:opacity-50",
                isDark ? "text-pink-400" : "text-pink-600",
              )}
            >
              {busy ? <LoaderCircle className="animate-spin" size={16} /> : <Trash2 size={16} />}
              {busy ? "Requesting deletion..." : "Delete my account"}
            </button>
            <Link
              href="/settings/privacy"
              className={cx("text-sm font-semibold text-[var(--royal)] transition hover:underline", busy && "pointer-events-none opacity-50")}
            >
              Not ready? Back to Privacy &amp; recovery
            </Link>
          </div>
        </section>

        <section className={cx("mt-5 mb-4 rounded-2xl border p-6", panelClass)}>
          <div className="flex items-start gap-3">
            <Mail size={18} className={cx("mt-0.5 shrink-0", isDark ? "text-violet-300" : "text-violet-600")} />
            <div>
              <h2 className="text-lg font-semibold">Confirm by email instead</h2>
              <p className={cx("mt-1 text-sm leading-6", mutedClass)}>
                If you cannot reauthenticate on this device, request a one-time confirmation token by email and
                paste it to confirm deletion.{" "}
                <Link href="/settings/delete-account" className="font-semibold text-[var(--royal)] hover:underline">
                  Open the account deletion page
                </Link>
                .
              </p>
            </div>
          </div>
        </section>
      </div>
    </section>
  );
}

function PreDeleteCard({
  icon,
  title,
  body,
  href,
  linkLabel,
  mutedClass,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  href: string;
  linkLabel: string;
  mutedClass: string;
}) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
      <span className="grid h-9 w-9 place-items-center rounded-lg bg-violet-500/10 text-[var(--royal)]">{icon}</span>
      <p className="mt-3 font-bold">{title}</p>
      <p className={cx("mt-1 text-sm leading-5", mutedClass)}>{body}</p>
      <Link href={href} className="mt-3 inline-block text-sm font-bold text-[var(--royal)] hover:underline">
        {linkLabel}
      </Link>
    </div>
  );
}

function MethodButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cx(
        "h-9 rounded-full px-4 text-sm font-semibold transition",
        active ? "bg-violet-600 text-white" : "bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--foreground)]",
      )}
    >
      {children}
    </button>
  );
}
