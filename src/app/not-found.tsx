import type { Metadata } from "next";
import { Panel } from "@/components/auth/account-page";
import { ButtonLink } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <Panel title="Page not found">
      <p>This page doesn’t exist, or its address has changed.</p>
      <ButtonLink href="/" className="mt-6">
        Go to the home page
      </ButtonLink>
    </Panel>
  );
}
