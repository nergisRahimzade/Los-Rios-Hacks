"use client";

import Link from "next/link";
import { useState } from "react";
import type { Role } from "../../../content/roles";
import { RoleForm, RoleThanks } from "@/components/roles/role-form";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

const buttonStyle = "role-button sunlit font-river";

/**
 * The "Become a …" button. Mentors and judges get a popup form. Sponsors go to the Sponsor us page,
 * like the navbar's link, and apply at the bottom of it.
 */
export function RolePrompt({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const title = `Become a ${role.id}`;

  function close() {
    setOpen(false);
    setSent(false);
  }

  if (role.id === "sponsor") {
    return (
      <Link href="/sponsor" className={`${buttonStyle} inline-block`}>
        {title}
      </Link>
    );
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className={buttonStyle}>
        {title}
      </button>
      <Dialog river open={open} onClose={close} title={title}>
        {/* The form stays while the dialog is closed, so closing it by accident keeps the answers. */}
        {sent ? (
          <RoleThanks>
            <Button className="mt-6" onClick={close}>
              Done
            </Button>
          </RoleThanks>
        ) : (
          <RoleForm role={role} onSent={() => setSent(true)} />
        )}
      </Dialog>
    </>
  );
}
