"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { cx } from "@/lib/cx";
import { Spinner } from "./spinner";

type Variant = "primary" | "secondary" | "quiet";

const base =
  "inline-flex min-h-12 items-center justify-center gap-2 rounded-full font-display text-lg leading-tight font-black transition duration-200";

const padding = "px-7 py-2";

const variants: Record<Variant, string> = {
  primary: "halftone bg-gold text-night",
  secondary: "border-2 border-night bg-mist text-night",
  quiet: "underline decoration-2 underline-offset-4",
};

const hover: Record<Variant, string> = {
  primary: "hover:-translate-y-0.5 hover:bg-orange active:translate-y-0",
  secondary: "hover:-translate-y-0.5 hover:bg-butter active:translate-y-0",
  quiet: "hover:decoration-4",
};

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  /** Shows a spinner and ignores clicks. The button keeps keyboard focus. */
  loading?: boolean;
  /** Round button that holds only an icon. Give it an aria-label. */
  iconOnly?: boolean;
};

export function Button({
  variant = "primary",
  loading = false,
  iconOnly = false,
  disabled = false,
  type = "button",
  className,
  onClick,
  children,
  ...props
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      {...props}
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      onClick={handleClick}
      className={cx(
        base,
        iconOnly ? "size-12 shrink-0" : padding,
        variants[variant],
        !disabled && !loading && hover[variant],
        disabled && "cursor-not-allowed opacity-50",
        loading && "cursor-progress",
        className,
      )}
    >
      {loading && <Spinner />}
      {children}
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant };

/** Looks like a button, but goes to another page. */
export function ButtonLink({
  variant = "primary",
  className,
  ...props
}: ButtonLinkProps) {
  return (
    <Link
      {...props}
      className={cx(base, padding, variants[variant], hover[variant], className)}
    />
  );
}
