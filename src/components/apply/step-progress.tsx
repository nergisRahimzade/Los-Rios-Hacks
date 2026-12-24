import { SteppingStone } from "@/components/ui/stepping-stone";
import { cx } from "@/lib/cx";
import type { Step } from "@/lib/validation/application-questions";

type StepProgressProps = {
  steps: Step[];
  /** Equal to the number of steps once every step is finished. */
  current: number;
  /** The furthest step that can be opened. */
  furthest: number;
  isDone: (step: Step) => boolean;
  onOpen: (step: Step) => void;
};

/** Stepping stones across the river. Phones get a shorter version with just the count. */
export function StepProgress({ steps, current, furthest, isDone, onOpen }: StepProgressProps) {
  const position = Math.min(current, steps.length - 1);

  return (
    <nav aria-label="Application steps">
      <div className="sm:hidden">
        <p className="font-semibold">
          {current < steps.length ? `Step ${current + 1} of ${steps.length}` : "All steps finished"}
        </p>
        <div aria-hidden="true" className="mt-2 h-3 overflow-hidden rounded-full bg-night/15">
          <div
            className="h-full rounded-full bg-river transition-[width] duration-300"
            style={{ width: `${(Math.min(current + 1, steps.length) / steps.length) * 100}%` }}
          />
        </div>
      </div>

      <ol className="relative hidden sm:flex">
        <li
          aria-hidden="true"
          role="presentation"
          className="absolute top-4 h-3 overflow-hidden rounded-full bg-night/15"
          style={{ left: `${50 / steps.length}%`, right: `${50 / steps.length}%` }}
        >
          <div
            className="h-full bg-river transition-[width] duration-300"
            style={{ width: `${(position / (steps.length - 1)) * 100}%` }}
          />
        </li>
        {steps.map((step, index) => {
          const isCurrent = index === current;
          const done = !isCurrent && index <= furthest && isDone(step);
          return (
            <li key={step.id} className="relative flex-1">
              <button
                type="button"
                disabled={index > furthest}
                aria-current={isCurrent ? "step" : undefined}
                onClick={() => onOpen(step)}
                className="group flex w-full flex-col items-center gap-1 rounded-xl px-1 pb-1 text-base leading-tight disabled:cursor-not-allowed"
              >
                <SteppingStone
                  state={isCurrent ? "current" : done ? "done" : "ahead"}
                  className={isCurrent ? undefined : "group-enabled:group-hover:bg-gold"}
                >
                  {index + 1}
                </SteppingStone>
                <span className={cx(isCurrent && "font-semibold")}>{step.title}</span>
                {done && <span className="sr-only">, finished</span>}
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
