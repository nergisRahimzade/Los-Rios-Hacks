import { useRef, useState, type ChangeEvent } from "react";
import { flushSync } from "react-dom";
import { Button } from "@/components/ui/button";
import { TextInput } from "@/components/ui/field";
import { ApiError } from "@/lib/api/client";
import { applications } from "@/lib/application";
import { findResumeError, RESUME_HINT } from "@/lib/validation/resume";

type ResumeFieldProps = {
  email: string;
  name: string;
  label: string;
  /** The uploaded file's name, or empty. */
  fileName: string;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
  onChange: (fileName: string) => void;
};

/** Uploads the file as soon as it's chosen, then shows its name with a way to remove it. */
export function ResumeField(props: ResumeFieldProps) {
  const { email, name, label, fileName, busy, onBusyChange, onChange } = props;
  const [error, setError] = useState("");
  const field = useRef<HTMLDivElement>(null);

  /**
   * The control just used was disabled or replaced, which drops keyboard focus. Put it back,
   * unless the person has moved on to another question.
   */
  function finish(update: () => void) {
    flushSync(() => {
      update();
      onBusyChange(false);
    });
    const { activeElement } = document;
    if (activeElement === document.body || field.current?.contains(activeElement)) {
      field.current?.querySelector<HTMLElement>("input, button")?.focus();
    }
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    setError("");
    onBusyChange(true);
    try {
      const problem = await findResumeError(file);
      if (!problem) await applications.uploadResume(email, file);
      finish(() => (problem ? setError(problem) : onChange(file.name)));
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "rate-limited"
          ? "You’ve uploaded many files in a short while. Wait an hour and try again."
          : "Your resume didn’t upload. Check your connection and try again.";
      finish(() => setError(message));
    }
    // Lets the same file be chosen again.
    input.value = "";
  }

  async function handleRemove() {
    setError("");
    onBusyChange(true);
    try {
      await applications.removeResume(email);
      finish(() => onChange(""));
    } catch {
      finish(() => setError("Your resume wasn’t removed. Check your connection and try again."));
    }
  }

  return (
    <div ref={field}>
      {fileName ? (
        <div>
          <p className="font-semibold">{label}</p>
          <div className="ui-field mt-1.5 flex flex-wrap items-center gap-x-4 rounded-xl border-2 border-night/60 bg-white px-4">
            <p role="status" className="py-2 wrap-anywhere">
              {fileName}
            </p>
            <Button variant="quiet" loading={busy} onClick={handleRemove}>
              Remove
            </Button>
          </div>
          <p role="alert" className="mt-1.5 text-base font-semibold text-ember">
            {error}
          </p>
        </div>
      ) : (
        <TextInput
          name={name}
          label={label}
          hint={RESUME_HINT}
          error={error}
          type="file"
          accept="application/pdf,.pdf"
          loading={busy}
          disabled={busy}
          onChange={handleFile}
          className="file:mr-4 file:cursor-pointer file:rounded-full file:border-0 file:bg-butter file:px-4 file:py-1 file:font-semibold file:text-night"
        />
      )}
    </div>
  );
}
