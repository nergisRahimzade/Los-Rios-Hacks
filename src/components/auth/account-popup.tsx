"use client";

import { usePathname, useRouter } from "next/navigation";
import { createContext, use, useState, type MouseEvent, type ReactNode } from "react";
import { Dialog } from "@/components/ui/dialog";
import { currentPeriod } from "@/lib/application/period";
import { useSession } from "@/lib/auth";
import { useAuthFlow } from "./use-auth-flow";
import { useIsShowing } from "./use-is-showing";

const OpenPopup = createContext<() => void>(() => {});

function AccountPopup({ open, onClose, onSignedIn }: {
  open: boolean;
  onClose: () => void;
  onSignedIn: () => void;
}) {
  const { title, content } = useAuthFlow("sign-up", onSignedIn);
  return (
    <Dialog river open={open} onClose={onClose} title={title}>
      {content}
    </Dialog>
  );
}

/** Holds the sign-up popup that Apply opens. It belongs to one page, so leaving that page closes it. */
export function AccountPopupProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [openPage, setOpenPage] = useState<string | null>(null);
  const session = useSession();
  const open = openPage === pathname;
  const isShowing = useIsShowing(open);

  return (
    <OpenPopup value={() => setOpenPage(pathname)}>
      {children}
      <AccountPopup
        // Signing in or out, here or in another tab, starts the screens over.
        key={session?.email}
        open={open && !session}
        onClose={() => setOpenPage(null)}
        onSignedIn={() => {
          if (!isShowing.current) return;
          setOpenPage(null);
          router.push("/hacker-portal");
        }}
      />
    </OpenPopup>
  );
}

/**
 * Click handler for links to /apply. Signed-out visitors get the popup instead of the page while
 * applications are open.
 * To go straight to the page instead, remove this handler: /apply shows the same screens.
 */
export function useApplyClick() {
  const openPopup = use(OpenPopup);
  const session = useSession();
  const pathname = usePathname();

  return (event: MouseEvent<HTMLAnchorElement>) => {
    const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
    if (session || opensElsewhere || pathname === "/apply" || currentPeriod() !== "open") return;
    event.preventDefault();
    openPopup();
  };
}
