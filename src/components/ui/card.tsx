import Link from "next/link";
import type { ReactNode } from "react";
import { cx } from "@/lib/cx";

type CardProps = {
  title: string;
  children: ReactNode;
  /** Makes the whole card a link, with hover and focus states. */
  href?: string;
  /** Replaces the content with a message, for example when loading failed. */
  error?: string;
  loading?: boolean;
  disabled?: boolean;
  className?: string;
};

export function Card({
  title,
  children,
  href,
  error,
  loading = false,
  disabled = false,
  className,
}: CardProps) {
  const isLink = Boolean(href) && !loading && !disabled && !error;

  return (
    <article
      aria-busy={loading || undefined}
      className={cx(
        "relative rounded-3xl border-3 bg-mist p-6 text-night",
        error ? "border-ember" : "border-gold",
        isLink &&
          "transition duration-200 focus-within:border-orange hover:-translate-y-1 hover:border-orange hover:bg-butter",
        disabled && "opacity-55",
        className,
      )}
    >
      <h3 className="font-display text-2xl font-black">
        {isLink && href ? (
          <Link href={href} className="after:absolute after:inset-0 after:rounded-3xl">
            {title}
          </Link>
        ) : (
          title
        )}
      </h3>
      <div className="mt-2">
        {loading ? (
          <>
            <span className="sr-only">Loading</span>
            <div aria-hidden="true" className="animate-pulse space-y-3 py-1">
              <div className="h-4 rounded-full bg-night/20" />
              <div className="h-4 w-2/3 rounded-full bg-night/20" />
            </div>
          </>
        ) : error ? (
          <p className="font-semibold text-ember">{error}</p>
        ) : (
          children
        )}
      </div>
    </article>
  );
}
