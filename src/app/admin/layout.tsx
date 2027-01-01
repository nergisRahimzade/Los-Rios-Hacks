import { Suspense, type ReactNode } from "react";
import { AdminGate } from "@/components/admin/admin-gate";
import { AdminPanel } from "@/components/admin/admin-panel";

/** Every page under /admin checks the admin role on the server first. */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    // Reading the session waits for the request, so it streams in behind this boundary.
    <Suspense fallback={<AdminPanel>Checking your account…</AdminPanel>}>
      <AdminGate>{children}</AdminGate>
    </Suspense>
  );
}
