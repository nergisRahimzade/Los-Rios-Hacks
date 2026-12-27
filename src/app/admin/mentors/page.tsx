import type { Metadata } from "next";
import { AdminPanel, PreviewNotice } from "@/components/admin/admin-panel";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { RoleApplicationList } from "@/components/admin/role-application-list";

export const metadata: Metadata = { title: "Mentor applications", robots: { index: false } };

export default function MentorApplicationsPage() {
  return (
    <AdminPanel>
      <h1 className="font-display text-3xl font-black">Applications</h1>
      <AdminTabs current="mentor" />
      <PreviewNotice>only applications sent from this browser show here.</PreviewNotice>
      <RoleApplicationList role="mentor" />
    </AdminPanel>
  );
}
