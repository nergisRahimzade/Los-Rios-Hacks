"use client";

import Link from "next/link";
import type { ComponentProps } from "react";
import { useApplyClick } from "./account-popup";

/** A link to the application that opens the sign-up popup first when it's needed. */
export function ApplyLink(props: Omit<ComponentProps<typeof Link>, "href" | "onClick">) {
  return <Link {...props} href="/apply" onClick={useApplyClick()} />;
}
