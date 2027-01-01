import Link from "next/link";
import { cx } from "@/lib/cx";
import type { RoleId } from "@/lib/validation/role-application";

export type AdminTab = "hacker" | RoleId;

export const tabs: { id: AdminTab; label: string; href: string }[] = [
  { id: "hacker", label: "Hackers", href: "/admin" },
  { id: "sponsor", label: "Sponsors", href: "/admin/sponsors" },
  { id: "mentor", label: "Mentors", href: "/admin/mentors" },
  { id: "judge", label: "Judges", href: "/admin/judges" },
];

/** Switches between the hacker applications and the sponsor, mentor and judge ones. */
export function AdminTabs({ current }: { current: AdminTab }) {
  return (
    <nav aria-label="Kinds of applications" className="mt-4 mb-6 border-b-2 border-night/20">
      <ul className="-mb-0.5 flex flex-wrap gap-x-1">
        {tabs.map(({ id, label, href }) => (
          <li key={id}>
            <Link
              href={href}
              aria-current={id === current ? "page" : undefined}
              className={cx(
                "inline-flex min-h-11 items-center border-b-4 px-3 font-semibold",
                id === current
                  ? "border-night"
                  : "border-transparent underline-offset-4 hover:underline",
              )}
            >
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
