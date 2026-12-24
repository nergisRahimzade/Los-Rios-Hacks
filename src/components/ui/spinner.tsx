import { cx } from "@/lib/cx";

/** Decorative. The component that shows it is responsible for aria-busy. */
export function Spinner({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx(
        "inline-block size-5 shrink-0 animate-spin rounded-full border-3 border-current border-t-transparent",
        className,
      )}
    />
  );
}
