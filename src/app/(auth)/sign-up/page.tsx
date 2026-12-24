import type { Metadata } from "next";
import { event } from "../../../../content/event";
import { AccountPage } from "@/components/auth/account-page";

export const metadata: Metadata = {
  title: "Create your account",
  description: `Create an account to apply to ${event.name}.`,
};

export default function SignUpPage() {
  return <AccountPage step="sign-up" />;
}
