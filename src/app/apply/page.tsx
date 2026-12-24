import type { Metadata } from "next";
import { SignedInOnly } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Apply" };

export default function ApplyPage() {
  return (
    <SignedInOnly title="Your application">
      <p className="text-lg">Your account is ready. The application form will open here soon.</p>
    </SignedInOnly>
  );
}
