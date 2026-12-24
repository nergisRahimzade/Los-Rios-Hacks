import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ComponentPreview } from "./component-preview";

export const metadata: Metadata = { title: "Components" };

/** Team reference for the shared components. Only exists while running `npm run dev`. */
export default function ComponentsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <ComponentPreview />;
}
