"use client";

import { Suspense } from "react";
import { AccountPanels, Panel, SignedInOnly } from "@/components/auth/account-page";
import { ButtonLink } from "@/components/ui/button";
import { usePeriod } from "@/lib/application/use-period";
import { useSession } from "@/lib/auth";
import { ApplicationForm } from "./application-form";
import { PeriodMessage, periodTitles } from "./period-message";

function ApplicationScreen() {
  const session = useSession();
  const period = usePeriod();

  if (session === null && period && period !== "open") {
    return (
      <Panel title={periodTitles[period]} long>
        <div className="text-lg">
          <PeriodMessage period={period} />
          {period === "closed" && (
            <>
              <p className="mt-3">Already applied? Sign in to see your status.</p>
              <ButtonLink href="/hacker-portal" className="mt-5">
                Check my status
              </ButtonLink>
            </>
          )}
        </div>
      </Panel>
    );
  }
  return (
    <SignedInOnly title="Your application" wide long>
      <Suspense>
        <ApplicationForm />
      </Suspense>
    </SignedInOnly>
  );
}

/** Tells visitors when they can't apply before asking them to make an account. */
export function ApplicationPage() {
  return (
    <AccountPanels>
      <ApplicationScreen />
    </AccountPanels>
  );
}
