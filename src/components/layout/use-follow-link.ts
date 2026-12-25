import { usePathname } from "next/navigation";
import type { MouseEvent } from "react";
import { useApplyClick } from "@/components/auth/account-popup";

/** Click handler for links to the pages and sections in the menu. */
export function useFollowLink() {
  const pathname = usePathname();
  const handleApplyClick = useApplyClick();

  return (event: MouseEvent<HTMLAnchorElement>, href: string) => {
    if (href === "/apply") handleApplyClick(event);
    // The router ignores a link to the section already in the address bar, so scroll there here.
    if (pathname === "/" && href === `/${window.location.hash}`) {
      document.getElementById(href.slice(2))?.scrollIntoView();
    }
  };
}
