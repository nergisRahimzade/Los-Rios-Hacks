"use client";

import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { Sunrise } from "@/components/sponsor/sunrise";
import { Button, ButtonLink } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { cx } from "@/lib/cx";
import { auth, useSession, type Session } from "@/lib/auth";
import { useAuthFlow, type AuthStep } from "./use-auth-flow";

type PanelProps = { title: string; wide?: boolean; children: ReactNode };

export function Panel({ title, wide, children }: PanelProps) {
  return (
    <section className="relative isolate flex-1 overflow-hidden px-5 pt-16 pb-40 sm:pt-24">
      <Sunrise />
      <div
        className={cx(
          "mx-auto rounded-3xl border-4 border-gold bg-mist p-6 text-night sm:p-8",
          wide ? "max-w-3xl" : "max-w-xl",
        )}
      >
        <h1 className="font-display text-3xl font-black">{title}</h1>
        <div className="mt-3">{children}</div>
      </div>
    </section>
  );
}

function SignedOut({ step, onSignedIn }: { step: AuthStep; onSignedIn: () => void }) {
  const { title, content } = useAuthFlow(step, onSignedIn);
  return <Panel title={title}>{content}</Panel>;
}

function Loading() {
  return (
    <Panel title="One moment">
      <p role="status" className="flex items-center gap-3 text-lg">
        <Spinner /> Checking your account…
      </p>
    </Panel>
  );
}

function AccountNote({ session }: { session: Session }) {
  return (
    <div className="mt-6 flex flex-wrap items-center justify-between gap-x-4 border-t-2 border-night/20 pt-4">
      <p className="wrap-anywhere">Signed in as {session.email}</p>
      <Button variant="quiet" onClick={() => auth.signOut()}>
        Sign out
      </Button>
    </div>
  );
}

/** A sign-in screen at its own address, for links in emails and direct visits. */
export function AccountPage({ step }: { step: AuthStep }) {
  const router = useRouter();
  const session = useSession();

  if (session === undefined) return <Loading />;
  if (session === null) return <SignedOut step={step} onSignedIn={() => router.push("/apply")} />;
  return (
    <Panel title="You’re signed in">
      <div className="mt-2 flex flex-wrap gap-3">
        <ButtonLink href="/apply">Go to your application</ButtonLink>
        <ButtonLink href="/portal" variant="secondary">
          Check your status
        </ButtonLink>
      </div>
      <AccountNote session={session} />
    </Panel>
  );
}

/** Shows its content to signed-in people, and the account screens to everyone else. */
export function SignedInOnly({
  firstStep = "sign-up",
  children,
  ...panel
}: PanelProps & { firstStep?: AuthStep }) {
  const session = useSession();

  if (session === undefined) return <Loading />;
  if (session === null) return <SignedOut step={firstStep} onSignedIn={() => {}} />;
  return (
    <Panel {...panel}>
      {children}
      <AccountNote session={session} />
    </Panel>
  );
}
