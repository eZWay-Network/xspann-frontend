"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useSubscriptionsEnabled } from "@/hooks/use-subscriptions-enabled";
import { AppShell } from "@/components/common/app-shell";
import { ProtectedRoute } from "@/components/common/protected-route";
import { useAuth } from "@/components/common/auth-provider";
import { useTheme } from "@/components/common/theme-provider";
import { UserAvatar } from "@/components/common/user-avatar";
import { ApiError } from "@/services/api";
import { changePassword, forgotPassword, resendVerificationEmail } from "@/services/auth";
import { getBlockedUsers, unblockUser } from "@/services/safety";
import { cx } from "@/lib/format";
import { queryKeys } from "@/lib/query-keys";
import type { PaginatedResponse, UserSummary } from "@/types/api";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { AtSign, Ban, ChevronRight, KeyRound, LoaderCircle, ShieldCheck, UserRound } from "lucide-react";

export default function SettingsPage() {
  return (
    <AppShell>
      <ProtectedRoute>
        <SettingsContent />
      </ProtectedRoute>
    </AppShell>
  );
}

function SettingsContent() {
  const subscriptions = useSubscriptionsEnabled();
  const { theme } = useTheme();
  const { token, user, refreshUser } = useAuth();
  const queryClient = useQueryClient();
  const isDark = theme === "dark";
  const [activeSection, setActiveSection] = useState<"account" | "blocked">("account");
  const [passwordDraft, setPasswordDraft] = useState({
    current_password: "",
    password: "",
    password_confirmation: "",
  });
  const [resetEmail, setResetEmail] = useState(user?.email ?? "");
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState<"verify" | "forgot" | "password" | null>(null);
  const [unblockingId, setUnblockingId] = useState<number | null>(null);
  const [blockedError, setBlockedError] = useState("");
  const blockedUsersQuery = useQuery({
    enabled: Boolean(token && user?.id && activeSection === "blocked"),
    queryKey: queryKeys.blockedUsers(user?.id ?? 0),
    queryFn: () => getBlockedUsers(token as string),
    staleTime: 30 * 1000,
  });
  const blockedUsers = blockedUsersQuery.data?.data ?? [];

  const panelClass = isDark
    ? "border-violet-200/10 bg-[#151515]/92 text-white"
    : "border-zinc-200 bg-white text-zinc-950";
  const mutedClass = isDark ? "text-violet-100/55" : "text-zinc-500";
  const rowBorderClass = isDark ? "border-white/10" : "border-zinc-200";
  const inputClass = isDark
    ? "border-white/10 bg-white/10 text-white placeholder:text-white/35 focus:border-violet-300/55"
    : "border-zinc-200 bg-white text-zinc-950 placeholder:text-zinc-400 focus:border-violet-500";

  async function handleResendVerification() {
    if (!user?.email) return;
    setStatus("");
    setError("");
    setSubmitting("verify");

    try {
      const response = await resendVerificationEmail(user.email);
      setStatus(response.data.message);
      await refreshUser().catch(() => undefined);
    } catch (caughtError) {
      setError(caughtError instanceof ApiError ? caughtError.message : "Could not send verification email.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleForgotPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus("");
    setError("");
    setSubmitting("forgot");

    try {
      const response = await forgotPassword({ email: resetEmail });
      setStatus(response.data.message);
    } catch (caughtError) {
      setError(caughtError instanceof ApiError ? caughtError.message : "Could not send reset link.");
    } finally {
      setSubmitting(null);
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!token) return;
    setStatus("");
    setError("");
    setSubmitting("password");

    try {
      const response = await changePassword(passwordDraft, token);
      setStatus(response.data.message);
      setPasswordDraft({ current_password: "", password: "", password_confirmation: "" });
    } catch (caughtError) {
      setError(caughtError instanceof ApiError ? caughtError.message : "Could not change password.");
    } finally {
      setSubmitting(null);
    }
  }

  function updatePasswordField(name: keyof typeof passwordDraft, value: string) {
    setPasswordDraft((current) => ({ ...current, [name]: value }));
  }

  async function handleUnblock(blockedUser: UserSummary) {
    if (!token || !user) return;

    setUnblockingId(blockedUser.id);
    setBlockedError("");

    try {
      await unblockUser(blockedUser.id, token);
      queryClient.setQueryData<PaginatedResponse<UserSummary>>(
        queryKeys.blockedUsers(user.id),
        (current) => current
          ? {
              ...current,
              data: current.data.filter((person) => person.id !== blockedUser.id),
              meta: { ...current.meta, total: Math.max(0, current.meta.total - 1) },
            }
          : current,
      );
      void queryClient.invalidateQueries({ queryKey: ["feed"] });
      void queryClient.invalidateQueries({ queryKey: ["discover-videos"] });
      void queryClient.invalidateQueries({ queryKey: ["profile", blockedUser.username] });
    } catch (caughtError) {
      setBlockedError(caughtError instanceof ApiError ? caughtError.message : "Could not unblock this account.");
    } finally {
      setUnblockingId(null);
    }
  }

  return (
    <section className={cx("page-content modern-scrollbar h-full overflow-y-auto px-5 sm:px-8", isDark ? "text-white" : "text-zinc-950")}>
      <div className="mx-auto grid max-w-6xl gap-4 lg:grid-cols-[356px_1fr]">
        <aside className={cx("rounded-lg border p-4", panelClass)}>
          <SettingsNavItem
            active={activeSection === "account"}
            icon={UserRound}
            label="Manage account"
            isDark={isDark}
            onSelect={() => setActiveSection("account")}
          />
          <SettingsNavItem
            active={activeSection === "blocked"}
            icon={ShieldCheck}
            label="Blocked accounts"
            isDark={isDark}
            onSelect={() => setActiveSection("blocked")}
          />
        </aside>

        <div className={cx("rounded-lg border px-6 py-7", panelClass)}>
          {activeSection === "account" ? (
            <>
          <h1 className="text-2xl font-semibold tracking-tight">Manage account</h1>

          <section className={cx("mt-7 border-b pb-6", rowBorderClass)}>
            <h2 className="mb-4 text-lg font-semibold">Account information</h2>
            <InfoRow label="Username" value={`@${user?.username ?? "unknown"}`} mutedClass={mutedClass} />
            <InfoRow label="Email" value={user?.email ?? "No email"} mutedClass={mutedClass} />
          </section>

          <section className={cx("border-b py-6", rowBorderClass)}>
            <h2 className="mb-4 text-lg font-semibold">{subscriptions ? "Privacy and billing" : "Account privacy"}</h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <Link href="/settings/privacy" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-violet-500/30"><p className="font-bold">Privacy & communication</p><p className={cx("mt-1 text-sm", mutedClass)}>Policies, preferences, data export and deletion.</p></Link>
              {subscriptions && <Link href="/settings/billing" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-violet-500/30"><p className="font-bold">Subscription & invoices</p><p className={cx("mt-1 text-sm", mutedClass)}>Plan status, receipts and renewal controls.</p></Link>}
              <Link href="/settings/delete-account" className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4 transition hover:border-violet-500/30"><p className="font-bold">Delete account</p><p className={cx("mt-1 text-sm", mutedClass)}>Export first, then permanently remove your account.</p></Link>
            </div>
          </section>

          <section className={cx("border-b py-6", rowBorderClass)}>
            <h2 className="mb-4 text-lg font-semibold">Email verification</h2>
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="font-bold">{user?.email_verified_at ? "Verified email" : "Verify your email"}</p>
                <p className={cx("mt-1 text-sm", mutedClass)}>
                  {user?.email_verified_at
                    ? "Your account email is verified."
                    : "Verification helps protect account recovery and security changes."}
                </p>
              </div>
              <button
                type="button"
                disabled={Boolean(user?.email_verified_at) || submitting === "verify"}
                onClick={() => void handleResendVerification()}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-[linear-gradient(135deg,var(--royal),var(--royal-bright))] px-4 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting === "verify" && <LoaderCircle className="animate-spin" size={16} />}
                Send email
              </button>
            </div>
          </section>

          <section className={cx("border-b py-6", rowBorderClass)}>
            <h2 className="mb-4 text-lg font-semibold">Password recovery</h2>
            <form className="grid gap-3 sm:grid-cols-[1fr_auto]" onSubmit={handleForgotPassword}>
              <label className="block">
                <span className={cx("mb-2 block text-sm font-bold", mutedClass)}>Recovery email</span>
                <input
                  value={resetEmail}
                  onChange={(event) => setResetEmail(event.target.value)}
                  type="email"
                  required
                  className={cx("h-11 w-full rounded-md border px-3 text-sm outline-none transition", inputClass)}
                />
              </label>
              <button
                type="submit"
                disabled={submitting === "forgot"}
                className={cx("mt-auto h-11 rounded-md border px-5 text-sm font-bold transition", isDark ? "border-white/10 bg-white/[0.06] text-white hover:bg-white/[0.12]" : "border-zinc-200 bg-zinc-100 text-zinc-800 hover:bg-violet-50")}
              >
                {submitting === "forgot" ? "Sending..." : "Send reset link"}
              </button>
            </form>
          </section>

          <section className="py-6">
            <h2 className="mb-4 text-lg font-semibold">Change password</h2>
            <form className="grid gap-4" onSubmit={handleChangePassword}>
              {[
                ["current_password", "Current password"],
                ["password", "New password"],
                ["password_confirmation", "Confirm new password"],
              ].map(([name, label]) => (
                <label key={name} className="block">
                  <span className={cx("mb-2 block text-sm font-bold", mutedClass)}>{label}</span>
                  <input
                    value={passwordDraft[name as keyof typeof passwordDraft]}
                    onChange={(event) => updatePasswordField(name as keyof typeof passwordDraft, event.target.value)}
                    type="password"
                    required
                    minLength={8}
                    className={cx("h-11 w-full rounded-md border px-3 text-sm outline-none transition", inputClass)}
                  />
                </label>
              ))}
              {(status || error) && (
                <p className={cx("rounded-md border px-3 py-2 text-sm font-medium", error ? "border-pink-200 bg-pink-50 text-pink-700" : "border-emerald-200 bg-emerald-50 text-emerald-700")}>
                  {error || status}
                </p>
              )}
              <button
                type="submit"
                disabled={submitting === "password"}
                className="inline-flex h-11 w-fit items-center justify-center gap-2 rounded-md bg-[linear-gradient(135deg,var(--royal),var(--royal-bright))] px-5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting === "password" && <LoaderCircle className="animate-spin" size={16} />}
                Save password
              </button>
            </form>
          </section>
            </>
          ) : (
            <>
              <div className="flex items-start gap-3">
                <span className={cx("mt-0.5 grid h-10 w-10 shrink-0 place-items-center rounded-full", isDark ? "bg-white/[0.07] text-violet-200" : "bg-violet-50 text-violet-700")}>
                  <Ban size={19} />
                </span>
                <div>
                  <h1 className="text-2xl font-semibold tracking-tight">Blocked accounts</h1>
                  <p className={cx("mt-2 max-w-2xl text-sm leading-6", mutedClass)}>
                    Blocked accounts cannot find your profile or interact with you. Unblocking does not restore previous follows.
                  </p>
                </div>
              </div>

              <section className="mt-7">
                <div className="grid gap-2">
                  {blockedUsersQuery.isLoading && (
                    <div className={cx("flex items-center gap-2 rounded-lg border px-4 py-4 text-sm font-semibold", rowBorderClass, mutedClass)}>
                      <LoaderCircle className="animate-spin" size={16} />
                      Loading blocked accounts...
                    </div>
                  )}

                  {blockedUsersQuery.isError && (
                    <div className="flex flex-col items-start gap-3 rounded-lg border border-rose-400/25 bg-rose-500/10 px-4 py-4 text-sm font-medium text-rose-500 sm:flex-row sm:items-center sm:justify-between">
                      <span>Could not load blocked accounts.</span>
                      <button type="button" onClick={() => void blockedUsersQuery.refetch()} className="font-bold underline underline-offset-4">Try again</button>
                    </div>
                  )}

                  {!blockedUsersQuery.isLoading && !blockedUsersQuery.isError && blockedUsers.map((blockedUser) => (
                    <div key={blockedUser.id} className={cx("flex items-center gap-3 rounded-lg border p-3", rowBorderClass, isDark ? "bg-white/[0.03]" : "bg-zinc-50")}>
                      <UserAvatar src={blockedUser.avatar} size={44} className="h-11 w-11" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold">@{blockedUser.username}</p>
                        {blockedUser.name && blockedUser.name !== blockedUser.username && <p className={cx("truncate text-sm", mutedClass)}>{blockedUser.name}</p>}
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleUnblock(blockedUser)}
                        disabled={unblockingId === blockedUser.id}
                        className={cx("inline-flex h-9 items-center gap-2 rounded-md border px-4 text-sm font-bold transition disabled:opacity-50", isDark ? "border-white/10 bg-white/[0.06] hover:bg-white/[0.12]" : "border-zinc-200 bg-white hover:bg-violet-50")}
                      >
                        {unblockingId === blockedUser.id && <LoaderCircle className="animate-spin" size={14} />}
                        Unblock
                      </button>
                    </div>
                  ))}

                  {!blockedUsersQuery.isLoading && !blockedUsersQuery.isError && !blockedUsers.length && (
                    <p className={cx("rounded-lg border px-4 py-10 text-center text-sm font-semibold", rowBorderClass, mutedClass)}>You have not blocked any accounts.</p>
                  )}

                  {blockedError && <p className="rounded-md border border-rose-400/25 bg-rose-500/10 px-3 py-2 text-sm font-medium text-rose-500">{blockedError}</p>}
                </div>
              </section>
            </>
          )}
        </div>
      </div>
    </section>
  );
}

function SettingsNavItem({
  active = false,
  icon: Icon,
  label,
  isDark,
  onSelect,
}: {
  active?: boolean;
  icon: typeof UserRound;
  label: string;
  isDark: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-current={active ? "page" : undefined}
      className={cx(
        "flex w-full items-center justify-between rounded-md px-4 py-3 text-left text-base font-bold transition",
        active
          ? isDark
            ? "text-[var(--royal-soft)]"
            : "text-[var(--royal)]"
          : isDark
            ? "text-violet-100/80 hover:bg-white/[0.05] hover:text-white"
            : "text-zinc-800 hover:bg-violet-50 hover:text-[var(--royal)]",
      )}
    >
      <span className="flex items-center gap-3">
        <Icon size={20} />
        {label}
      </span>
      {!active && <ChevronRight size={16} />}
    </button>
  );
}

function InfoRow({ label, value, mutedClass }: { label: string; value: string; mutedClass: string }) {
  return (
    <div className="flex items-center justify-between gap-4 py-2">
      <span className="flex items-center gap-2 font-bold">
        {label === "Email" ? <AtSign size={16} /> : <KeyRound size={16} />}
        {label}
      </span>
      <span className={cx("text-sm", mutedClass)}>{value}</span>
    </div>
  );
}
