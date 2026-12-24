import type { Metadata } from "next";
import { EB_Garamond, Elsie_Swash_Caps } from "next/font/google";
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
    default: "Los Rios Hacks 2027",
    template: "%s | Los Rios Hacks 2027",
  },
  description:
    "A weekend hackathon for college students and recent graduates, April 24–25, 2027.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${elsie.variable} ${garamond.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col text-lg">
        <SiteHeader />
        <main className="flex flex-1 flex-col">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
