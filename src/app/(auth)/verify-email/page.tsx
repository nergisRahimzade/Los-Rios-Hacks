import type { Metadata } from "next";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Verify your email" };

export default function VerifyEmailPage() {
  return <AccountPage step="verify-email" />;
}
