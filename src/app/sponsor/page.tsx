import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

export const metadata: Metadata = { title: "Sponsor us" };

export default function SponsorPage() {
  return (
    <PlaceholderPage title="Sponsor us">
      Sponsorship tiers, the packet and contact details will go here.
    </PlaceholderPage>
  );
}
