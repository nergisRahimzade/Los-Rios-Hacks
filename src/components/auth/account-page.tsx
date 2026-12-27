"use client";

import { useRouter } from "next/navigation";
import { createContext, use, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { CutBoard, CutTitle } from "@/components/river-page/board";
import { Dawn, FlowerField } from "@/components/river-page/scenery";
import { Button, ButtonLink } from "@/components/ui/button";
import { Spinner } from "@/components/ui/spinner";
import { auth, useSession, type Session } from "@/lib/auth";
import { useAuthFlow, type AuthStep } from "./use-auth-flow";
import { useIsShowing } from "./use-is-showing";

const PanelHeading = createContext<RefObject<HTMLHeadingElement | null> | undefined>(undefined);

/**
 * Signing in or out replaces the panel, along with the button that was just pressed. This moves
 * keyboard and screen reader users to the new panel's title instead of back to the top.
 */
export function AccountPanels({ children }: { children: ReactNode }) {
  const session = useSession();
  const account = session && session.email;
  const lastAccount = useRef(account);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    const changed = lastAccount.current !== undefined && lastAccount.current !== account;
    lastAccount.current = account;
    if (changed && document.activeElement === document.body) heading.current?.focus();
  }, [account]);

  return <PanelHeading value={heading}>{children}</PanelHeading>;
}

type PanelProps = {
  title: string;
  wide?: boolean;
  /** For content that can get long. The flower fields go on for as long as it does. */
  long?: boolean;
  children: ReactNode;
};

export function Panel({ title, wide, long, children }: PanelProps) {
  return (
    <section className={long ? "river-look dawn dawn-fields" : "river-look dawn"}>
      {long ? <FlowerField sunrise /> : <Dawn />}
      <CutBoard tone="paper" className={wide ? "panel-board panel-wide" : "panel-board"}>
        <h1 ref={use(PanelHeading)} tabIndex={-1} className="panel-plate outline-none">
          <CutTitle text={title} />
        </h1>
        {children}
      </CutBoard>
    </section>
  );
}

type SignedOutProps = { step: AuthStep; long?: boolean; onSignedIn: () => void };

function SignedOut({ step, long, onSignedIn }: SignedOutProps) {
  const { title, content } = useAuthFlow(step, onSignedIn);
  return (
    <Panel title={title} long={long}>
      {content}
    </Panel>
  );
}

function Loading({ long }: { long?: boolean }) {
  return (
    <Panel title="One moment" long={long}>
      <p role="status" className="flex items-center gap-3 text-lg">
        <Spinner /> Checking your account…
      </p>
    </Panel>
  );
}

function AccountNote({ session }: { session: Session }) {
  return (
    <div className="ui-rule mt-6 flex flex-wrap items-center justify-between gap-x-4 border-t-2 pt-4">
      <p className="wrap-anywhere">Signed in as {session.email}</p>
      <Button variant="quiet" onClick={() => auth.signOut()}>
        Sign out
      </Button>
    </div>
  );
}

function AccountScreen({ step }: { step: AuthStep }) {
  const router = useRouter();
  const isShowing = useIsShowing();
  const session = useSession();

  if (session === undefined) return <Loading />;
  if (session === null) {
    return <SignedOut step={step} onSignedIn={() => isShowing.current && router.push("/hacker-portal")} />;
  }
  return (
    <Panel title="You’re signed in">
      <div className="mt-2 flex flex-wrap gap-3">
        <ButtonLink href="/apply">Go to your application</ButtonLink>
        <ButtonLink href="/hacker-portal" variant="secondary">
          Check your status
        </ButtonLink>
      </div>
      <AccountNote session={session} />
    </Panel>
  );
}

/** A sign-in screen at its own address, for links in emails and direct visits. */
export function AccountPage({ step }: { step: AuthStep }) {
  return (
    <AccountPanels>
      <AccountScreen step={step} />
    </AccountPanels>
  );
}

type SignedInOnlyProps = PanelProps & { firstStep?: AuthStep };

function SignedInScreen({ firstStep = "sign-up", children, ...panel }: SignedInOnlyProps) {
  const session = useSession();

  if (session === undefined) return <Loading long={panel.long} />;
  if (session === null) return <SignedOut step={firstStep} long={panel.long} onSignedIn={() => {}} />;
  return (
    <Panel {...panel}>
      {children}
      <AccountNote session={session} />
    </Panel>
  );
}

/** Shows its content to signed-in people, and the account screens to everyone else. */
export function SignedInOnly(props: SignedInOnlyProps) {
  return (
    <AccountPanels>
      <SignedInScreen {...props} />
    </AccountPanels>
  );
}
