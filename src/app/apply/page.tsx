import type { Metadata } from "next";
import { event } from "../../../content/event";
import { ApplicationPage } from "@/components/apply/application-page";

export const metadata: Metadata = {
  title: "Apply",
  description: `Apply to ${event.name}. It’s open to college students and recent graduates who are 18 or older, and beginners are welcome.`,
};

export default function ApplyPage() {
  return <ApplicationPage />;
}
