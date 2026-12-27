import { filledTo, RiverBed, Stone } from "@/components/river-page/river-bed";
import { cx } from "@/lib/cx";
import type { Step } from "@/lib/validation/application-questions";

type StepProgressProps = {
  steps: Step[];
  /** Equal to the number of steps once every step is finished. */
  current: number;
  /** The furthest step that can be opened. */
  furthest: number;
  finished: Step[];
  onOpen: (step: Step) => void;
};

const LENGTH = 1000;
/** Phones show less of the river, so that it isn't squeezed. */
const SHORT_LENGTH = 420;

/** Stepping stones in a river that fills up. Phones get a shorter version with just the count. */
export function StepProgress({ steps, current, furthest, finished, onOpen }: StepProgressProps) {
  return (
    <nav aria-label="Application steps">
      <div className="sm:hidden">
        <p className="font-river">
          {current < steps.length ? `Step ${current + 1} of ${steps.length}` : "All steps finished"}
        </p>
        <div className="bed bed-short">
          <RiverBed length={SHORT_LENGTH} filled={Math.min(current + 1, steps.length) / steps.length} />
        </div>
      </div>

      <div className="bed hidden sm:block">
        <RiverBed length={LENGTH} filled={filledTo(current, steps.length)} />
        <ol>
          {steps.map((step, index) => {
            const isCurrent = index === current;
            const canOpen = index <= furthest;
            const done = !isCurrent && canOpen && finished.includes(step);
            return (
              <li key={step.id}>
                <button
                  type="button"
                  disabled={!canOpen}
                  aria-current={isCurrent ? "step" : undefined}
                  onClick={() => onOpen(step)}
                  className="bed-stop"
                >
                  <Stone
                    index={index}
                    stops={steps.length}
                    length={LENGTH}
                    wet={index <= current}
                    lit={canOpen}
                    done={done}
                  >
                    <text y="4" className={cx(canOpen ? "fill-navy" : "fill-cream")}>
                      {index + 1}
                    </text>
                  </Stone>
                  <span>{step.title}</span>
                  {done && <span className="sr-only">, finished</span>}
                </button>
              </li>
            );
          })}
        </ol>
      </div>
    </nav>
  );
}
