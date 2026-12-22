import Link from "next/link";
import { LandingHeader } from "@/components/landing/landing-header";

const legalLinks = [
  { href: "/privacy", label: "Privacy Policy" },
  { href: "/terms", label: "Terms of Service" },
  { href: "/settings/deletion", label: "Account deletion" },
];

export function LegalPage({
  subscriptions,
  eyebrow,
  title,
  updated,
  intro,
  children,
}: {
  subscriptions: boolean;
  eyebrow: string;
  title: string;
  updated: string;
  intro: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main className="min-h-dvh bg-[var(--background)] text-[var(--foreground)]">
      <LandingHeader subscriptions={subscriptions} />
      <article className="mx-auto w-full max-w-3xl px-5 py-12 sm:px-8">
        <p className="text-sm font-semibold text-[var(--royal)]">{eyebrow}</p>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-3 text-sm text-[var(--muted)]">Last updated {updated}</p>
        <p className="mt-6 text-base leading-7 text-[var(--muted)]">{intro}</p>

        <nav aria-label="Legal documents" className="mt-7 flex flex-wrap gap-2">
          {legalLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-[var(--line)] bg-[var(--surface)] px-4 py-1.5 text-xs font-semibold text-[var(--muted)] transition hover:border-violet-500/35 hover:text-[var(--foreground)]"
            >
              {link.label}
            </Link>
          ))}
        </nav>

        <div className="mt-10 space-y-10">{children}</div>
      </article>

      <footer className="border-t border-[var(--line)] px-5 py-8 text-sm text-[var(--muted)] sm:px-8">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <p>© 2026 XPN social. Music, people and stories in motion.</p>
          <nav aria-label="Footer" className="flex flex-wrap gap-5">
            <Link href="/feed">Explore</Link>
            <Link href="/artists">Artists</Link>
            {subscriptions && <Link href="/pricing">Plans</Link>}
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/settings/deletion">Account deletion</Link>
          </nav>
        </div>
      </footer>
    </main>
  );
}

export function LegalSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="mt-3 space-y-3 text-sm leading-6 text-[var(--muted)] [&_b]:text-[var(--foreground)] [&_a]:font-semibold [&_a]:text-[var(--royal)]">
        {children}
      </div>
    </section>
  );
}
