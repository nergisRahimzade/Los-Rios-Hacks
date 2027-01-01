import type { Metadata } from "next";
import { Caprasimo, EB_Garamond, Elsie_Swash_Caps } from "next/font/google";
import { event } from "../../content/event";
import { AccountPopupProvider } from "@/components/auth/account-popup";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";

const elsie = Elsie_Swash_Caps({
  variable: "--font-elsie",
  weight: "900",
  subsets: ["latin"],
});

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
});

/** The river's lettering, from the style rules. */
const caprasimo = Caprasimo({
  variable: "--font-caprasimo",
  weight: "400",
  subsets: ["latin"],
});

/** Link previews need full addresses. Vercel fills in its own, so only other hosts set SITE_URL. */
const siteUrl = process.env.SITE_URL;

export const metadata: Metadata = {
  metadataBase: siteUrl ? new URL(siteUrl) : undefined,
  title: {
    default: event.name,
    template: `%s | ${event.name}`,
  },
  description: `A weekend hackathon for college students and recent graduates, ${event.dateLabel}.`,
  // Previews use each page's own title and description, and the picture in opengraph-image.tsx.
  openGraph: { siteName: event.name, type: "website", locale: "en_US" },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${elsie.variable} ${garamond.variable} ${caprasimo.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-lg">
        {/* Hidden until the keyboard reaches it, first on every page. */}
        <a
          href="#main"
          className="sr-only top-3 left-3 z-60 rounded-full bg-night px-6 py-3 text-butter focus:not-sr-only focus:fixed focus:px-6 focus:py-3"
        >
          Skip to content
        </a>
        <AccountPopupProvider>
          <SiteHeader />
          <main id="main" className="flex flex-1 flex-col">{children}</main>
          <SiteFooter />
        </AccountPopupProvider>
      </body>
    </html>
  );
}
