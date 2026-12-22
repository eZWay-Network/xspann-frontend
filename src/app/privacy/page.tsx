import type { Metadata } from "next";
import { getSubscriptionsEnabled } from "@/lib/subscriptions.server";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Privacy Policy — XPN social",
  description:
    "How XPN social collects, uses, shares and protects your information, and the controls you have over it.",
};

export default async function PrivacyPage() {
  const subscriptions = await getSubscriptionsEnabled();
  return (
    <LegalPage
      subscriptions={subscriptions}
      eyebrow="Legal"
      title="Privacy Policy"
      updated="December 3, 2026"
      intro={
        <>
          This Privacy Policy explains how XPN social (&ldquo;XPN&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;)
          collects, uses, shares and protects information when you use our website, applications and related
          services (the &ldquo;Service&rdquo;). It also describes the choices and controls available to you.
          It applies together with our{" "}
          <Link href="/terms" className="font-semibold text-[var(--royal)]">
            Terms of Service
          </Link>
          .
        </>
      }
    >
      <LegalSection title="Information we collect">
        <p>
          We collect information you provide, information created as you use the Service, and limited technical
          information needed to run the Service securely.
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Account and enrollment.</b> Username, email, your password (stored only in hashed form), date of
            birth (used to confirm eligibility), the policy versions you accept, email verification status, and,
            if you choose it, your linked Google account for sign-in.
          </li>
          <li>
            <b>Profile.</b> Display name, avatar and bio. If you create an artist profile: stage name, profile
            slug, bio, location, genres, links and your directory-listing choice.
          </li>
          <li>
            <b>Content you create.</b> Videos, original or library audio, captions and hashtags, playlists,
            comments and reactions, announcements, direct messages and share records.
          </li>
          <li>
            <b>Activity and interactions.</b> Likes, saves, follows, blocks, reports, notification activity,
            artist update preferences and message read states.
          </li>
          <li>
            <b>Communication choices.</b> Whether you allow direct messages, enable artist updates and message
            alerts, and mute new conversations.
          </li>
          {subscriptions && (
            <li>
              <b>Billing.</b> Your plan, subscription status, renewal history and invoices. Payments are processed
              by Stripe; XPN social does not store your full card number.
            </li>
          )}
          <li>
            <b>Promotions.</b> If you run campaigns as an artist: drafts, schedules{subscriptions && ", offer acceptances"} and
            advertising-rights declarations.
          </li>
          <li>
            <b>Technical.</b> Session token and expiry stored in your browser, information used to secure your
            session, local preferences such as your theme choice, and standard server logs.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="How we use information">
        <p>We use the information we collect to:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Provide, maintain and improve the Service — feeds, search, profiles, uploads, messaging, playlists and artist tools.</li>
          <li>Personalize discovery, such as your For You and Following feeds and search results.</li>
          <li>Authenticate you, refresh expiring sessions and protect your account, including reauthentication for sensitive actions and optional multi-factor authentication.</li>
          <li>Moderate the community: process reports, apply moderation decisions, handle appeals and enforce our rules.</li>
          <li>Send service communications and, where you opted in, marketing messages, and deliver artist updates you subscribed to.</li>
          <li>{subscriptions ? "Process subscriptions, collect payments and prevent fraud." : "Prevent fraud."}</li>
          <li>Run the promotions you create and measure their delivery.</li>
          <li>Comply with legal obligations and protect the rights, safety and property of our members and XPN social.</li>
        </ul>
      </LegalSection>

      <LegalSection title="Legal bases for processing">
        <p>
          Where data protection law applies, we rely on: <b>performance of a contract</b> to deliver the Service
          you signed up for; <b>your consent</b> for optional marketing and artist updates, which you can withdraw
          at any time; <b>legitimate interests</b> for security, fraud prevention, service improvement and community
          safety; and <b>legal obligation</b> where the law requires us to retain or disclose information.
        </p>
      </LegalSection>

      <LegalSection title="How we share information">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Other members.</b> Content you publish and the profile details you choose to show are visible to
            others according to your visibility settings — public, followers-only or private. Direct messages are
            visible only to the conversation participants.
          </li>
          <li>
            <b>Service providers.</b> Vendors that host the Service, process media, deliver email, power Google
            sign-in,{subscriptions && " process payments through Stripe,"} or send realtime notifications process information on our
            behalf and only for those purposes.
          </li>
          <li>
            <b>Legal requirements.</b> When we believe disclosure is required by law or in response to a lawful
            request, or to prevent fraud, abuse or threats to safety.
          </li>
          <li>
            <b>Business transfers.</b> If XPN social is involved in a merger, acquisition or asset sale, your
            information may be transferred as part of that transaction. We will notify you before your information
            becomes subject to a different privacy policy.
          </li>
          <li>
            <b>With your direction.</b> We share information when you choose to connect a service or complete an
            action that requires it.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="Your choices and rights">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Visibility.</b> Choose the audience for each video you post — public, followers-only or private —
            and change it later from My Posts.
          </li>
          <li>
            <b>Blocking and reporting.</b> Block accounts from any profile or from Settings → Blocked accounts,
            and report content or people you believe break the rules.
          </li>
          <li>
            <b>Communication preferences.</b> Control direct messages, artist updates, message alerts and muted
            conversations in <Link href="/settings/privacy">Settings → Privacy</Link>.
          </li>
          <li>
            <b>Access and export.</b> Request a copy of your account data from{" "}
            <Link href="/settings/privacy">Settings → Privacy</Link>. Export requests require reauthentication,
            and the download link expires after a limited time.
          </li>
          <li>
            <b>Correction.</b> Update your avatar, name, username and bio from your profile at any time.
          </li>
          <li>
            <b>Deletion.</b> Delete your account from <Link href="/settings/deletion">Settings → Delete account</Link>{" "}
            or request it by email from the <Link href="/settings/delete-account">account deletion page</Link>. See &ldquo;Data retention and
            deletion&rdquo; below for what happens next.
          </li>
          <li>
            <b>Moderation appeals.</b> If a moderation decision affects your account, you can submit an appeal and
            check your report status from Settings → Privacy.
          </li>
          <li>
            <b>Policy records.</b> Review the current policy versions you have accepted from Settings → Privacy.
          </li>
        </ul>
        <p>
          Depending on where you live, you may also have the right to request access to, correction or deletion of
          your personal information, to restrict or object to certain processing, and to data portability. You can
          exercise these rights using the tools above or by contacting us. We may need to verify your identity
          before responding.
        </p>
      </LegalSection>

      <LegalSection title="Data retention and deletion">
        <p>
          We keep your information for as long as your account is active so the Service works as you expect. Export
          archives are available only until their stated expiry and can be regenerated on request.
        </p>
        <p>
          When a deletion request is accepted, your session is revoked immediately and you are signed out. Your
          account then moves into cleanup, and you receive a deletion reference on the confirmation screen. We may
          retain limited records afterwards where required by law, to prevent fraud, to resolve disputes, or to
          enforce our agreements — for example, {subscriptions && "billing records and "}moderation history.
        </p>
      </LegalSection>

      <LegalSection title="Security">
        <p>
          We protect information with encrypted transport, hashed passwords, expiring sessions that are refreshed
          automatically, and purpose-limited reauthentication for sensitive actions such as data export and account
          deletion. Optional multi-factor authentication adds another step. Sessions are cleared on logout or when a
          token is no longer valid. No method of transmission or storage is completely secure, so please look after
          your credentials and tell us right away if you suspect unauthorized access.
        </p>
      </LegalSection>

      <LegalSection title="Cookies and local storage">
        <p>
          The Service uses essential browser storage to function: your session data so you stay signed in, your
          theme preference (<code className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs">xspann-theme</code>
          ), {subscriptions ? "the" : "and the"} progress of a pending data export (<code className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs">xpn-export-request:*</code>
          ){subscriptions && <>, and an in-flight billing checkout (<code className="rounded bg-[var(--surface)] px-1.5 py-0.5 text-xs">xpn-billing-checkout-attempt*</code>)</>}.
          These are used for essential functions and continuity, not for third-party advertising profiles.
        </p>
      </LegalSection>

      <LegalSection title="Age requirements">
        <p>
          The Service is not directed to anyone below the minimum age shown during registration, which is enforced
          from our published policy catalog — currently 18 or older for the pilot. If you believe a minor has
          provided us with personal information, contact us and we will remove it.
        </p>
      </LegalSection>

      <LegalSection title="Third-party services and links">
        <p>
          The Service integrates with Google for sign-in{subscriptions && ", Stripe for payments,"} and other providers that support
          realtime delivery and the music catalog. Artist profiles and posts may also contain links to external
          sites, such as music or merchandise pages. Those third parties process information under their own
          privacy policies, which we encourage you to read.
        </p>
      </LegalSection>

      <LegalSection title="Changes to this policy">
        <p>
          We may update this Privacy Policy as the Service evolves. The current version and its date always appear
          on this page. When a change requires it, we will ask you to accept the new version from{" "}
          <Link href="/settings/privacy">Settings → Privacy</Link> before continuing.
        </p>
      </LegalSection>

      <LegalSection title="Contact">
        <p>
          Questions about this policy or your information can be sent to <b>support@xpnsocial.com</b>, or through
          the support channel published on the Service. Please include the email address registered to your account
          so we can verify your request.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
