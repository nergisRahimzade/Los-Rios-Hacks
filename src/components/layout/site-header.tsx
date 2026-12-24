import Link from "next/link";

const pages = [
  { href: "/sponsor", label: "Sponsor us" },
  { href: "/apply", label: "Apply" },
  { href: "/portal", label: "Portal" },
  { href: "/admin", label: "Admin" },
];

/** Plain links between the five pages. FE-3 replaces this with the river navbar. */
export function SiteHeader() {
  return (
    <header className="bg-gold text-night">
      <nav
        aria-label="Main"
        className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 px-5 py-2"
      >
        <Link href="/" className="mr-auto py-2 font-display text-xl font-black">
          Los Rios Hacks
        </Link>
        {pages.map((page) => (
          <Link
            key={page.href}
            href={page.href}
            className="py-2 underline-offset-4 hover:underline"
          >
            {page.label}
          </Link>
        ))}
      </nav>
    </header>
  );
}
