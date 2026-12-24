import type { Metadata } from "next";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Reset your password" };

export default function ResetPasswordPage() {
  return <AccountPage step="forgot-password" />;
}
