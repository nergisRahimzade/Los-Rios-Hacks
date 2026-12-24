import type { Metadata } from "next";
import { SignedInOnly } from "@/components/auth/account-page";
import { HackerPortal } from "@/components/portal/hacker-portal";

export const metadata: Metadata = { title: "Hacker portal" };

export default function PortalPage() {
  return (
    <SignedInOnly title="Hacker portal" firstStep="sign-in" wide>
      <HackerPortal />
    </SignedInOnly>
  );
}
