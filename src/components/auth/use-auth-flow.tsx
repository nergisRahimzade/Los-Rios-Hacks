"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { auth, type AuthErrorCode, type AuthResult } from "@/lib/auth";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { StepForm, type StepError, type Values } from "./step-form";

export type AuthStep = "sign-up" | "sign-in" | "verify-email" | "forgot-password" | "new-password";

const titles: Record<AuthStep, string> = {
  "sign-up": "Create your account",
  "sign-in": "Welcome back",
  "verify-email": "Check your email",
  "forgot-password": "Reset your password",
  "new-password": "Choose a new password",
};

const problems: Record<AuthErrorCode, StepError> = {
  "email-taken": {
    field: "email",
    message: "This email already has an account. Sign in, or reset your password.",
  },
  "wrong-credentials": {
    message: "That email and password don’t match. Try again, or reset your password.",
  },
  "wrong-code": {
    field: "code",
    message: "That code isn’t right. Check the newest email and try again.",
  },
  "expired-code": { field: "code", message: "That code has expired. Send a new one below." },
  "too-many": { message: "Too many tries in a short while. Wait a few minutes and try again." },
  unknown: { message: "Something went wrong. Please try again." },
};

function GoogleMark() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5">
      <path fill="#4285F4" d="M22.6 12.2c0-.7-.1-1.5-.2-2.2H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2.1-2 3.3-4.8 3.3-8.2Z" />
      <path fill="#34A853" d="M12 23c3 0 5.5-1 7.3-2.6l-3.6-2.8a6.6 6.6 0 0 1-9.9-3.5H2.2v2.9A11 11 0 0 0 12 23Z" />
      <path fill="#FBBC05" d="M5.8 14.1a6.6 6.6 0 0 1 0-4.2V7H2.2a11 11 0 0 0 0 10l3.6-2.9Z" />
      <path fill="#EA4335" d="M12 5.4c1.6 0 3 .6 4.2 1.6l3.2-3.1A11 11 0 0 0 2.2 7l3.6 2.9A6.6 6.6 0 0 1 12 5.4Z" />
    </svg>
  );
}

/** Only one request runs at a time, so an older one can't change the screen after a newer one. */
type Request = "form" | "google" | "resend";

type Flow = { step: AuthStep; email: string; previewCode?: string };

/** The sign-up, sign-in, email check and password reset screens, for a popup or a page to show. */
export function useAuthFlow(firstStep: AuthStep, onSignedIn: () => void) {
  const [flow, setFlow] = useState<Flow>({ step: firstStep, email: "" });
  const [request, setRequest] = useState<Request>();
  const [notice, setNotice] = useState("");
  const [codesSent, setCodesSent] = useState(0);
  const screen = useRef<HTMLDivElement>(null);
  const shownStep = useRef(firstStep);
  const { step, email, previewCode } = flow;

  // The button that was just pressed is gone after a step change, so move on to the first field.
  useEffect(() => {
    if (shownStep.current === step) return;
    shownStep.current = step;
    screen.current?.querySelector("input")?.focus();
  }, [step]);

  function goTo(next: Partial<Flow> & { step: AuthStep }) {
    setNotice("");
    setFlow({ email, ...next });
  }

  function handle(result: AuthResult, next?: Flow): StepError | void {
    if (result.status === "error") return problems[result.code];
    if (result.status === "signed-in") return onSignedIn();
    if (next) goTo({ ...next, previewCode: result.previewCode });
  }

  /** For the form's own button. The form shows what went wrong. */
  function submitWith(action: (values: Values) => Promise<StepError | void>) {
    return async (values: Values) => {
      setRequest("form");
      setNotice("");
      try {
        return await action(values);
      } finally {
        setRequest(undefined);
      }
    };
  }

  /** For the buttons outside the form. */
  async function run(name: Request, action: () => Promise<void>) {
    setRequest(name);
    setNotice("");
    try {
      await action();
    } catch {
      setNotice("Something went wrong. Check your connection and try again.");
    } finally {
      setRequest(undefined);
    }
  }

  const waitingFor = (name: Request) => ({
    loading: request === name,
    disabled: request !== undefined && request !== name,
  });

  const googleButton = (
    <>
      <p aria-hidden="true" className="text-center">
        or
      </p>
      <Button
        variant="secondary"
        {...waitingFor("google")}
        onClick={() =>
          run("google", async () => {
            const problem = handle(await auth.signInWithGoogle());
            if (problem) setNotice(problem.message);
          })
        }
      >
        <GoogleMark />
        Continue with Google
      </Button>
    </>
  );

  const link = (label: string, nextStep: AuthStep) => (
    <Button
      variant="quiet"
      disabled={request !== undefined}
      onClick={(event) => {
        const input = event.currentTarget.form?.elements.namedItem("email");
        const typed = input instanceof HTMLInputElement ? input.value.trim() : email;
        goTo({ step: nextStep, email: typed });
      }}
    >
      {label}
    </Button>
  );

  const resend = (
    <Button
      variant="quiet"
      {...waitingFor("resend")}
      onClick={() =>
        run("resend", async () => {
          const result = await auth.resendCode(email, step === "new-password" ? "reset" : "verify");
          if (result.status !== "code-sent") throw new Error("No code sent");
          setFlow({ ...flow, previewCode: result.previewCode });
          setCodesSent(codesSent + 1);
          setNotice("We sent a new code. Older codes no longer work.");
        })
      }
    >
      Send a new code
    </Button>
  );

  const screens: Record<AuthStep, ReactNode> = {
    "sign-up": (
      <StepForm
        key={step}
        ask={["email", "new-password"]}
        submitLabel="Create account"
        defaultEmail={email}
        disabled={waitingFor("form").disabled}
        onSubmit={submitWith(async (values) =>
          handle(await auth.signUp(values.email, values.password), {
            step: "verify-email",
            email: values.email,
          }),
        )}
      >
        {googleButton}
        {link("I already have an account", "sign-in")}
      </StepForm>
    ),
    "sign-in": (
      <StepForm
        key={step}
        ask={["email", "current-password"]}
        submitLabel="Sign in"
        defaultEmail={email}
        disabled={waitingFor("form").disabled}
        onSubmit={submitWith(async (values) =>
          handle(await auth.signIn(values.email, values.password), {
            step: "verify-email",
            email: values.email,
          }),
        )}
      >
        {googleButton}
        {link("I forgot my password", "forgot-password")}
        {link("Create an account", "sign-up")}
      </StepForm>
    ),
    "verify-email": (
      <StepForm
        key={step}
        ask={email ? ["code"] : ["email", "code"]}
        codesSent={codesSent}
        submitLabel="Verify email"
        defaultEmail={email}
        disabled={waitingFor("form").disabled}
        onSubmit={submitWith(async (values) =>
          handle(await auth.verifyEmail(values.email, values.code)),
        )}
      >
        {email ? resend : link("I need a new code", "sign-in")}
        {email && link("Use a different email", "sign-up")}
      </StepForm>
    ),
    "forgot-password": (
      <StepForm
        key={step}
        ask={["email"]}
        submitLabel="Send code"
        defaultEmail={email}
        disabled={waitingFor("form").disabled}
        onSubmit={submitWith(async (values) =>
          handle(await auth.requestPasswordReset(values.email), {
            step: "new-password",
            email: values.email,
          }),
        )}
      >
        {link("Back to sign in", "sign-in")}
      </StepForm>
    ),
    "new-password": (
      <StepForm
        key={step}
        ask={["code", "new-password"]}
        codesSent={codesSent}
        submitLabel="Save and sign in"
        defaultEmail={email}
        disabled={waitingFor("form").disabled}
        onSubmit={submitWith(async (values) =>
          handle(await auth.resetPassword(values.email, values.code, values.password)),
        )}
      >
        {resend}
        {link("Use a different email", "forgot-password")}
      </StepForm>
    ),
  };

  const intros: Record<AuthStep, string> = {
    "sign-up": "You’ll use it to apply and to check your status.",
    "sign-in": "Sign in to continue your application.",
    "verify-email": email
      ? `Enter the code we sent to ${email}.`
      : "Enter your email and the code we sent you. If you don’t have one, sign in to get it.",
    "forgot-password": "Enter your email and we’ll send you a code.",
    "new-password": `If ${email} has an account, we sent it a code. Enter it with your new password.`,
  };

  const content = (
    <div ref={screen} className="text-lg">
      <p className="wrap-anywhere">{intros[step]}</p>
      {/* Only true of the browser-only mock, used when Supabase isn't set up. */}
      {!isSupabaseConfigured && (
        <p className="preview-note my-4">
          <strong>Preview:</strong> accounts are saved only in this browser and no email is sent.
          Don’t use a real password.
          {previewCode && (
            <>
              {" "}
              Your code is <strong>{previewCode}</strong>.
            </>
          )}
        </p>
      )}
      {screens[step]}
      <p role="status" className="mt-3 text-center font-semibold empty:hidden">
        {notice}
      </p>
    </div>
  );

  return { title: titles[step], content };
}
