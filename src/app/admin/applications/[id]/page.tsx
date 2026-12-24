import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel } from "@/components/admin/admin-panel";
import { ApplicationReview } from "@/components/admin/application-review";

export const metadata: Metadata = { title: "Application", robots: { index: false } };

// The navbar needs the full address, which isn't known until someone opens an application.
export const instant = false;

export default function ApplicationReviewPage({ params }: PageProps<"/admin/applications/[id]">) {
  return (
    <AdminPanel>
      <Suspense>
        <ApplicationReview params={params} />
      </Suspense>
    </AdminPanel>
  );
}
