import type { Metadata } from "next";
import { Suspense } from "react";
import { ApplicationList } from "@/components/admin/application-list";

export const metadata: Metadata = { title: "Applications", robots: { index: false } };

export default function AdminPage() {
  return (
    <section className="flex-1 px-3 pt-16 pb-20 sm:px-5">
      <div className="mx-auto max-w-6xl rounded-3xl border-4 border-gold bg-mist p-4 text-night sm:p-8">
        <h1 className="font-display text-3xl font-black">Applications</h1>
        <p className="my-4 rounded-xl bg-butter px-4 py-2 text-base">
          <strong>Preview:</strong> everyone here is made up, and anyone can open this page. Real
          applications will only be visible to admins.
        </p>
        <Suspense>
          <ApplicationList />
        </Suspense>
      </div>
    </section>
  );
}
