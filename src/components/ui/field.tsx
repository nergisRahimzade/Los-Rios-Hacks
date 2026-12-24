"use client";

import { useId, type ComponentProps, type ReactNode } from "react";
import { cx } from "@/lib/cx";
import { Spinner } from "./spinner";

type FieldProps = {
  label: string;
  hint?: string;
  error?: string;
  /** Shows a spinner in the field, for example while options load. */
  loading?: boolean;
};

const control =
  "block w-full min-h-12 rounded-xl border-2 bg-white px-4 py-2 text-night transition-colors placeholder:text-night/65 disabled:cursor-not-allowed disabled:opacity-55";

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
      <div aria-live="polite">
        {error && (
          <p
            id={errorId}
            className="w-fit rounded-md bg-mist py-0.5 text-base font-semibold text-ember"
          >
            {error}
          </p>
        )}
      </div>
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

type TextAreaProps = FieldProps & ComponentProps<"textarea">;

export function TextArea({
  label,
  hint,
  error,
  loading,
  id,
  className,
  rows = 4,
  ...props
}: TextAreaProps) {
  const { hintId, errorId, controlProps } = useField({ hint, error, loading }, id);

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
        className={controlClass(error, cx(loading && "pr-12", className))}
      />
    </FieldShell>
  );
}

type SelectProps = FieldProps &
  Omit<ComponentProps<"select">, "children" | "multiple"> & {
    options: { value: string; label: string }[];
    placeholder?: string;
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
        <option value="">{loading ? "Loading…" : placeholder}</option>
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
