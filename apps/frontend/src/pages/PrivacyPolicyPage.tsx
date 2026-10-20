import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Shield, Lock, Eye, FileText, Mail } from "lucide-react";

export function PrivacyPolicyPage() {
  const lastUpdated = "October 20, 2026";

  return (
    <div className="relative flex flex-col flex-1 min-h-screen bg-[#0b0a0e] bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat text-foreground selection:bg-indigo-500/30 selection:text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-10 bg-[radial-gradient(ellipse_58%_45%_at_100%_100%,rgba(91,33,182,0.34),transparent_78%)] bg-no-repeat"
      />
      <Header />

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        {/* Title Header */}
        <div className="mb-10 text-left">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20 text-primary text-xs font-medium mb-4">
            <Shield className="size-3.5" />
            <span>Privacy & Security</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2">
            Privacy Policy
          </h1>
          <p className="text-sm text-zinc-400">
            Last updated: <span className="text-zinc-200">{lastUpdated}</span>
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 sm:p-10 text-left space-y-8 backdrop-blur-md shadow-xl text-zinc-300 leading-relaxed text-sm sm:text-base">
          {/* Introduction */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <FileText className="size-5 text-primary" />
              1. Introduction
            </h2>
            <p>
              Welcome to <strong>GD Arena</strong> (&quot;we&quot;, &quot;our&quot;, or &quot;us&quot;), available at{" "}
              <a
                href="https://gdarena.gouravjoshi.com"
                className="text-primary hover:underline"
              >
                https://gdarena.gouravjoshi.com
              </a>
              . We are committed to protecting your personal information and your right to privacy. This Privacy Policy describes how we collect, use, and protect your information when you access or use our live group discussion and AI speech evaluation platform.
            </p>
          </section>

          {/* Information We Collect */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Eye className="size-5 text-primary" />
              2. Information We Collect
            </h2>
            <p>We collect information that you provide directly to us when creating an account or using the platform:</p>
            <ul className="list-disc list-inside space-y-2 pl-2 text-zinc-300">
              <li>
                <strong className="text-zinc-100">Account Information:</strong> When you register using email and password, or authenticate using Google OAuth 2.0, we receive your name, email address, and profile picture avatar.
              </li>
              <li>
                <strong className="text-zinc-100">Discussion Session Data:</strong> Audio streams, speech transcripts, and interaction metrics generated during active discussion rooms to provide real-time feedback and evaluation scores.
              </li>
              <li>
                <strong className="text-zinc-100">Technical Data:</strong> Browser type, operating system, and log information necessary to ensure optimal real-time WebRTC media connectivity.
              </li>
            </ul>
          </section>

          {/* Google OAuth & User Data */}
          <section className="space-y-3 p-5 rounded-xl bg-primary/5 border border-primary/20">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Lock className="size-5 text-primary" />
              3. Google API Services & User Data Policy
            </h2>
            <p>
              When you choose to sign in to GD Arena using Google OAuth, our application accesses only the basic profile information permitted by you:
            </p>
            <ul className="list-disc list-inside space-y-1.5 pl-2 text-zinc-300">
              <li>Your primary Google account email address (to identify your user account).</li>
              <li>Your public name and profile picture (to display your avatar in discussion rooms).</li>
            </ul>
            <p className="mt-2 text-xs sm:text-sm text-zinc-400">
              GD Arena&apos;s use and transfer of information received from Google APIs to any other app will adhere to the{" "}
              <a
                href="https://developers.google.com/terms/api-services-user-data-policy"
                target="_blank"
                rel="noreferrer"
                className="text-primary hover:underline font-medium"
              >
                Google API Services User Data Policy
              </a>
              , including the Limited Use requirements. We do not sell, rent, or transfer your Google user data to third parties.
            </p>
          </section>

          {/* How We Use Information */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">4. How We Use Your Information</h2>
            <p>We use collected data solely for the following purposes:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2 text-zinc-300">
              <li>To provide, maintain, and secure your GD Arena account.</li>
              <li>To facilitate participation in live peer-to-peer audio discussion rooms.</li>
              <li>To generate AI-powered communication metrics, speech clarity analytics, and discussion reports.</li>
              <li>To prevent fraudulent activity and enforce our Community Guidelines.</li>
            </ul>
          </section>

          {/* Data Storage & Security */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">5. Data Storage & Security</h2>
            <p>
              We implement industry-standard encryption protocols (including HTTPS/TLS in transit and secure database hashing) to protect your credentials and personal information. Passwords are encrypted with bcrypt, and session tokens are cryptographically signed.
            </p>
          </section>

          {/* Your Rights & Data Deletion */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">6. Your Rights & Data Deletion</h2>
            <p>
              You have the right to access, update, or request the complete deletion of your personal data and account history at any time. To request data deletion or revoke connected OAuth tokens, contact us at the support address below.
            </p>
          </section>

          {/* Contact Us */}
          <section className="space-y-3 border-t border-zinc-800 pt-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Mail className="size-5 text-primary" />
              7. Contact Us
            </h2>
            <p>
              If you have any questions or concerns regarding this Privacy Policy or your personal information, please contact us at:
            </p>
            <p className="text-white font-medium">
              Email:{" "}
              <a href="mailto:support@gouravjoshi.com" className="text-primary hover:underline">
                support@gouravjoshi.com
              </a>
            </p>
            <p className="text-xs text-zinc-500">
              GD Arena &bull; Gourav Joshi &bull; https://gdarena.gouravjoshi.com
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
export default PrivacyPolicyPage;
