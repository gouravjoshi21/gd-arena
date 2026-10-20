import { Link } from "react-router-dom";
import { Logo } from "@/components/shared/logo";

const featureLinks = [
  { label: "Live Group Discussions", href: "/join-room" },
  { label: "Create Discussion", href: "/create-room" },
  { label: "AI Speech Evaluation", badge: "AI" },
  { label: "Real-time Transcription" },
];

const companyLinks = [
  { label: "About GD Arena", href: "/" },
  { label: "How It Works", href: "/" },
  { label: "Discussion Guidelines", href: "/" },
  { label: "Contact Support", href: "/" },
];

const CURRENT_YEAR = new Date().getFullYear();

function FooterLinkList({
  title,
  items,
}: {
  title: string;
  items: { label: string; href?: string; badge?: string }[];
}) {
  return (
    <section>
      <h2 className="mb-3 text-xs font-semibold tracking-wider uppercase text-[#fafafa]">
        {title}
      </h2>
      <ul className="space-y-2.5 text-[13px] leading-5 text-[#d4d4d8]">
        {items.map(({ label, href, badge }) => (
          <li key={label} className="flex items-center gap-2 whitespace-nowrap">
            {href ? (
              <Link
                to={href}
                className="text-[#a1a1aa] hover:text-white transition-colors"
              >
                {label}
              </Link>
            ) : (
              <span className="text-[#a1a1aa]">{label}</span>
            )}
            {badge && (
              <span className="rounded bg-[#1c76ec] px-1.5 py-0.5 text-[10px] font-semibold leading-3 text-white">
                {badge}
              </span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Footer() {
  return (
    <footer className="mt-auto border-t border-[#3f3f46]/60 bg-transparent text-[#fafafa]">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8 pb-0 pt-10">
        <div className="grid grid-cols-1 gap-x-8 gap-y-10 pb-8 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)] lg:gap-12">
          {/* Brand Info */}
          <section className="sm:col-span-2 lg:col-span-1">
            <Link to="/" aria-label="GD Arena home" className="inline-flex">
              <Logo
                size={32}
                className="gap-2 [&>span]:text-lg [&>span]:font-bold [&>span]:tracking-normal"
              />
            </Link>
            <div
              role="group"
              aria-label="Social media"
              className="mt-4 flex items-center gap-4 text-[#a1a1aa]"
            >
              <svg
                role="img"
                aria-label="Instagram"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                className="size-4 hover:text-white transition-colors cursor-pointer"
              >
                <rect x="3.5" y="3.5" width="17" height="17" rx="4" />
                <circle cx="12" cy="12" r="4" />
                <circle cx="17.5" cy="6.8" r="0.8" fill="currentColor" stroke="none" />
              </svg>
              <svg
                role="img"
                aria-label="X"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4 hover:text-white transition-colors cursor-pointer"
              >
                <path d="M18.9 2H22l-6.8 7.8L23.2 22h-6.3l-4.9-7.4L5.5 22H2.3l7.3-8.4L1.8 2h6.4l4.4 6.9L18.9 2Zm-1.1 18h1.7L7.3 3.9H5.5L17.8 20Z" />
              </svg>
              <svg
                role="img"
                aria-label="LinkedIn"
                viewBox="0 0 24 24"
                fill="currentColor"
                className="size-4 hover:text-white transition-colors cursor-pointer"
              >
                <path d="M5.2 3a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4ZM3.3 9h3.8v12H3.3V9Zm6.2 0h3.6v1.6h.1c.5-.9 1.7-1.9 3.6-1.9 3.8 0 4.5 2.5 4.5 5.7V21h-3.8v-5.9c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9.5V9Z" />
              </svg>
            </div>
            <p className="mt-4 max-w-[390px] text-[13px] leading-[20px] text-[#a1a1aa]">
              The next-generation group discussion platform. Practice real-time GDs
              with peers, get AI-powered speech analytics and evaluation, and
              master your communication skills.
            </p>
          </section>

          <FooterLinkList title="Features" items={featureLinks} />
          <FooterLinkList title="Company" items={companyLinks} />
        </div>

        <div className="flex flex-col gap-4 border-t border-[#3f3f46]/60 px-0 pb-10 pt-7 text-xs text-[#a1a1aa] sm:flex-row sm:items-center sm:justify-between">
          <p>© {CURRENT_YEAR} GD Arena. All rights reserved.</p>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <span className="hover:text-white transition-colors cursor-pointer">
              Privacy Policy
            </span>
            <span className="hover:text-white transition-colors cursor-pointer">
              Terms of Service
            </span>
            <span className="hover:text-white transition-colors cursor-pointer">
              Cookie Settings
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
