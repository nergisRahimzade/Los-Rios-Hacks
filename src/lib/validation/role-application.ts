import type { Role } from "../../../content/roles";
import { isEmail } from "./email";
import { countCharacters } from "./text";

/**
 * The rules for the mentor, judge and sponsor forms. The form and the API both use them. The
 * `role_applications` table has the same limits.
 */
export type RoleId = Role["id"];

export const roleIds: RoleId[] = ["mentor", "judge", "sponsor"];

export const ROLE_LIMITS = { name: 200, email: 254, company: 200, message: 1000 } as const;

type Field = keyof typeof ROLE_LIMITS;

export type RoleApplication = {
  role: RoleId;
  name: string;
  /** In lower case. */
  email: string;
  /** Required from sponsors. Empty for the others. */
  company: string;
  /** Optional. */
  message: string;
};

export type RoleErrors = Partial<Record<Field, string>>;

const fields = Object.keys(ROLE_LIMITS) as Field[];

/** What's wrong, by field. Empty when it can be sent. */
export function findRoleErrors(application: RoleApplication): RoleErrors {
  const errors: RoleErrors = {};
  const { role, name, email, company } = application;
  if (!name) errors.name = "Enter your name.";
  if (!isEmail(email)) errors.email = "Enter a full email address, like name@example.com.";
  if (role === "sponsor" && !company) errors.company = "Enter your company or organization.";
  for (const field of fields) {
    const extra = countCharacters(application[field]) - ROLE_LIMITS[field];
    if (extra > 0) errors[field] ??= `Shorten this by ${extra} ${extra === 1 ? "character" : "characters"}.`;
  }
  return errors;
}

const textOf = (body: Record<string, unknown>, field: string) => {
  const value = body[field];
  // Postgres can't store a null character.
  return typeof value === "string" ? value.replaceAll("\0", "").trim() : "";
};

/** The application from a form or a request body, trimmed. Null when the role isn't one of ours. */
export function readRoleApplication(input: unknown): RoleApplication | null {
  if (typeof input !== "object" || input === null) return null;
  const body = input as Record<string, unknown>;
  const role = roleIds.find((id) => id === body.role);
  if (!role) return null;
  return {
    role,
    name: textOf(body, "name"),
    email: textOf(body, "email").toLowerCase(),
    company: role === "sponsor" ? textOf(body, "company") : "",
    message: textOf(body, "message"),
  };
}

/** A field that people don't see. Bots that fill in every field fill this one too. */
export const TRAP_FIELD = "website";
