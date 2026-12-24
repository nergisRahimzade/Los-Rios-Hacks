import { SteppingStone } from "@/components/ui/stepping-stone";
import { cx } from "@/lib/cx";
import type { HackerStatus } from "@/lib/application/types";

const stages = ["Draft", "Received", "In review", "Decision"];

const stageOf: Record<HackerStatus, number> = {
  draft: 0,
  received: 1,
  in_review: 2,
  accepted: 3,
  waitlisted: 3,
  not_accepted: 3,
};

/** Where the application is on its way to a decision. */
export function StatusTracker({ status }: { status: HackerStatus }) {
  const current = stageOf[status];

  return (
    <ol aria-label="Application progress" className="flex flex-col sm:flex-row">
      {stages.map((stage, index) => (
        <li
          key={stage}
          aria-current={index === current ? "step" : undefined}
          className="relative flex min-h-16 flex-1 items-start gap-3 last:min-h-0 sm:min-h-0 sm:flex-col sm:items-center sm:gap-1"
        >
          {index > 0 && (
            <span
              aria-hidden="true"
              className={cx(
                "absolute bottom-full left-4 h-5 w-3 sm:top-4 sm:right-[calc(50%+1.375rem)] sm:left-[calc(-50%+1.375rem)] sm:h-3 sm:w-auto",
                index <= current ? "bg-river" : "bg-night/15",
              )}
            />
          )}
          <SteppingStone
            state={index < current ? "done" : index === current ? "current" : "ahead"}
          >
            {index + 1}
          </SteppingStone>
          <span className={cx("py-2 leading-7 sm:py-0", index === current && "font-semibold")}>
            {stage}
            {index < current && <span className="sr-only">, done</span>}
          </span>
        </li>
      ))}
    </ol>
  );
}
