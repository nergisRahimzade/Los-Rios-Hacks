import type { Metadata } from "next";
import { EB_Garamond, Elsie_Swash_Caps } from "next/font/google";
import { event } from "../../content/event";
import { AccountPopupProvider } from "@/components/auth/account-popup";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import "./globals.css";

const elsie = Elsie_Swash_Caps({
  variable: "--font-elsie",
  weight: ["400", "900"],
  subsets: ["latin"],
});

const garamond = EB_Garamond({
  variable: "--font-garamond",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: {
    default: event.name,
    template: `%s | ${event.name}`,
  },
  description:
    `A weekend hackathon for college students and recent graduates, ${event.dateLabel}.`,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${elsie.variable} ${garamond.variable} h-full antialiased`}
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
