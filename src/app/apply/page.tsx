import type { Metadata } from "next";
import { PlaceholderPage } from "@/components/layout/placeholder-page";

export const metadata: Metadata = { title: "Apply" };

export default function ApplyPage() {
  return (
    <PlaceholderPage title="Apply">
      The hacker application will go here.
    </PlaceholderPage>
  );
}
