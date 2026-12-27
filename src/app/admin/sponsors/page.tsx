import type { Metadata } from "next";
import { AdminPanel, PreviewNotice } from "@/components/admin/admin-panel";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { RoleApplicationList } from "@/components/admin/role-application-list";

export const metadata: Metadata = { title: "Sponsor applications", robots: { index: false } };

export default function SponsorApplicationsPage() {
  return (
    <AdminPanel>
      <h1 className="font-display text-3xl font-black">Applications</h1>
      <AdminTabs current="sponsor" />
      <PreviewNotice>only applications sent from this browser show here.</PreviewNotice>
      <RoleApplicationList role="sponsor" />
    </AdminPanel>
  );
}
