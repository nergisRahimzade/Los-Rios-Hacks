"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { countCharacters } from "@/lib/validation/text";
import { Spinner } from "./spinner";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  /** Shows a spinner in the field, for example while options load. */
  loading?: boolean;
};

const control =
  "ui-field block w-full min-h-12 rounded-xl border-2 bg-white px-4 py-2 text-night transition-colors placeholder:text-night/65 disabled:cursor-not-allowed disabled:opacity-55";

function controlClass(error?: string, className?: string) {
  return cx(
    control,
    error
      ? "border-ember"
      : "border-night/60 enabled:hover:border-night enabled:hover:bg-butter/30",
    className,
  );
}

function useField({ hint, error, loading }: Omit<FieldProps, "label">, id?: string) {
  const generated = useId();
  const fieldId = id ?? generated;
  const hintId = hint ? `${fieldId}-hint` : undefined;
  const errorId = error ? `${fieldId}-error` : undefined;

  return {
    hintId,
    errorId,
    controlProps: {
      id: fieldId,
      "aria-invalid": error ? true : undefined,
      "aria-describedby": cx(hintId, errorId) || undefined,
      "aria-busy": loading || undefined,
    },
  };
}

function ErrorText({ id, children }: { id?: string; children?: string }) {
  return (
    <div aria-live="polite">
      {children && (
        <p id={id} className="ui-field-error w-fit rounded-md bg-mist py-0.5 text-base font-semibold text-ember">
          {children}
        </p>
      )}
    </div>
  );
}

type FieldShellProps = FieldProps & {
  controlId: string;
  hintId?: string;
  errorId?: string;
  required?: boolean;
  children: ReactNode;
};

function FieldShell({
  label,
  hint,
  error,
  loading,
  controlId,
  hintId,
  errorId,
  required,
  children,
}: FieldShellProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={controlId} className="font-semibold">
        {label}
        {required && <span className="font-normal"> (required)</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-base">
          {hint}
        </p>
      )}
      <div className="relative">
        {children}
        {loading && (
          <Spinner className="absolute top-3.5 right-4 text-night" />
        )}
      </div>
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

type TextInputProps = FieldProps & ComponentProps<"input">;

export function TextInput({
  label,
  hint,
  error,
  loading,
  id,
  className,
  ...props
}: TextInputProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error, loading }, id);

  return (
    <FieldShell
      {...{ label, hint, error, loading, hintId, errorId }}
      controlId={controlProps.id}
      required={props.required}
    >
      <input
        {...props}
        {...controlProps}
        className={controlClass(error, cx(loading && "pr-12", className))}
      />
    </FieldShell>
  );
}

type TextAreaProps = FieldProps &
  ComponentProps<"textarea"> & {
    /** Shows how many characters are used. Needs `value`. Typing past it is allowed. */
    limit?: number;
  };

export function TextArea({
  label,
  hint,
  error,
  loading,
  id,
  className,
  rows = 4,
  limit,
  ...props
}: TextAreaProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error, loading }, id);
  const counterId = limit ? `${controlProps.id}-counter` : undefined;
  const used = countCharacters(String(props.value ?? "").trim());

  return (
    <FieldShell
      {...{ label, hint, error, loading, hintId, errorId }}
      controlId={controlProps.id}
      required={props.required}
    >
      <textarea
        {...props}
        {...controlProps}
        rows={rows}
        aria-describedby={cx(controlProps["aria-describedby"], counterId) || undefined}
        className={controlClass(error, cx(loading && "pr-12", className))}
      />
      {limit && (
        <p
          id={counterId}
          className={cx("mt-1 text-right text-base", used > limit && "font-semibold text-ember")}
        >
          {used} of {limit} characters
        </p>
      )}
    </FieldShell>
  );
}

type SelectProps = FieldProps &
  Omit<ComponentProps<"select">, "children" | "multiple"> & {
    options: { value: string; label: string }[];
    /** The choice for no answer. Use null when there always is one. */
    placeholder?: string | null;
  };

export function Select({
  label,
  hint,
  error,
  loading,
  id,
  className,
  options,
  placeholder = "Choose one",
  disabled,
  value,
  defaultValue,
  ...props
}: SelectProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error, loading }, id);
  const initial = value === undefined ? { defaultValue: defaultValue ?? "" } : { value };

  return (
    <FieldShell
      {...{ label, hint, error, loading, hintId, errorId }}
      controlId={controlProps.id}
      required={props.required}
    >
      {/* A new key when loading ends, so defaultValue applies to the options that just arrived. */}
      <select
        key={loading ? "loading" : "ready"}
        {...props}
        {...initial}
        {...controlProps}
        disabled={disabled || loading}
        className={controlClass(error, cx("appearance-none pr-12", className))}
      >
        {(loading || placeholder !== null) && (
          <option value="">{loading ? "Loading…" : placeholder}</option>
        )}
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {!loading && (
        <svg
          aria-hidden="true"
          viewBox="0 0 20 12"
          className={cx(
            "pointer-events-none absolute top-5 right-4 w-4 fill-none stroke-night stroke-3",
            disabled && "opacity-55",
          )}
        >
          <path d="M2 2l8 8 8-8" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      )}
    </FieldShell>
  );
}

const tickBox = "mt-1 size-5 shrink-0 accent-night";
const tickLabel = "flex min-h-11 w-fit cursor-pointer items-start gap-3 py-2 leading-7";

type CheckboxProps = Omit<FieldProps, "loading"> & Omit<ComponentProps<"input">, "type">;

export function Checkbox({ label, hint, error, id, ...props }: CheckboxProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error }, id);

  return (
    <div>
      <label className={tickLabel}>
        <input {...props} {...controlProps} type="checkbox" className={tickBox} />
        <span>
          {label}
          {props.required && " (required)"}
        </span>
      </label>
      {hint && (
        <p id={hintId} className="pl-8 text-base">
          {hint}
        </p>
      )}
      <ErrorText id={errorId}>{error}</ErrorText>
    </div>
  );
}

type CheckboxGroupProps = Omit<FieldProps, "loading"> & {
  name: string;
  required?: boolean;
  options: { value: string; label: string }[];
  chosen: string[];
  onToggle: (value: string) => void;
};

/** One question with several boxes to tick. */
export function CheckboxGroup({
  label,
  hint,
  error,
  name,
  required,
  options,
  chosen,
  onToggle,
}: CheckboxGroupProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error });

  return (
    <fieldset aria-describedby={controlProps["aria-describedby"]}>
      <legend className="font-semibold">
        {label}
        {required && <span className="font-normal"> (required)</span>}
      </legend>
      {hint && (
        <p id={hintId} className="text-base">
          {hint}
        </p>
      )}
      <div className="mt-1 grid gap-x-6 sm:grid-cols-2">
        {options.map((option) => (
          <label key={option.value} className={tickLabel}>
            <input
              type="checkbox"
              name={name}
              value={option.value}
              checked={chosen.includes(option.value)}
              onChange={() => onToggle(option.value)}
              aria-invalid={error ? true : undefined}
              className={tickBox}
            />
            {option.label}
          </label>
        ))}
      </div>
      <ErrorText id={errorId}>{error}</ErrorText>
    </fieldset>
  );
}
