import type { AuthError } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/browser";
import type { AuthErrorCode, AuthResult, AuthService } from "./types";

/**
 * The real sign-in, with Supabase Auth (BE-3). It keeps the mock's shape, so the screens don't
 * change. Supabase emails a 6-digit code for sign-up and password reset; Resend delivers it (see
 * docs/auth-setup.md).
 */
const normalize = (email: string) => email.trim().toLowerCase();

const fail = (code: AuthErrorCode): AuthResult => ({ status: "error", code });

function failure(error: AuthError): AuthResult {
  switch (error.code) {
    case "invalid_credentials":
      return fail("wrong-credentials");
    case "user_already_exists":
    case "email_exists":
      return fail("email-taken");
    // Supabase gives this one code for a wrong code and for an expired one.
    case "otp_expired":
      return fail("wrong-code");
    // Supabase Auth's own limits (BE-13, docs/request-limits.md).
    case "over_request_rate_limit":
    case "over_email_send_rate_limit":
      return fail("too-many");
    default:
      return fail("unknown");
  }
}

/** Where to land after Google: the hacker portal, or back on the form if they signed in there. */
const returnPath = () => (window.location.pathname === "/apply" ? "/apply" : "/hacker-portal");

async function sendSignUpCode(email: string): Promise<AuthResult> {
  const { error } = await createClient().auth.resend({ type: "signup", email });
  return error ? failure(error) : { status: "code-sent" };
}

async function sendResetCode(email: string): Promise<AuthResult> {
  // Answers the same whether or not the account exists, so it can't be used to look people up.
  const { error } = await createClient().auth.resetPasswordForEmail(email);
  return error ? failure(error) : { status: "code-sent" };
}

export const supabaseAuth: AuthService = {
  async signUp(rawEmail, password) {
    const email = normalize(rawEmail);
    const { data, error } = await createClient().auth.signUp({ email, password });
    if (error) return failure(error);
    // Supabase hides whether an email is taken by sending back a user with no sign-in methods.
    if (data.user?.identities?.length === 0) return fail("email-taken");
    // Only when email checks are off, as on a local Supabase.
    if (data.session) return { status: "signed-in" };
    return { status: "code-sent" };
  },

  async signIn(rawEmail, password) {
    const email = normalize(rawEmail);
    const { error } = await createClient().auth.signInWithPassword({ email, password });
    if (!error) return { status: "signed-in" };
    if (error.code !== "email_not_confirmed") return failure(error);
    // The password was right but the email isn't checked yet: send a code, as the mock does.
    // A code sent under a minute ago is refused, and that one still works, so move on regardless.
    await sendSignUpCode(email);
    return { status: "code-sent" };
  },

  async signInWithGoogle() {
    const next = encodeURIComponent(returnPath());
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback?next=${next}` },
    });
    if (error) return fail("unknown");
    // The browser is leaving for Google, so keep the button waiting until it does.
    return new Promise<AuthResult>(() => {});
  },

  resendCode(rawEmail, purpose) {
    const email = normalize(rawEmail);
    return purpose === "reset" ? sendResetCode(email) : sendSignUpCode(email);
  },

  async verifyEmail(rawEmail, code) {
    const { error } = await createClient().auth.verifyOtp({
      email: normalize(rawEmail),
      token: code.trim(),
      type: "email",
    });
    return error ? failure(error) : { status: "signed-in" };
  },

  requestPasswordReset(rawEmail) {
    return sendResetCode(normalize(rawEmail));
  },

  async resetPassword(rawEmail, code, password) {
    const supabase = createClient();
    const { error } = await supabase.auth.verifyOtp({
      email: normalize(rawEmail),
      token: code.trim(),
      type: "recovery",
    });
    if (error) return failure(error);
    // The code signed them in, so this changes their own password.
    const { error: updateError } = await supabase.auth.updateUser({ password });
    // Choosing the old password again is fine: they're signed in either way.
    if (updateError && updateError.code !== "same_password") return failure(updateError);
    return { status: "signed-in" };
  },

  async signOut() {
    await createClient().auth.signOut();
  },
};

let sessionEmail: string | null | undefined;
let listening = false;
const listeners = new Set<() => void>();

/** Follows sign-ins and sign-outs, in this tab and others. Supabase tells us the first state too. */
export function subscribeToSupabaseSession(listener: () => void) {
  if (!listening) {
    listening = true;
    createClient().auth.onAuthStateChange((_event, session) => {
      sessionEmail = session?.user.email ?? null;
      listeners.forEach((notify) => notify());
    });
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Undefined until Supabase has read the saved session. For showing screens only: the server checks again. */
export const readSupabaseSessionEmail = () => sessionEmail;
