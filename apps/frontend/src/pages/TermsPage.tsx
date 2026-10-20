import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";
import { Scale, Users, ShieldCheck, AlertTriangle, Mail } from "lucide-react";

export function TermsPage() {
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
            <Scale className="size-3.5" />
            <span>Legal Agreement</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-white mb-2">
            Terms of Service
          </h1>
          <p className="text-sm text-zinc-400">
            Last updated: <span className="text-zinc-200">{lastUpdated}</span>
          </p>
        </div>

        {/* Content Card */}
        <div className="bg-zinc-950/70 border border-zinc-800/80 rounded-2xl p-6 sm:p-10 text-left space-y-8 backdrop-blur-md shadow-xl text-zinc-300 leading-relaxed text-sm sm:text-base">
          {/* Agreement */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <ShieldCheck className="size-5 text-primary" />
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using <strong>GD Arena</strong> (&quot;the Service&quot;) at{" "}
              <a href="https://gdarena.gouravjoshi.com" className="text-primary hover:underline">
                https://gdarena.gouravjoshi.com
              </a>
              , you agree to be bound by these Terms of Service. If you do not agree to these terms, please do not access or use the Service.
            </p>
          </section>

          {/* User Accounts */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2.5">
              <Users className="size-5 text-primary" />
              2. User Accounts & Authentication
            </h2>
            <p>
              To access live group discussion features, you must create an account directly or authenticate using Google OAuth. You are responsible for safeguarding your login credentials and for all activities that occur under your account.
            </p>
          </section>

          {/* Acceptable Use */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">3. Acceptable Use & Conduct</h2>
            <p>When participating in discussion rooms, you agree to:</p>
            <ul className="list-disc list-inside space-y-1.5 pl-2 text-zinc-300">
              <li>Maintain respectful and constructive discourse with other participants.</li>
              <li>Refrain from abusive, harassing, defamatory, or unlawful speech.</li>
              <li>Not intercept, record, or redistribute other participants&apos; video or audio feeds without mutual consent.</li>
              <li>Not attempt to disrupt, hack, or overload our real-time streaming servers.</li>
            </ul>
          </section>

          {/* AI Speech Analytics */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white">4. AI Speech Analytics & Evaluations</h2>
            <p>
              GD Arena provides automated metrics (such as speaking time, turn frequency, vocabulary score, and clarity analysis) for educational and interview preparation purposes. While our AI models strive for accuracy, these metrics are informational feedback tools and should not be considered definitive psychological or employment criteria.
            </p>
          </section>

          {/* Termination */}
          <section className="space-y-3">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <AlertTriangle className="size-5 text-amber-500" />
              5. Account Termination
            </h2>
            <p>
              We reserve the right to suspend or terminate your account if you violate these terms or engage in disruptive behavior within public discussion rooms.
            </p>
          </section>

          {/* Contact */}
          <section className="space-y-3 border-t border-zinc-800 pt-6">
            <h2 className="text-xl font-bold text-white flex items-center gap-2">
              <Mail className="size-5 text-primary" />
              6. Contact Information
            </h2>
            <p>
              For any questions regarding these Terms of Service, please reach out to us at:
            </p>
            <p className="text-white font-medium">
              Email:{" "}
              <a href="mailto:support@gouravjoshi.com" className="text-primary hover:underline">
                support@gouravjoshi.com
              </a>
            </p>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  );
}
export default TermsPage;
