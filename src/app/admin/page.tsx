import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel, PreviewNotice } from "@/components/admin/admin-panel";
import { ApplicationList } from "@/components/admin/application-list";

export const metadata: Metadata = { title: "Applications", robots: { index: false } };

export default function AdminPage() {
  return (
    <AdminPanel>
      <h1 className="font-display text-3xl font-black">Applications</h1>
      <PreviewNotice>
        everyone here is made up, and anyone can open this page. Real applications will only be
        visible to admins.
      </PreviewNotice>
      <Suspense>
        <ApplicationList />
      </Suspense>
    </AdminPanel>
  );
}
