import type { Metadata } from "next";
import { Suspense } from "react";
import { AdminPanel, PreviewNotice } from "@/components/admin/admin-panel";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { ApplicationList } from "@/components/admin/application-list";

export const metadata: Metadata = { title: "Applications", robots: { index: false } };

export default function AdminPage() {
  return (
    <AdminPanel>
      <h1 className="font-display text-3xl font-black">Applications</h1>
      <AdminTabs current="hacker" />
      <PreviewNotice>
        everyone here is made up, and anyone can open this page. Your decisions are saved only
        in this browser, and no one is emailed.
      </PreviewNotice>
      <Suspense>
        <ApplicationList />
      </Suspense>
    </AdminPanel>
  );
}
