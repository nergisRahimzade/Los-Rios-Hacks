import Link from "next/link";
import type { MouseEvent } from "react";
import { cx } from "@/lib/cx";
import { menuLinks } from "./nav-links";

type MenuPanelProps = {
  id: string;
  open: boolean;
  /** The label of the page or section you're in */
  current?: string;
  onFollow: (event: MouseEvent<HTMLAnchorElement>, href: string) => void;
  className?: string;
};

/** The list that the word Menu opens where the links don't fit on the river. */
export function MenuPanel({ id, open, current, onFollow, className }: MenuPanelProps) {
  return (
    <ul
      id={id}
      hidden={!open}
      className={cx(
        "absolute inset-x-3 z-10 overflow-y-auto rounded-3xl border-4 border-sun bg-foam p-3 font-river text-xl text-navy shadow-[0.4rem_0.5rem_0_rgb(34_38_92/0.42)] sm:columns-2",
        className,
      )}
    >
      {menuLinks.map(({ href, label }) => (
        <li key={href} className="break-inside-avoid py-0.5">
          <Link
            href={href}
            aria-current={current === label ? (href.startsWith("/#") ? "location" : "page") : undefined}
            onClick={(event) => onFollow(event, href)}
            className="sunlit flex min-h-11 items-center rounded-[0.6rem_1.4rem_1.4rem_0.6rem] px-4 pb-0.5 aria-current:bg-pale-water"
          >
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
}
