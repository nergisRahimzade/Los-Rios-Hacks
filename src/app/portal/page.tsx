import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

export const metadata: Metadata = { title: "Hacker portal" };

export default function PortalPage() {
  return (
    <PlaceholderPage title="Hacker portal">
      Hackers will see their application status here.
    </PlaceholderPage>
  );
}
