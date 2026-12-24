import type { Metadata } from "next";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Create your account" };

export default function SignUpPage() {
  return <AccountPage step="sign-up" />;
}
