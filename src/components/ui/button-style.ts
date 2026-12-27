import { cx } from "@/lib/cx";

export type Variant = "primary" | "secondary" | "quiet";

/* The ui- classes do nothing by themselves. river-pages.css gives them the welcome page's look inside .river-look. */

export const base =
  "ui-button inline-flex min-h-12 items-center justify-center gap-2 rounded-full font-display text-lg leading-tight font-black transition duration-200";

export const padding: Record<Variant, string> = {
  primary: "px-7 py-2",
  secondary: "px-7 py-2",
  /** Looks like a link, so it lines up with the text around it. */
  quiet: "px-1 py-2",
};

export const variants: Record<Variant, string> = {
  primary: "ui-button-primary halftone bg-gold text-night",
  secondary: "ui-button-secondary border-2 border-night bg-mist text-night",
  quiet: "ui-button-quiet underline decoration-2 underline-offset-4",
};

export const hover: Record<Variant, string> = {
  primary: "hover:-translate-y-0.5 hover:bg-orange active:translate-y-0",
  secondary: "hover:-translate-y-0.5 hover:bg-butter active:translate-y-0",
  quiet: "hover:decoration-4",
};

/** The button look, for links that aren't pages, such as downloads and email. */
export function buttonClass(variant: Variant = "primary", className?: string) {
  return cx(base, padding[variant], variants[variant], hover[variant], className);
}
