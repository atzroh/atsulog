import { Home, Search, Settings, User } from "lucide-react";
import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_JP } from "next/font/google";
import Link from "next/link";
import { GoogleAnalytics } from "@next/third-parties/google";
import { siteConfig } from "@/app/lib/site-config";
import { isAuthenticated } from "@/app/lib/auth/auth";
import { GaOptOut } from "@/app/components/analytics/ga-opt-out";
import { SocialLinks } from "@/app/components/ui/social-links";
import { AuthorLine } from "@/app/components/ui/author-line";
import { NavLink } from "@/app/components/ui/nav-link";
import { SiteMark } from "@/app/components/ui/site-mark";
import { getGitHubProfile } from "@/app/lib/github/github-profile";
import "./globals.css";

// Variable fonts, so every weight from 100 to 900 is available.
// Noto Sans draws the Latin text, Noto Sans JP the Japanese.
const notoSans = Noto_Sans({
  subsets: ["latin"],
  variable: "--font-noto-sans",
  display: "swap",
});

const notoSansJp = Noto_Sans_JP({
  subsets: ["latin"],
  variable: "--font-noto-sans-jp",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),
  title: {
    default: siteConfig.title,
    template: `%s | ${siteConfig.title}`,
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const currentYear = new Date().getFullYear();
  const [authenticated, profile] = await Promise.all([
    isAuthenticated(),
    getGitHubProfile(),
  ]);
  const gaId = process.env.NEXT_PUBLIC_GA_ID;

  return (
    <html
      lang={siteConfig.htmlLang}
      className={`${notoSans.variable} ${notoSansJp.variable}`}
    >
      <body className="min-h-screen flex flex-col">
        <header className="sticky top-0 z-50 w-full bg-white/80 backdrop-blur-md">
          {/* The rule spans the text column, not the window. */}
          <div className="max-w-3xl mx-auto px-6">
            <div className="flex items-center gap-2 border-b border-gray-200 py-3 uppercase">
              <Link
                href="/"
                className="flex items-center gap-2.5 text-[15px] tracking-wider text-foreground sm:mr-1"
              >
                <SiteMark className="size-[22px]" />
                {siteConfig.title}
              </Link>
              {authenticated && (
                <NavLink href="/admin" icon={<Settings />}>
                  Admin
                </NavLink>
              )}
              <nav aria-label="Main" className="ml-auto flex gap-0.5">
                <NavLink href="/" icon={<Home />}>
                  Home
                </NavLink>
                <NavLink
                  href={`/articles/${siteConfig.aboutSlug}`}
                  icon={<User />}
                >
                  About
                </NavLink>
                <NavLink href="/articles" icon={<Search />}>
                  Search
                </NavLink>
              </nav>
            </div>
          </div>
        </header>

        <div className="flex-1 max-w-3xl mx-auto w-full px-6 py-12">
          <main>{children}</main>
        </div>
        <footer className="max-w-3xl mx-auto w-full px-6 py-8 border-t border-gray-200 text-sm text-muted text-center flex flex-col items-center gap-4">
          {profile && <AuthorLine profile={profile} />}
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <SocialLinks />
            <span aria-hidden="true" className="text-gray-300">
              |
            </span>
            <Link
              href="/privacy"
              className="hover:text-sky-600 hover:underline underline-offset-2"
            >
              Privacy Policy
            </Link>
            <span>
              &copy; {currentYear} {siteConfig.title}
            </span>
          </div>
        </footer>
        {gaId && <GaOptOut gaId={gaId} disabled={authenticated} />}
      </body>
      {gaId && !authenticated && <GoogleAnalytics gaId={gaId} />}
    </html>
  );
}
