"use client";

import { useState, type ComponentProps, type FormEvent, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { isEmail } from "@/lib/validation/email";

export const MIN_PASSWORD_LENGTH = 8;

type FieldName = "email" | "password" | "code";
type Values = Record<FieldName, string>;
export type StepError = { field?: FieldName; message: string };

const fields: Record<
  "email" | "current-password" | "new-password" | "code",
  {
    name: FieldName;
    label: string;
    input: Omit<ComponentProps<typeof TextInput>, "label">;
    check: (value: string) => string | null;
  }
> = {
  email: {
    name: "email",
    label: "Email",
    input: { type: "email", autoComplete: "email" },
    check: (value) =>
      isEmail(value) ? null : "Enter a full email address, like name@example.com.",
  },
  "current-password": {
    name: "password",
    label: "Password",
    input: { type: "password", autoComplete: "current-password" },
    check: (value) => (value ? null : "Enter your password."),
  },
  "new-password": {
    name: "password",
    label: "Password",
    input: {
      type: "password",
      autoComplete: "new-password",
      hint: `At least ${MIN_PASSWORD_LENGTH} characters.`,
    },
    check: (value) =>
      value.length >= MIN_PASSWORD_LENGTH
        ? null
        : `Use at least ${MIN_PASSWORD_LENGTH} characters.`,
  },
  code: {
    name: "code",
    label: "6-digit code",
    input: { type: "text", inputMode: "numeric", autoComplete: "one-time-code", maxLength: 12 },
    check: (value) => (/^\d{6}$/.test(value) ? null : "Enter the 6 digits from the email."),
  },
};

type StepFormProps = {
  ask: (keyof typeof fields)[];
  submitLabel: string;
  defaultEmail?: string;
  disabled?: boolean;
  /** Goes up with each new code, which clears errors about the old one. */
  codesSent?: number;
  /** Returns what went wrong, or nothing when the flow moves on. */
  onSubmit: (values: Values) => Promise<StepError | void>;
  children?: ReactNode;
};

/** One screen of the sign-in flow. Checks the fields first, then shows errors from the service. */
export function StepForm({
  ask,
  submitLabel,
  defaultEmail,
  disabled,
  codesSent = 0,
  onSubmit,
  children,
}: StepFormProps) {
  const [errors, setErrors] = useState<Partial<Values>>({});
  const [formError, setFormError] = useState("");
  const [sending, setSending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errorsFor, setErrorsFor] = useState(codesSent);
  if (errorsFor !== codesSent) {
    setErrorsFor(codesSent);
    setErrors({});
    setFormError("");
  }
  const asked = ask.map((key) => fields[key]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending || disabled) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const read = (name: FieldName) => String(data.get(name) ?? "");
    const values: Values = {
      email: read("email").trim() || (defaultEmail ?? ""),
      password: read("password"),
      code: read("code").replace(/\s/g, ""),
    };
    const focus = (name: FieldName) => (form.elements.namedItem(name) as HTMLElement | null)?.focus();

    const found: Partial<Values> = {};
    for (const field of asked) {
      const problem = field.check(values[field.name]);
      if (problem) found[field.name] = problem;
    }
    setErrors(found);
    setFormError("");
    const firstInvalid = asked.find((field) => found[field.name]);
    if (firstInvalid) {
      focus(firstInvalid.name);
      return;
    }

    setSending(true);
    try {
      const problem = await onSubmit(values);
      if (problem?.field) {
        setErrors({ [problem.field]: problem.message });
        focus(problem.field);
      } else if (problem) {
        setFormError(problem.message);
      }
    } catch {
      setFormError("Something went wrong. Check your connection and try again.");
    } finally {
      setSending(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-4">
      {asked.map(({ input, name, label }) => (
        <TextInput
          key={name}
          {...input}
          name={name}
          label={label}
          type={name === "password" && showPassword ? "text" : input.type}
          defaultValue={name === "email" ? defaultEmail : undefined}
          required
          error={errors[name]}
        />
      ))}
      {asked.some((field) => field.name === "password") && (
        <label className="flex min-h-11 w-fit cursor-pointer items-center gap-3">
          <input
            type="checkbox"
            checked={showPassword}
            onChange={(event) => setShowPassword(event.target.checked)}
            className="size-5 accent-night"
          />
          Show password
        </label>
      )}
      <div role="alert">{formError && <p className="font-semibold text-ember">{formError}</p>}</div>
      <Button type="submit" loading={sending} disabled={disabled}>
        {submitLabel}
      </Button>
      {children}
    </form>
  );
}
