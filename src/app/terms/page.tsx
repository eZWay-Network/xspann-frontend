import type { Metadata } from "next";
import { getSubscriptionsEnabled } from "@/lib/subscriptions.server";
import Link from "next/link";
import { LegalPage, LegalSection } from "@/components/legal/legal-page";

export const metadata: Metadata = {
  title: "Terms of Service — XPN social",
  description:
    "The rules that govern your use of XPN social, including accounts, content rights, artist tools and moderation.",
};

export default async function TermsPage() {
  const subscriptions = await getSubscriptionsEnabled();
  return (
    <LegalPage
      subscriptions={subscriptions}
      eyebrow="Legal"
      title="Terms of Service"
      updated="December 3, 2026"
      intro={
        <>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your use of XPN social (&ldquo;XPN&rdquo;, &ldquo;we&rdquo;,
          &ldquo;us&rdquo;) and our website, applications and related services (the &ldquo;Service&rdquo;). By
          creating an account or using the Service, you agree to these Terms and to our{" "}
          <Link href="/privacy" className="font-semibold text-[var(--royal)]">
            Privacy Policy
          </Link>
          . If you do not agree, please do not use the Service.
        </>
      }
    >
      <LegalSection title="1. Acceptance of these terms">
        <p>
          During registration and onboarding we show the current versions of our Terms, Privacy Policy and
          Community Guidelines and record your acceptance of the required ones. You can review the current
          versions you accepted at any time in <Link href="/settings/privacy">Settings → Privacy</Link>. If a
          material change requires it, we will ask you to accept the updated versions before continuing to use the
          Service.
        </p>
      </LegalSection>

      <LegalSection title="2. Eligibility and accounts">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Minimum age.</b> You must meet the minimum age shown during registration, which is enforced from our
            published policy catalog — currently 18 or older for the pilot.
          </li>
          <li>
            <b>Accurate enrollment.</b> Provide a valid email address, a unique username and your real date of
            birth, and complete email verification. Your email is used for account recovery, security notices and
            service messages.
          </li>
          <li>
            <b>Account security.</b> You are responsible for activity under your account. Keep your password and
            recovery email secure, keep your profile details current, and tell us promptly if you suspect
            unauthorized access.
          </li>
          <li>
            <b>Sign-in options.</b> You can sign in with your password or with Google. Whichever you use, the
            account, content and connections belong to the same XPN account.
          </li>
          <li>
            <b>Restricted accounts.</b> Accounts under moderation review may receive restricted access. In that
            state you can still reach recovery, privacy tools, your own moderation decisions and appeals{subscriptions && ", and permitted billing controls"}.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="3. Your content and rights">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>You keep ownership.</b> You own the videos, audio, captions, comments, playlists, announcements and
            messages you create. Nothing in these Terms transfers your ownership to us.
          </li>
          <li>
            <b>Licence to operate the Service.</b> You grant XPN social a worldwide, non-exclusive licence to
            host, store, process, display and distribute your content solely to operate and improve the Service —
            for example, to encode videos, show them to the audience you selected, and play them in feeds,
            profiles, playlists and sound pages.
          </li>
          <li>
            <b>Rights declarations.</b> When you upload, you confirm that you own or hold the necessary rights for
            the video and any custom audio, and you make an explicit choice about whether your sound may be reused
            by others. Library sounds may only be used while their reuse permission is available.
          </li>
          <li>
            <b>Visibility.</b> You choose who can watch each post — public, followers-only or private — and you can
            change it later. Visibility is respected everywhere: feeds, profiles, playlists, sound pages, saved
            items and shared links.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="4. Acceptable use">
        <p>You agree not to misuse the Service. In particular, you will not:</p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Post content you do not have the rights to, or that infringes copyright, trademark or other rights.</li>
          <li>Harass, threaten, bully, impersonate or deceive other members, or share private information about others without permission.</li>
          <li>Publish illegal, exploitative, hateful or sexually abusive content, or content that promotes violence or self-harm.</li>
          <li>Spam, manipulate engagement, automate accounts, or post unsolicited advertising outside the promotions tools.</li>
          <li>Probe, disrupt or bypass security, rate limits, access controls or features of the Service.</li>
          <li>Scrape, harvest or reuse content, sounds or data at scale except through interfaces we provide for that purpose.</li>
          <li>Use the Service for any unlawful purpose or in violation of the Community Guidelines shown at signup.</li>
        </ul>
        <p>
          Breaking these rules can lead to content removal, moderation decisions on your account, restricted access
          or account suspension — see &ldquo;Moderation, reports and appeals&rdquo; below.
        </p>
      </LegalSection>

      <LegalSection title="5. Moderation, reports and appeals">
        <p>
          Members can report users, videos, audio, comments, playlists, messages, announcements and promotions.
          Our moderation team reviews reports and may remove content or apply decisions to accounts. You can check
          the status of your own reports and review decisions affecting your account in{" "}
          <Link href="/settings/privacy">Settings → Privacy</Link>, and you can submit an appeal explaining why a
          decision should be reviewed. Decisions may be lifted once an appeal is resolved.
        </p>
        <p>
          You can also block any account. Blocked accounts cannot find your profile or interact with you;
          unblocking does not restore previous follows.
        </p>
      </LegalSection>

      <LegalSection title="6. Artist profiles, releases and playlists">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>One free profile.</b> Each eligible account can own one artist profile with a unique stage name and
            slug. The slug is the shareable identifier for your public artist page.
          </li>
          <li>
            <b>Directory listing.</b> You choose whether your eligible profile appears in the artist directory. An
            unlisted profile can still be reached by direct link.
          </li>
          <li>
            <b>Releases.</b> You can publish videos immediately or keep them as private drafts in your workspace.
            If access to advanced tools changes, content already published stays as it is.
          </li>
          <li>
            <b>Scheduling.</b> Where scheduling is available, you pick a future time and time zone. At the due time
            we recheck access, rights, moderation and media availability — if eligibility has lapsed, the release
            returns to draft with a reason so you can fix it and decide again.
          </li>
          <li>
            <b>Playlists.</b> You can organize your own videos into playlists, choose their visibility, and delete a
            playlist without deleting the videos themselves.
          </li>
        </ul>
      </LegalSection>

      {subscriptions ? (
        <LegalSection title="7. Plans, billing and renewals">
          <ul className="list-disc space-y-2 pl-5">
            <li>
              <b>Free and paid plans.</b> XPN is free to join. Paid artist plans unlock higher limits and advanced
              tools, described on the <Link href="/pricing">Plans page</Link> and in your workspace. Features and
              limits come from the current plan catalog and may change as plans evolve.
            </li>
            <li>
              <b>Payments.</b> Paid plans are purchased through secure checkout powered by Stripe. Prices, currency,
              included features and offer terms are shown before you confirm, and the exact offer version is
              re-checked when checkout begins.
            </li>
            <li>
              <b>Renewal.</b> Paid plans renew automatically at the end of each billing cycle at the then-current
              price until you cancel. You can cancel renewal or resume a cancelled plan in{" "}
              <Link href="/settings/billing">Settings → Billing</Link>, where receipts and invoices are also
              available.
            </li>
            <li>
              <b>Upgrades and downgrades.</b> Upgrades take effect after verified payment and charge the prorated
              difference. Downgrades take effect at the end of your current billing cycle, so your billing cycle stays
              the same and lower limits apply from the next renewal.
            </li>
            <li>
              <b>No refunds except where required.</b> Unless applicable law says otherwise, fees already paid are
              non-refundable and cancellation stops future renewals rather than the current period.
            </li>
            <li>
              <b>Test and staged environments.</b> Checkout availability and live sales can be disabled by
              configuration; in that case the catalog is shown for review without taking payment.
            </li>
          </ul>
        </LegalSection>
      ) : (
        <LegalSection title="7. Artist tools and limits">
          <p>
            Your workspace shows which tools you can use and how many links and playlists you can add.
            Available tools and limits may change over time.
          </p>
        </LegalSection>
      )}

      <LegalSection title="8. Promotions and advertising">
        {subscriptions ? (
          <p>
            Artists may create promotional campaigns to distribute eligible public releases through Sponsored and
            Discover placements. Campaign drafts do not reserve credit or inventory; a placement is only secured
            after the offer is accepted, the schedule is confirmed and review passes. When you create a campaign you
            accept the displayed offer terms and declare that you hold the advertising rights for the content you
            promote — this declaration is separate from your upload rights. We may reject or replace a placement that
            fails review, runs out of inventory or becomes ineligible, and we will show what happened in your
            workspace.
          </p>
        ) : (
          <p>
            You must have the rights to any content you promote. We may reject or remove
            promotional content that fails review or becomes ineligible.
          </p>
        )}
      </LegalSection>

      <LegalSection title="9. Termination and account deletion">
        <p>
          You can delete your account at any time from{" "}
          <Link href="/settings/deletion">Settings → Delete account</Link>, or with email confirmation from the{" "}
          <Link href="/settings/delete-account">account deletion page</Link>. Deletion requests require identity confirmation; once accepted, your session is revoked immediately and your
          account moves into cleanup. See our <Link href="/privacy">Privacy Policy</Link> for what is removed and
          what may be retained.
        </p>
        <p>
          We may suspend or terminate accounts that violate these Terms, the Community Guidelines or applicable law,
          or that create risk for other members. Where your account is restricted, we will make your own moderation
          decisions, appeals{subscriptions && ", permitted billing controls"} and privacy tools available so you can respond.
        </p>
      </LegalSection>

      <LegalSection title="10. Disclaimers and limitation of liability">
        <p>
          The Service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. To the extent permitted by
          law, we disclaim all warranties, express or implied, including fitness for a particular purpose,
          uninterrupted or error-free operation, and the accuracy of information stored or displayed. We do not
          control what other members post and are not responsible for their content or conduct.
        </p>
        <p>
          To the extent permitted by law, XPN social will not be liable for indirect, incidental, special,
          consequential or punitive damages, or for loss of data, profits, goodwill or business opportunity arising
          from your use of the Service. Our total liability for any claim relating to the Service is limited to the
          amount we received from you in the twelve months before the claim arose, or one hundred US dollars, whichever is
          greater. Nothing in these Terms limits liability that cannot be limited by law.
        </p>
      </LegalSection>

      <LegalSection title="11. General">
        <ul className="list-disc space-y-2 pl-5">
          <li>
            <b>Changes.</b> We may update these Terms. The current version and date always appear on this page, and
            where required we will ask you to accept the new version in Settings before continuing.
          </li>
          <li>
            <b>Severability.</b> If any provision of these Terms is found unenforceable, the remaining provisions
            stay in effect.
          </li>
          <li>
            <b>No waiver.</b> Our failure to enforce a provision is not a waiver of our right to do so later.
          </li>
          <li>
            <b>Entire agreement.</b> These Terms, together with the policies you accepted at signup{subscriptions && " and any plan terms shown at checkout"}, form the agreement between you and XPN social about the Service.
          </li>
        </ul>
      </LegalSection>

      <LegalSection title="12. Contact">
        <p>
          Questions about these Terms can be sent to <b>support@xpnsocial.com</b>, or through the support channel
          published on the Service. Please include the email address registered to your account so we can verify
          your request.
        </p>
      </LegalSection>
    </LegalPage>
  );
}
