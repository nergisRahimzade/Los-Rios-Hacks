import type { Metadata } from "next";
import { event } from "../../../content/event";
import { SignedInOnly } from "@/components/auth/account-page";
import { HackerPortal } from "@/components/portal/hacker-portal";

export const metadata: Metadata = {
  title: "Hacker portal",
  description: `See the status of your application to ${event.name}.`,
};

export default function PortalPage() {
  return (
    <SignedInOnly title="Hacker portal" firstStep="sign-in" wide>
      <HackerPortal />
    </SignedInOnly>
  );
}
