export type AuthErrorCode =
  | "email-taken"
  | "wrong-credentials"
  | "wrong-code"
  | "expired-code"
  | "unknown";

/** `previewCode` is only set by the mock, which can't send email. */
export type AuthResult =
  | { status: "signed-in" }
  | { status: "code-sent"; previewCode?: string }
  | { status: "error"; code: AuthErrorCode };

export type Session = { email: string };

/** What the sign-in screens need. BE-3 replaces the mock with Supabase behind this same shape. */
export type AuthService = {
  signUp: (email: string, password: string) => Promise<AuthResult>;
  /** Sends a new code instead of signing in when the email isn't verified yet. */
  signIn: (email: string, password: string) => Promise<AuthResult>;
  signInWithGoogle: () => Promise<AuthResult>;
  resendCode: (email: string) => Promise<AuthResult>;
  verifyEmail: (email: string, code: string) => Promise<AuthResult>;
  /** Answers the same way whether or not the account exists, so it can't be used to look people up. */
  requestPasswordReset: (email: string) => Promise<AuthResult>;
  resetPassword: (email: string, code: string, password: string) => Promise<AuthResult>;
  signOut: () => Promise<void>;
};
