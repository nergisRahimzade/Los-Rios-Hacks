import { usePathname } from "next/navigation";
import { useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { useFollowLink } from "./use-follow-link";

/**
 * Opens and closes the list behind the word Menu. `button` is that word, and `containerProps` go on
 * an element around both. A list that the browser opens by itself reports that with `setOpen`.
 */
export function useMenu(button: RefObject<HTMLElement | null>) {
  const pathname = usePathname();
  // Remembers the page, so the browser's Back button closes the menu too.
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const followLink = useFollowLink();
  const open = menuPage === pathname;
  const setOpen = (next: boolean) => setMenuPage(next ? pathname : null);
  const close = () => setOpen(false);

  return {
    open,
    close,
    setOpen,
    toggle: () => setOpen(!open),
    follow(event: MouseEvent<HTMLAnchorElement>, href: string) {
      // The menu is about to hide its links, so give the popup a visible place to return focus to.
      if (open) button.current?.focus();
      close();
      followLink(event, href);
    },
    containerProps: {
      onKeyDown(event: KeyboardEvent) {
        if (event.key !== "Escape" || !open) return;
        close();
        button.current?.focus();
      },
      onBlur(event: FocusEvent<HTMLElement>) {
        const next = event.relatedTarget;
        if (next && !event.currentTarget.contains(next)) close();
      },
    },
  };
}
