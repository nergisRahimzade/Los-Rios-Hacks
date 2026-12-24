import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationForm } from "@/components/apply/application-form";
import { SignedInOnly } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Apply" };

export default function ApplyPage() {
  return (
    <SignedInOnly title="Your application" wide>
      <Suspense>
        <ApplicationForm />
      </Suspense>
    </SignedInOnly>
  );
}
