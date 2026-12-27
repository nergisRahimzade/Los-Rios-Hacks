import type { CSSProperties } from "react";
import { STAR } from "@/components/river-page/board";
import { acrossAt, filledTo, RiverBed, Stone } from "@/components/river-page/river-bed";
import type { HackerStatus } from "@/lib/application/types";
import { cx } from "@/lib/cx";

const stages = ["Draft", "Received", "In review", "Decision"];

const stageOf: Record<HackerStatus, number> = {
  draft: 0,
  received: 1,
  in_review: 2,
  accepted: 3,
  waitlisted: 3,
  not_accepted: 3,
};

const LENGTH = 1000;
const UPRIGHT_LENGTH = 556;

/** The beaver swims a bit ahead of the stone, or a bit before the last one. */
function placeBeaver(stage: number) {
  const part = (stage + 0.5 + (stage === stages.length - 1 ? -0.44 : 0.35)) / stages.length;
  return {
    "--along": `${part * 100}%`,
    "--across": acrossAt(part, LENGTH),
    "--across-upright": acrossAt(part, UPRIGHT_LENGTH),
  } as CSSProperties;
}

/** Where the application is on its way to a decision: the water has come that far down a dry river bed. */
export function StatusTracker({ status }: { status: HackerStatus }) {
  const current = stageOf[status];
  const filled = filledTo(current, stages.length);

  return (
    <div className="bed tracker">
      <RiverBed length={LENGTH} filled={filled} className="bed-level" />
      <RiverBed length={UPRIGHT_LENGTH} filled={filled} upright className="bed-upright" />
      <ol aria-label="Application progress">
        {stages.map((stage, index) => {
          const reached = index <= current;
          return (
            <li key={stage} aria-current={index === current ? "step" : undefined} className={cx(!reached && "is-ahead")}>
              <Stone
                index={index}
                stops={stages.length}
                length={LENGTH}
                uprightLength={UPRIGHT_LENGTH}
                wet={reached}
                lit={reached}
                done={index < current}
              >
                <path
                  d={STAR}
                  className={reached ? "fill-navy" : "fill-cream"}
                  transform={`translate(0 -5) scale(${reached ? 13 : 8})`}
                />
              </Stone>
              <span>
                {stage}
                {index < current && <span className="sr-only">, done</span>}
              </span>
            </li>
          );
        })}
      </ol>
      {/* A cheerful beaver doesn’t go with bad news. */}
      {status !== "not_accepted" && (
        <div aria-hidden="true" className="bed-beaver" style={placeBeaver(current)}>
          <i />
        </div>
      )}
    </div>
  );
}
