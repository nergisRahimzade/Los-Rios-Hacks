import type { Metadata } from "next";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = { title: "Sign in" };

export default function SignInPage() {
  return <AccountPage step="sign-in" />;
}
