import { after } from "next/server";
import { reportError } from "@/lib/alerts";
import { apiError, apiJson } from "@/lib/api/errors";
import { currentPeriod } from "@/lib/application/period";
import type { StoredStatus } from "@/lib/application/server";
import type { SubmitResult } from "@/lib/application/types";
import { requireUser } from "@/lib/auth/server";
import { checkLimit } from "@/lib/rate-limit";
import { sendOnce } from "@/lib/email/send-once";
import { confirmationEmail } from "@/lib/email/templates/confirmation";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanAnswers, findAllErrors, textOf, type Answers } from "@/lib/validation/application";

type Row = {
  id: string;
  answers: Answers;
  status: StoredStatus;
  submitted_at: string | null;
  updated_at: string;
};

/** A save in another tab during submit makes the check run again on the newer answers. */
const ATTEMPTS = 3;

const submitted = (at: string) =>
  apiJson({ status: "submitted", submittedAt: new Date(at).toISOString() } satisfies SubmitResult);

/**
 * POST /api/application/submit (BE-6). Checks the saved answers again on the server, with the same
 * rules file the form uses, then locks them. The browser's own checks don't count: anyone can skip
 * them. Eligibility is part of those rules: being 18 or older, and being a current student or a
 * graduate since April 2025. Then it emails a confirmation (BE-8).
 */
export async function POST() {
  const { user, supabase, response } = await requireUser();
  if (response) return response;
  const limited = await checkLimit("submit", user.id);
  if (limited) return limited;

  for (let attempt = 0; attempt < ATTEMPTS; attempt += 1) {
    const { data: row, error } = await supabase
      .from("applications")
      .select("id, answers, status, submitted_at, updated_at")
      .eq("user_id", user.id)
      .maybeSingle<Row>();
    if (error) {
      await reportError("application submit", error);
      return apiError(500, "server-error", "Could not load the application.");
    }

    // Submitting twice is fine: answer with the first time.
    if (row?.submitted_at) return submitted(row.submitted_at);

    if (currentPeriod() !== "open") {
      return apiError(403, "closed", "Applications are not open.");
    }

    const fields = findAllErrors(row?.answers ?? {});
    if (!row || Object.keys(fields).length > 0) {
      return apiError(422, "incomplete", "Some answers are missing or need a fix.", fields);
    }

    // The checks passed, so the server locks it with the secret key. Hackers can't call this.
    const { data: submittedAt, error: submitError } = await createAdminClient().rpc(
      "submit_application",
      {
        target_user_id: user.id,
        checked_answers: cleanAnswers(row.answers),
        seen_updated_at: row.updated_at,
      },
    );
    if (submitError) {
      await reportError("application submit", submitError);
      return apiError(500, "server-error", "Could not submit the application.");
    }
    if (typeof submittedAt === "string") {
      // After the answer is sent, so a slow email never holds up the hacker. To the account's own
      // (checked) email. If it fails, email_log keeps it waiting for a later batch.
      const firstName = textOf(row.answers, "firstName").trim();
      after(() => sendOnce(row.id, "confirmation", user.email, confirmationEmail(firstName)));
      return submitted(submittedAt);
    }
    // Null: the draft changed after it was checked. Check the newer answers.
  }
  return apiError(500, "server-error", "The application kept changing. Try again.");
}
