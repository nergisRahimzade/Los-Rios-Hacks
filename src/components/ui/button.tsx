"use client";

import Link from "next/link";
import type { ComponentProps, MouseEvent } from "react";
import { cx } from "@/lib/cx";
import { base, buttonClass, hover, padding, variants, type Variant } from "./button-style";
import { Spinner } from "./spinner";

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
        iconOnly ? "size-12 shrink-0" : padding[variant],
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
  return <Link {...props} className={buttonClass(variant, className)} />;
}
