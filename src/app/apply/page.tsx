import type { Metadata } from "next";
import { ApplicationPage } from "@/components/apply/application-page";

export const metadata: Metadata = { title: "Apply" };

export default function ApplyPage() {
  return <ApplicationPage />;
}
