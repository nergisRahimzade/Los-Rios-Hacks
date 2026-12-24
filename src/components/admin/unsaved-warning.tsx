import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

/** Where a click is about to take this tab, or null if it stays on the page. */
function findDestination(event: MouseEvent): string | null {
  const opensElsewhere = event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;
  const link = event.target instanceof Element ? event.target.closest("a") : null;
  if (!link?.href || opensElsewhere || link.target === "_blank" || link.hasAttribute("download")) {
    return null;
  }
  const { origin, pathname, search, hash } = new URL(link.href);
  if (origin !== window.location.origin || pathname === window.location.pathname) return null;
  return pathname + search + hash;
}

type UnsavedWarningProps = {
  isUnsaved: boolean;
  /** Clears what wasn't saved, once the person chooses to leave. */
  onDiscard: () => void;
  children: ReactNode;
};

/**
 * Asks before any link on the page, including the navbar and footer, leaves unsaved work behind.
 * The browser's Back button isn't covered, because the page keeps its work for coming forward.
 */
export function UnsavedWarning({ isUnsaved, onDiscard, children }: UnsavedWarningProps) {
  const [leavingTo, setLeavingTo] = useState<string>();
  const router = useRouter();

  useEffect(() => {
    if (!isUnsaved) return;
    const handleClick = (event: MouseEvent) => {
      const destination = findDestination(event);
      if (!destination) return;
      event.preventDefault();
      event.stopPropagation();
      setLeavingTo(destination);
    };
    const handleUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    // Runs before the link's own click handler.
    document.addEventListener("click", handleClick, { capture: true });
    window.addEventListener("beforeunload", handleUnload);
    return () => {
      document.removeEventListener("click", handleClick, { capture: true });
      window.removeEventListener("beforeunload", handleUnload);
    };
  }, [isUnsaved]);

  function leave() {
    if (!leavingTo) return;
    onDiscard();
    setLeavingTo(undefined);
    router.push(leavingTo);
  }

  return (
    <Dialog
      open={leavingTo !== undefined}
      onClose={() => setLeavingTo(undefined)}
      title="Leave without saving?"
      actions={
        <>
          <Button onClick={() => setLeavingTo(undefined)}>Keep reviewing</Button>
          <Button variant="secondary" onClick={leave}>
            Leave without saving
          </Button>
        </>
      }
    >
      {children}
    </Dialog>
  );
}
