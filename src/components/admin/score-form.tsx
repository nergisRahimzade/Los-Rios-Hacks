import { useId, useState, type FormEvent } from "react";
import { flushSync } from "react-dom";
import { criteria, HIGHEST_SCORE, LOWEST_SCORE } from "../../../content/scoring";
import { Button } from "@/components/ui/button";
import type { Review } from "@/lib/admin/types";

export type Scores = Review["scores"];

const choices = Array.from(
  { length: HIGHEST_SCORE - LOWEST_SCORE + 1 },
  (_, index) => LOWEST_SCORE + index,
);

type ScoreFormProps = {
  scores: Scores;
  onChange: (scores: Scores) => void;
  onSave: () => Promise<void>;
};

/** One row of 1 to 5 for each criterion. They're saved together, once every row has a score. */
export function ScoreForm({ scores, onChange, onSave }: ScoreFormProps) {
  const id = useId();
  const [checked, setChecked] = useState(false);
  const [saving, setSaving] = useState(false);
  const [result, setResult] = useState<"saved" | "failed">();
  const isMissing = (criterion: string) => scores[criterion] === undefined;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    setResult(undefined);
    if (criteria.some((criterion) => isMissing(criterion.id))) {
      flushSync(() => setChecked(true));
      form.querySelector<HTMLElement>("[aria-invalid=true] input")?.focus();
      return;
    }
    setSaving(true);
    try {
      await onSave();
      setResult("saved");
    } catch {
      setResult("failed");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-6">
      {criteria.map((criterion) => {
        const missing = checked && isMissing(criterion.id);
        const hintId = `${id}-${criterion.id}-hint`;
        const errorId = `${id}-${criterion.id}-error`;
        return (
          <fieldset
            key={criterion.id}
            role="radiogroup"
            aria-required
            aria-invalid={missing || undefined}
            aria-describedby={missing ? `${hintId} ${errorId}` : hintId}
          >
            <legend className="font-semibold">{criterion.label}</legend>
            <p id={hintId} className="text-base">
              <span className="italic">Read: {criterion.reads}</span>
              <br />
              {LOWEST_SCORE}: {criterion.low}
              <br />
              3: {criterion.middle}
              <br />
              {HIGHEST_SCORE}: {criterion.high}
            </p>
            <details className="mt-1 text-base">
              <summary className="cursor-pointer font-semibold underline">Example of a {HIGHEST_SCORE}</summary>
              <p className="mt-1">{criterion.example}</p>
            </details>
            <div className="mt-2 flex flex-wrap gap-1">
              {choices.map((choice) => (
                <label
                  key={choice}
                  className="flex min-h-12 min-w-11 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl border-2 border-night/60 bg-white px-1 has-checked:border-night has-checked:bg-gold"
                >
                  <input
                    type="radio"
                    name={criterion.id}
                    value={choice}
                    checked={scores[criterion.id] === choice}
                    onChange={() => {
                      setResult(undefined);
                      onChange({ ...scores, [criterion.id]: choice });
                    }}
                    className="size-4 accent-night"
                  />
                  {choice}
                </label>
              ))}
            </div>
            {missing && (
              <p id={errorId} className="mt-1 text-base font-semibold text-ember">
                Choose a score.
              </p>
            )}
          </fieldset>
        );
      })}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Button type="submit" loading={saving}>
          Save scores
        </Button>
        <p role="status">{result === "saved" && "Scores saved"}</p>
        <p role="alert" className="font-semibold text-ember">
          {result === "failed" && "Your scores weren’t saved. Check your connection and try again."}
        </p>
      </div>
    </form>
  );
}
