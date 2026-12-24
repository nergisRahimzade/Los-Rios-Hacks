import type { Metadata } from "next";
import { event } from "../../../../content/event";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = {
  title: "Sign in",
  description: `Sign in to apply to ${event.name} or check your status.`,
};

export default function SignInPage() {
  return <AccountPage step="sign-in" />;
}
