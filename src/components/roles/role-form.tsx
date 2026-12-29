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

/** Field order, so the first problem gets focus. */
const order = ["name", "company", "email", "linkedin", "message"] as const;

/** At the bottom of every form. Sponsors read it next to the button, so that their form fits beside the page's title. */
const FOLLOW_UP =
  "Los Rios Hacks team will follow-up with an email regarding additional details in 1 week upon receiving your application.";

/** Sponsors get their own wording, with examples in the boxes. */
const sponsorText = {
  name: { label: "Your name", placeholder: "Jane Doe" },
  company: { label: "Company", placeholder: "Your organization" },
  email: { label: "Work email", placeholder: "you@company.com" },
  message: { placeholder: "Tell us a little about your team and interests." },
};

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
        // The same email 3 times today, or 10 sends from one network in an hour (BE-13).
        setProblem(
          "You’ve sent this form many times in a short while, so this one wasn’t saved. If you sent it before, we have your answers. Otherwise, try again in an hour.",
        );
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
      <div className={isSponsor ? "grid gap-4 sm:grid-cols-2" : "contents"}>
        <TextInput
          label={isSponsor ? sponsorText.name.label : "Name"}
          placeholder={isSponsor ? sponsorText.name.placeholder : undefined}
          name="name"
          autoComplete="name"
          required
          error={errors.name}
        />
        {isSponsor && (
          <TextInput
            label={sponsorText.company.label}
            placeholder={sponsorText.company.placeholder}
            name="company"
            autoComplete="organization"
            required
            error={errors.company}
          />
        )}
      </div>
      <TextInput
        label={isSponsor ? sponsorText.email.label : "Email"}
        placeholder={isSponsor ? sponsorText.email.placeholder : undefined}
        name="email"
        type="email"
        autoComplete="email"
        required
        error={errors.email}
      />
      {!isSponsor && (
        <TextInput
          label="LinkedIn"
          placeholder="linkedin.com/in/yourname"
          name="linkedin"
          type="url"
          inputMode="url"
          autoComplete="url"
          required
          error={errors.linkedin}
        />
      )}
      <TextArea
        label={role.question}
        placeholder={isSponsor ? sponsorText.message.placeholder : undefined}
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
          {isSponsor ? "Send sponsor interest" : "Send"}
          {isSponsor && (
            <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 fill-none stroke-current stroke-[2.5]">
              <path strokeLinecap="round" strokeLinejoin="round" d="M4 12H19M13 6L19 12L13 18" />
            </svg>
          )}
        </Button>
        {isSponsor && <p className="min-w-56 flex-1 text-base leading-snug">{FOLLOW_UP}</p>}
        <p role="alert" className="font-semibold text-ember empty:hidden">
          {problem}
        </p>
      </div>
      {!isSponsor && <p className="text-base">{FOLLOW_UP}</p>}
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
