export type AuthErrorCode =
  | "email-taken"
  | "wrong-credentials"
  | "wrong-code"
  | "expired-code"
  | "too-many"
  | "unknown";

/** `previewCode` is only set by the mock, which can't send email. */
export type AuthResult =
  | { status: "signed-in" }
  | { status: "code-sent"; previewCode?: string }
  | { status: "error"; code: AuthErrorCode };

export type Session = { email: string };

/** Admins come from an approved list (BE-4). Everyone else who signs in is a hacker. */
export type Role = "hacker" | "admin";

/** What GET /api/me answers. */
export type Me = { email: string; role: Role };

/** Which code to send again: the one that checks a new email, or the one that resets a password. */
export type CodePurpose = "verify" | "reset";

/** What the sign-in screens need. BE-3 replaces the mock with Supabase behind this same shape. */
export type AuthService = {
  signUp: (email: string, password: string) => Promise<AuthResult>;
  /** Sends a new code instead of signing in when the email isn't verified yet. */
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  resendCode: (email: string, purpose: CodePurpose) => Promise<AuthResult>;
  verifyEmail: (email: string, code: string) => Promise<AuthResult>;
  /** Answers the same way whether or not the account exists, so it can't be used to look people up. */
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  resetPassword: (email: string, code: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
};
