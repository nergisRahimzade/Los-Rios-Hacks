"use client";

import { useState } from "react";
import { roles } from "../../../content/roles";
import { RoleForm, RoleThanks } from "@/components/roles/role-form";

const sponsor = roles.find((role) => role.id === "sponsor")!;

/** The sponsor application beside the title of the Sponsor us page. */
export function SponsorApplication() {
  const [sent, setSent] = useState(false);
  return sent ? <RoleThanks /> : <RoleForm role={sponsor} onSent={() => setSent(true)} />;
}
