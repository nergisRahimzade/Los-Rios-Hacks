import type { ComponentProps } from "react";

type ExternalLinkProps = Omit<ComponentProps<"a">, "href" | "target" | "rel"> & { href: string };

/** A link to another site. Opens in a new tab and says so to screen readers. */
export function ExternalLink({ children, ...props }: ExternalLinkProps) {
  return (
    <a {...props} target="_blank" rel="noopener noreferrer">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
