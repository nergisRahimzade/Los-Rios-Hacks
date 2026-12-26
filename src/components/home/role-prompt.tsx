"use client";

import { useState, type FormEvent } from "react";
import type { Role } from "../../../content/roles";
import { Button, ButtonLink } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { TextArea, TextInput } from "@/components/ui/field";
import { isEmail } from "@/lib/validation/email";

type Errors = { name?: string; email?: string; company?: string };

function findErrors(data: FormData, isSponsor: boolean): Errors {
  const text = (field: string) => String(data.get(field) ?? "").trim();
  const errors: Errors = {};
  if (!text("name")) errors.name = "Enter your name.";
  if (!isEmail(text("email"))) {
    errors.email = "Enter a full email address, like name@example.com.";
  }
  if (isSponsor && !text("company")) errors.company = "Enter your company or organization.";
  return errors;
}

function RoleForm({ role, onFinish }: { role: Role; onFinish: () => void }) {
  const [errors, setErrors] = useState<Errors>({});
  const isSponsor = role.id === "sponsor";

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const found = findErrors(new FormData(form), isSponsor);
    setErrors(found);

    const firstInvalid = ["name", "email", "company"].find((field) => field in found);
    if (firstInvalid) {
      (form.elements.namedItem(firstInvalid) as HTMLElement).focus();
      return;
    }
    // Nothing is sent yet. This needs a backend route for role sign-ups.
    onFinish();
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4 text-lg">
      <TextInput label="Name" name="name" autoComplete="name" required error={errors.name} />
      <TextInput
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        error={errors.email}
      />
      {isSponsor && (
        <TextInput
          label="Company or organization"
          name="company"
          autoComplete="organization"
          required
          error={errors.company}
        />
      )}
      <TextArea label={role.question} name="message" rows={3} />
      <div className="mt-2 flex flex-wrap items-center gap-3">
        <Button type="submit">Send</Button>
        {isSponsor && (
          <ButtonLink href="/sponsor" variant="quiet">
            See sponsorship details
          </ButtonLink>
        )}
      </div>
    </form>
  );
}

function Thanks({ onClose }: { onClose: () => void }) {
  return (
    <div ref={(element) => element?.focus()} tabIndex={-1} className="text-lg outline-none">
      <p>Thanks for wanting to help! This form is still a preview, so your answers weren’t sent.</p>
      <Button className="mt-6" onClick={onClose}>
        Done
      </Button>
    </div>
  );
}

/** The "Become a …" button and the prompt it opens. */
export function RolePrompt({ role }: { role: Role }) {
  const [open, setOpen] = useState(false);
  const [finished, setFinished] = useState(false);
  const title = `Become a ${role.id}`;

  function close() {
    setOpen(false);
    setFinished(false);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="role-button sunlit font-river">
        {title}
      </button>
      <Dialog open={open} onClose={close} title={title}>
        {/* The form stays while the dialog is closed, so closing it by accident keeps the answers. */}
        {finished ? (
          <Thanks onClose={close} />
        ) : (
          <RoleForm role={role} onFinish={() => setFinished(true)} />
        )}
      </Dialog>
    </>
  );
}
