import { usePathname } from "next/navigation";
import { useState, type FocusEvent, type KeyboardEvent, type MouseEvent, type RefObject } from "react";
import { useFollowLink } from "./use-follow-link";

/**
 * Opens and closes the list behind the word Menu. `button` is that word, and `containerProps` go on
 * an element around both.
 */
export function useMenu(button: RefObject<HTMLButtonElement | null>) {
  const pathname = usePathname();
  // Remembers the page, so the browser's Back button closes the menu too.
  const [menuPage, setMenuPage] = useState<string | null>(null);
  const followLink = useFollowLink();
  const open = menuPage === pathname;
  const close = () => setMenuPage(null);

  return {
    open,
    close,
    toggle: () => setMenuPage(open ? null : pathname),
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
