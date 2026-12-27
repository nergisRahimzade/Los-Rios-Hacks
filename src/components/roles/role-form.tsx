"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import type { Role } from "../../../content/roles";
import { Button } from "@/components/ui/button";
import { TextArea, TextInput } from "@/components/ui/field";
import { roleApplications } from "@/lib/roles";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import {
  findRoleErrors,
  readRoleApplication,
  ROLE_LIMITS,
  TRAP_FIELD,
  type RoleErrors,
} from "@/lib/validation/role-application";

const order = ["name", "email", "company", "message"] as const;

/** The mentor, judge or sponsor form. Calls `onSent` once the application is saved. */
export function RoleForm({ role, onSent }: { role: Role; onSent: () => void }) {
  const [errors, setErrors] = useState<RoleErrors>({});
  const [message, setMessage] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  const isSponsor = role.id === "sponsor";

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form));
    const application = readRoleApplication({ ...data, role: role.id });
    if (!application) return;

    const found = findRoleErrors(application);
    setErrors(found);
    setProblem("");
    const firstInvalid = order.find((field) => field in found);
    if (firstInvalid) {
      (form.elements.namedItem(firstInvalid) as HTMLElement).focus();
      return;
    }

    setSending(true);
    try {
      const trap = String(data[TRAP_FIELD] ?? "");
      // The hidden field only matters to the API, which pretends to save what a bot sends.
      const result = trap ? "sent" : await roleApplications.send(application);
      if (result === "too-many") {
        setProblem("You’ve already applied 3 times today. We have your answers, so we’ll be in touch.");
      } else {
        onSent();
      }
    } catch {
      setProblem("Your application wasn’t sent. Check your connection and try again.");
    } finally {
      setSending(false);
    }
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
      <TextArea
        label={role.question}
        name="message"
        rows={3}
        limit={ROLE_LIMITS.message}
        value={message}
        onChange={(event) => setMessage(event.target.value)}
        error={errors.message}
      />
      {/* Hidden from people, including screen readers. Bots fill it in. */}
      <input
        type="text"
        name={TRAP_FIELD}
        tabIndex={-1}
        autoComplete="off"
        aria-hidden="true"
        className="hidden"
      />
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" loading={sending}>
          Send
        </Button>
        <p role="alert" className="font-semibold text-ember empty:hidden">
          {problem}
        </p>
      </div>
    </form>
  );
}

/** What people read once their application is sent. */
export function RoleThanks({ children }: { children?: ReactNode }) {
  return (
    <div ref={(element) => element?.focus()} tabIndex={-1} className="text-lg outline-none">
      <p>
        {isSupabaseConfigured
          ? "Thanks for wanting to help! We’ll email you soon."
          : "Thanks for wanting to help! This is a preview, so your answers are saved only in this browser."}
      </p>
      {children}
    </div>
  );
}
